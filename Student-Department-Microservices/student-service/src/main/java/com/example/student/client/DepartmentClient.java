package com.example.student.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

@FeignClient(name = "department-service")
public interface DepartmentClient {
    @GetMapping("/api/departments/{id}")
    DepartmentDetails getDepartment(@PathVariable("id") Long id);

    record DepartmentDetails(Long id, String name, String description) {
    }
}
