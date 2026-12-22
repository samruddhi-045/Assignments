# Product Management System

A REST API for managing products using Java 17, Spring Boot, Maven, Spring Data JPA, and MySQL.

## Setup

1. Install Java 17, Maven, and MySQL. Start MySQL and create the database.

   ```sql
   CREATE DATABASE IF NOT EXISTS product_db;
   ```

2. Set `PRODUCT_DB_USER` and `PRODUCT_DB_PASSWORD` in your shell or IDE run configuration. Use a MySQL account with read, write, and table creation permissions on `product_db`. Set `PRODUCT_DB_URL` to override the default `jdbc:mysql://localhost:3306/product_db`.
3. Build and start the application from this folder. Hibernate creates the `products` table on startup.

   ```sh
   mvn clean verify
   java -jar target/product-management-system-1.0.0.jar
   ```

Open `http://localhost:8080` in a browser to use the Product Management frontend. You can add, edit and delete product records, search by category, sort results, and navigate pages.

## API endpoints

| Method | Path | Result |
| --- | --- | --- |
| GET | `/api/products` | `200` with products and page information |
| GET | `/api/products?category=Electronics` | `200` with products in that category |
| GET | `/api/products/{id}` | `200` with one product |
| POST | `/api/products` | `201` with the created product |
| PUT | `/api/products/{id}` | `200` with the updated product |
| DELETE | `/api/products/{id}` | `204` with an empty body |

Category search matches the full category name without regard to case. Use `page` (starting at `0`), `size` (default `10`), and `sort` (default `id,asc`) for both lists and category searches. Sort by `id`, `name`, `price`, `category`, or `quantity`.

```text
GET /api/products?category=Electronics&page=0&size=5&sort=price,desc
```

Send JSON with all four fields for `POST` and `PUT`. Price and quantity must be zero or greater, and quantity must be a whole number.

```json
{
  "name": "USB-C Cable",
  "price": 12.50,
  "category": "Electronics",
  "quantity": 25
}
```

Invalid product data returns `400`. Requests for an ID that does not exist return `404`.

## Test with Postman

Import `Product-Management-System.postman_collection.json` and run the requests in order. The Create Product request saves the new ID for the get, update, and delete requests.
