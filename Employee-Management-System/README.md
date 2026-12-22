# Employee Management System

A REST API for managing employees using Java 17, Spring Boot, Maven, Spring Data JPA, and MySQL.

## Setup

1. Install Java 17, Maven, and MySQL. Start MySQL and create the database.

   ```sql
   CREATE DATABASE IF NOT EXISTS employee_db;
   ```

2. Set `EMPLOYEE_DB_USER` and `EMPLOYEE_DB_PASSWORD` in the environment of the shell or IDE that will run the application. Use a MySQL account with read, write, and table creation permissions on `employee_db`. The default JDBC URL is `jdbc:mysql://localhost:3306/employee_db`. Set `EMPLOYEE_DB_URL` if your server uses a different host or port.
3. From this folder, build and start the application. Hibernate creates the `employees` table on startup.

   ```sh
   mvn clean verify
   java -jar target/employee-management-system-1.0.0.jar
   ```

Open `http://localhost:8080` in a browser to use the management frontend. You can add, edit, delete and search employee records, including departments and salaries.

## API endpoints

| Method | Path | Result |
| --- | --- | --- |
| GET | `/api/employees` | `200` with the list of employees |
| GET | `/api/employees/{id}` | `200` with one employee |
| POST | `/api/employees` | `201` with the created employee |
| PUT | `/api/employees/{id}` | `200` with the updated employee |
| DELETE | `/api/employees/{id}` | `200` with a confirmation message |

Send `Content-Type: application/json` for `POST` and `PUT` with all four fields.

```json
{
  "name": "Asha Rao",
  "email": "asha@example.com",
  "department": "Engineering",
  "salary": 65000.50
}
```

MySQL generates the employee ID. Invalid input returns `400`, and a missing employee returns `404`.

## Test with Postman

Import `Employee-Management-System.postman_collection.json` and run the requests in order. The Create Employee request saves the returned ID for the get, update, and delete requests. Get Deleted Employee checks the `404` response.
