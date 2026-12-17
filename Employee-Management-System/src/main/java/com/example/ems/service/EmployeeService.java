package com.example.ems.service;

import com.example.ems.entity.Employee;
import com.example.ems.exception.EmployeeNotFoundException;
import com.example.ems.repository.EmployeeRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class EmployeeService {
    private final EmployeeRepository repository;

    public EmployeeService(EmployeeRepository repository) {
        this.repository = repository;
    }

    public List<Employee> findAll() {
        return repository.findAll();
    }

    public Employee findById(Long id) {
        return repository.findById(id).orElseThrow(() -> new EmployeeNotFoundException(id));
    }

    public Employee create(Employee employee) {
        return repository.save(employee);
    }

    @Transactional
    public Employee update(Long id, Employee changes) {
        Employee employee = findById(id);
        employee.setName(changes.getName());
        employee.setEmail(changes.getEmail());
        employee.setDepartment(changes.getDepartment());
        employee.setSalary(changes.getSalary());
        return employee;
    }

    @Transactional
    public void delete(Long id) {
        repository.delete(findById(id));
    }
}
