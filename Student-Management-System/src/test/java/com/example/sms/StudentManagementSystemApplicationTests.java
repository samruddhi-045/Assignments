package com.example.sms;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:student_management_test;MODE=MySQL",
        "spring.datasource.username=sa",
        "spring.datasource.password=",
        "spring.jpa.hibernate.ddl-auto=create-drop",
        "spring.jpa.properties.hibernate.dialect=org.hibernate.dialect.H2Dialect",
        "spring.jpa.show-sql=false"
})
@AutoConfigureMockMvc
class StudentManagementSystemApplicationTests {

    @Autowired
    private MockMvc mvc;

    @Test
    void managesDepartmentAndStudentThroughTheirCrudLifecycle() throws Exception {
        String departmentResponse = mvc.perform(post("/api/departments")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Computer Science","description":"Software courses"}
                                """))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        Number departmentId = JsonPath.read(departmentResponse, "$.id");

        mvc.perform(get("/api/departments").param("size", "1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].name").value("Computer Science"));
        mvc.perform(put("/api/departments/{id}", departmentId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Software Engineering","description":"Software courses"}
                                """))
                .andExpect(status().isOk());
        mvc.perform(get("/api/departments/{id}", departmentId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Software Engineering"));

        String studentResponse = mvc.perform(post("/api/students")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"firstName":"Asha","lastName":"Rao","email":"asha@example.com",
                                 "age":20,"department":{"id":%s}}
                                """.formatted(departmentId)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.department.name").value("Software Engineering"))
                .andReturn().getResponse().getContentAsString();
        Number studentId = JsonPath.read(studentResponse, "$.id");

        mvc.perform(get("/api/students").param("sortBy", "firstName"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].email").value("asha@example.com"));
        mvc.perform(put("/api/students/{id}", studentId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"firstName":"Asha","lastName":"Rao","email":"asha@example.com","age":21}
                                """))
                .andExpect(status().isOk());
        mvc.perform(get("/api/students/{id}", studentId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.age").value(21));

        mvc.perform(delete("/api/students/{id}", studentId)).andExpect(status().isOk());
        mvc.perform(get("/api/students/{id}", studentId)).andExpect(status().isNotFound());
        mvc.perform(delete("/api/departments/{id}", departmentId)).andExpect(status().isOk());
        mvc.perform(get("/api/departments/{id}", departmentId)).andExpect(status().isNotFound());
    }

    @Test
    void rejectsInvalidStudentData() throws Exception {
        mvc.perform(post("/api/students")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"firstName":"Asha","lastName":"Rao","email":"invalid","age":15}
                                """))
                .andExpect(status().isBadRequest());
    }
}
