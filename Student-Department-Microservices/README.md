# Student Department Microservices

Three independently runnable Spring Boot applications using Java 17, Maven, Spring Cloud, and MySQL.

| Application | Port | Purpose |
| --- | --- | --- |
| Eureka Server | 8761 | Registers both services and provides discovery |
| Student Service | 8081 | Manages students in `student_service_db` |
| Department Service | 8082 | Manages departments in `department_service_db` |

## Setup

1. Install Java 17, Maven, and MySQL. Start MySQL and create the databases.

   ```sql
   CREATE DATABASE IF NOT EXISTS student_service_db;
   CREATE DATABASE IF NOT EXISTS department_service_db;
   ```

2. Configure each service's credentials through its environment. Give each MySQL account access to its own database, including permission to create tables.

   | Service | Required environment variables | Optional JDBC URL override |
   | --- | --- | --- |
   | Student | `STUDENT_DB_USER`, `STUDENT_DB_PASSWORD` | `STUDENT_DB_URL` |
   | Department | `DEPARTMENT_DB_USER`, `DEPARTMENT_DB_PASSWORD` | `DEPARTMENT_DB_URL` |

   Both JDBC URLs default to `localhost:3306` and their respective database names. Both services use `http://localhost:8761/eureka/` by default. Set `EUREKA_URL` to override that address or `SERVICE_HOSTNAME` to change the hostname a service advertises to Eureka.

3. Run `mvn clean verify` from this folder. Start the JARs in the order below, each in its own terminal from this folder. Set the database variables in the terminal that runs the corresponding service.

   ```sh
   java -jar eureka-server/target/eureka-server-1.0.0.jar
   java -jar department-service/target/department-service-1.0.0.jar
   java -jar student-service/target/student-service-1.0.0.jar
   ```

4. Open the Eureka dashboard at `http://localhost:8761`. Wait until `DEPARTMENT-SERVICE` and `STUDENT-SERVICE` are listed as `UP`. Allow time for Student Service to refresh its registry before calling the combined endpoint.

5. Open `http://localhost:8081` in a browser to use the management frontend. It shows the Student and Department API connectivity, links to the Eureka dashboard, and provides CRUD forms and linked student details. Department Service allows cross-origin requests from the local Student Service frontend on port 8081.

## API endpoints

| Method | Student Service on 8081 | Department Service on 8082 | Success |
| --- | --- | --- | --- |
| GET | `/api/students` | `/api/departments` | `200` with a list |
| GET | `/api/students/{id}` | `/api/departments/{id}` | `200` with one record |
| POST | `/api/students` | `/api/departments` | `201` with the created record |
| PUT | `/api/students/{id}` | `/api/departments/{id}` | `200` with the updated record |
| DELETE | `/api/students/{id}` | `/api/departments/{id}` | `204` |
| GET | `/api/students/{id}/details` | | `200` with nested `student` and `department` objects |

Send `Content-Type: application/json` for POST and PUT. A student requires `name`, `email`, and a positive `departmentId`. A department requires `name` and accepts an optional `description`. Student Service stores the department ID and uses OpenFeign with Eureka to fetch the current department data for `/details`.

Invalid input returns `400`. A missing student or department returns `404`. The combined endpoint returns `503` when Department Service is unavailable.

## Test with Postman

Import `Student-Department-Microservices.postman_collection.json` and run the requests in order after both services are registered. The create requests save the generated IDs for subsequent requests. The last requests delete the sample records.
