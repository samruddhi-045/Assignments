# JWT Security API

A Spring Boot REST API for registration, BCrypt password hashing, JWT login, and role-based access using Java 17, Maven, and MySQL.

## Setup

1. Start MySQL and create the database.

   ```sql
   CREATE DATABASE IF NOT EXISTS security_db;
   ```

2. Set `SECURITY_DB_USER`, `SECURITY_DB_PASSWORD`, and `JWT_SECRET` in your shell or IDE run configuration. Use a MySQL account that can read, write, and create tables in `security_db`. The JDBC URL defaults to `jdbc:mysql://localhost:3306/security_db`. Set `SECURITY_DB_URL` to use a different host or port.
3. Generate a random Base64 signing secret from at least 32 bytes. For example, use `openssl rand -base64 32` and set `JWT_SECRET` to the output. Keep the secret and real passwords out of Git and Postman exports.
4. Build and run from this folder. Hibernate creates the `app_users` table at startup.

   ```sh
   mvn clean verify
   java -jar target/jwt-security-api-1.0.0.jar
   ```

Open `http://localhost:8080` in a browser to register, sign in, and check the public, user, and admin endpoints. The frontend keeps the access token in page memory and clears it when you refresh or sign out. To test an ADMIN account, follow the MySQL promotion steps below and sign in again.

## API endpoints

| Method | Path | Access | Success |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | Public | `201` with account information |
| POST | `/api/auth/login` | Public | `200` with `accessToken`, `tokenType`, and `expiresIn` |
| GET | `/api/public` | Public | `200` |
| GET | `/api/user` | USER or ADMIN | `200` |
| GET | `/api/admin` | ADMIN only | `200` |

Send JSON containing `username`, `email`, and `password` to register. Usernames are 3 to 50 letters, numbers, dots, underscores, or hyphens. Passwords must be at least 8 characters and at most 72 UTF-8 bytes. Registration always creates a `USER` account. Supplying a `role` field is invalid. A duplicate username or email returns `409`.

Send `username` and `password` as JSON to log in. The token has a 15-minute lifetime. Send it in `Authorization: Bearer <accessToken>` for protected requests. Missing, invalid, or expired tokens return `401`. A valid USER token on `/api/admin` returns `403`.

## Test with Postman

Import `JWT-Security-API.postman_collection.json`. Set `userPassword` and `adminPassword` to different temporary test passwords in the collection's local variables. Run the **User flow** requests in order. Login saves the token locally for subsequent requests.

To test ADMIN access, first run **Register Admin Test Account** in the **Admin flow**. Using a trusted MySQL account, promote the test account in `security_db`.

```sql
UPDATE security_db.app_users SET role = 'ADMIN' WHERE username = 'local-admin';
```

Use the username configured in Postman if you changed it. Request a fresh token with **Login as Admin**, then run **Open Admin Endpoint**. The role in a token reflects the account role at login.
