# Student Management System

A simple Spring Boot REST API for managing Students and Departments using Java 17, Maven, Spring Data JPA, and MySQL.

## Prerequisites
- Java 17
- Maven
- MySQL 8+ (running on `localhost:3306`)

## Database Configuration
Set `DB_PASSWORD` in your shell or IDE launch configuration before starting the application. To use a different MySQL user or JDBC URL, set `SPRING_DATASOURCE_USERNAME` or `SPRING_DATASOURCE_URL` in the same environment. The defaults are user `root` and database `student_management_db` on `localhost:3306`.

## Build & Run
```bash
cd Student-Management-System
mvn clean install
mvn spring-boot:run
```
Open `http://localhost:8080` in a browser to use the management frontend. Use the Students and Departments views to add, edit, delete, sort, and page through records.

## API Endpoints

### Departments
- `POST /api/departments` - Create a department
- `GET /api/departments?page=0&size=10&sortBy=id&sortDir=asc` - List departments (paginated & sorted)
- `GET /api/departments/{id}` - Get department by ID
- `PUT /api/departments/{id}` - Update department
- `DELETE /api/departments/{id}` - Delete department

### Students
- `POST /api/students` - Create a student
- `GET /api/students?page=0&size=10&sortBy=id&sortDir=asc` - List students (paginated & sorted)
- `GET /api/students/{id}` - Get student by ID
- `PUT /api/students/{id}` - Update student
- `DELETE /api/students/{id}` - Delete student

## Testing with Postman
Import `Student-Management-System.postman_collection.json` into Postman to test all endpoints.
