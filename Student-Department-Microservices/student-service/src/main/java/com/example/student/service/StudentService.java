package com.example.student.service;

import com.example.student.client.DepartmentClient;
import com.example.student.client.DepartmentClient.DepartmentDetails;
import com.example.student.entity.Student;
import com.example.student.repository.StudentRepository;
import feign.FeignException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class StudentService {
    private final StudentRepository repository;
    private final DepartmentClient departments;

    public StudentService(StudentRepository repository, DepartmentClient departments) {
        this.repository = repository;
        this.departments = departments;
    }

    public List<Student> findAll() {
        return repository.findAll();
    }

    public Student findById(Long id) {
        return repository.findById(id).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.NOT_FOUND, "Student with ID " + id + " was not found"));
    }

    public Student create(Student student) {
        return repository.save(student);
    }

    @Transactional
    public Student update(Long id, Student changes) {
        Student student = findById(id);
        student.setName(changes.getName());
        student.setEmail(changes.getEmail());
        student.setDepartmentId(changes.getDepartmentId());
        return student;
    }

    @Transactional
    public void delete(Long id) {
        repository.delete(findById(id));
    }

    public StudentDetails findWithDepartment(Long id) {
        Student student = findById(id);
        try {
            return new StudentDetails(student, departments.getDepartment(student.getDepartmentId()));
        } catch (FeignException.NotFound exception) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND,
                    "Department with ID " + student.getDepartmentId() + " was not found");
        } catch (FeignException exception) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Department service is unavailable");
        }
    }

    public record StudentDetails(Student student, DepartmentDetails department) {
    }
}
