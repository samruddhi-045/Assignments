package com.example.department.service;

import com.example.department.entity.Department;
import com.example.department.repository.DepartmentRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class DepartmentService {
    private final DepartmentRepository repository;

    public DepartmentService(DepartmentRepository repository) {
        this.repository = repository;
    }

    public List<Department> findAll() {
        return repository.findAll();
    }

    public Department findById(Long id) {
        return repository.findById(id).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.NOT_FOUND, "Department with ID " + id + " was not found"));
    }

    public Department create(Department department) {
        return repository.save(department);
    }

    @Transactional
    public Department update(Long id, Department changes) {
        Department department = findById(id);
        department.setName(changes.getName());
        department.setDescription(changes.getDescription());
        return department;
    }

    @Transactional
    public void delete(Long id) {
        repository.delete(findById(id));
    }
}
