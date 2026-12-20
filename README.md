# Property Rental and Lease Administration System (Backend)

## 1. Project Overview

The **Property Rental and Lease Administration System** is a Java Spring Boot REST API backend designed to manage properties, rental units, tenants, lease agreements, maintenance requests, and real-time dashboard analytics backed by a persistent MySQL database.

Key features:
- Full CRUD REST APIs for all 5 core entities (`Property`, `RentalUnit`, `Tenant`, `Lease`, `MaintenanceRequest`).
- Automatic unit occupancy synchronization (`Occupied` / `Vacant`) based on active leases.
- Prevention of overlapping active leases on the same rental unit.
- Safe deletion rules (prevents hard-deleting tenants or units with lease history).
- Jakarta Bean Validation and centralized JSON error handling (`@RestControllerAdvice`).
- Live dashboard summary, expiring-leases (next 30 days), and vacant-units endpoints.

---

## 2. Technology Stack

- **Java 25** (OpenJDK 25.0.5)
- **Spring Boot 4.2.0**
- **Spring Web** (REST Controllers & HTTP endpoints)
- **Spring Data JPA** & **Hibernate ORM**
- **Jakarta Bean Validation**
- **MySQL 26.10** (InnoDB) & **MySQL Workbench**
- **Maven 3.9.9**
- **Postman** (API Testing)
- **Git & GitHub** (Version Control)

---

## 3. Prerequisites

- Java Development Kit (JDK) 21 or newer
- Apache Maven 3.9+
- MySQL Server 8.0+ / 26.10+ and MySQL Workbench
- Postman (for API testing)

---

## 4. Database Creation Instructions

1. Open **MySQL Workbench** (or MySQL CLI) and connect to your MySQL server.
2. Run `database/schema.sql` to create the `property_rental_db` database and all 5 InnoDB tables:
   ```sql
   SOURCE database/schema.sql;
   ```
   Or in PowerShell:
   ```powershell
   & "C:\Program Files\MySQL\MySQL Server 26.10\bin\mysql.exe" -u root -p < database/schema.sql
   ```

---

## 5. MySQL Configuration

`src/main/resources/application.properties` reads database credentials from environment variables so no passwords are hardcoded:

| Environment Variable | Default Value        | Description                  |
|----------------------|----------------------|------------------------------|
| `DB_HOST`            | `localhost`          | MySQL server hostname        |
| `DB_PORT`            | `3306`               | MySQL server port            |
| `DB_NAME`            | `property_rental_db` | Database name                |
| `DB_USERNAME`        | `root`               | MySQL username               |
| `DB_PASSWORD`        | *(empty)*            | MySQL password               |
| `SERVER_PORT`        | `8080`               | Spring Boot HTTP server port |

Set the password in PowerShell before running the application:
```powershell
$env:DB_USERNAME="root"
$env:DB_PASSWORD="your_mysql_password"
```

---

## 6. How to Import Sample Data

Run `database/sample-data.sql` in MySQL Workbench or via CLI. It uses `INSERT IGNORE` so it will not create duplicate records if executed multiple times:

```powershell
& "C:\Program Files\MySQL\MySQL Server 26.10\bin\mysql.exe" -u root -p < database/sample-data.sql
```

---

## 7. How to Run the Spring Boot Application

From inside `Property_Rental_Backend`:

```powershell
mvn clean spring-boot:run
```

*(If `mvn` is not in your system PATH, use the installed Maven path, e.g. `& "$env:USERPROFILE\.m2\maven\apache-maven-3.9.9\bin\mvn.cmd" clean spring-boot:run`.)*

The API will be available at `http://localhost:8080`.

### Running the Integrated Angular Frontend

From inside `Property_Rental_Backend/frontend`:

```powershell
npm install
npm start
```

The Angular UI will be available at `http://localhost:4200` and is preconfigured to connect to `http://localhost:8080/api`.

---

## 8. API Endpoint Documentation

### Properties (`/api/properties`)
- `GET /api/properties` – List all properties (`200 OK`)
- `GET /api/properties/{id}` – Get property by ID (`200 OK` / `404 Not Found`)
- `POST /api/properties` – Create property (`201 Created` / `409 Conflict` on duplicate `propertyCode`)
- `PUT /api/properties/{id}` – Update property (`200 OK`)
- `DELETE /api/properties/{id}` – Delete property (`204 No Content` / `409 Conflict` if units exist)

Sample `POST /api/properties` body:
```json
{
  "propertyCode": "PROP-104",
  "propertyName": "Greenview Towers",
  "propertyType": "Apartment Complex",
  "address": "77 Park Lane",
  "city": "Bengaluru",
  "managerName": "Suresh Bhat",
  "active": true
}
```

### Rental Units (`/api/units`)
- `GET /api/units` – List all units (`200 OK`)
- `GET /api/units/{id}` – Get unit by ID (`200 OK`)
- `POST /api/units` – Create unit (`201 Created`)
- `PUT /api/units/{id}` – Update unit (`200 OK`)
- `DELETE /api/units/{id}` – Delete unit (`204 No Content` / `409 Conflict` if lease history exists)

### Tenants (`/api/tenants`)
- `GET /api/tenants` – List all tenants (`200 OK`)
- `GET /api/tenants/{id}` – Get tenant by ID (`200 OK`)
- `POST /api/tenants` – Create tenant (`201 Created`)
- `PUT /api/tenants/{id}` – Update tenant (`200 OK`)
- `DELETE /api/tenants/{id}` – Delete tenant (`204 No Content` / `409 Conflict` if lease history exists)

### Leases (`/api/leases`)
- `GET /api/leases` – List all leases (`200 OK`)
- `GET /api/leases/{id}` – Get lease by ID (`200 OK`)
- `POST /api/leases` – Create lease (`201 Created` / `409 Conflict` on overlapping active lease / `400 Bad Request` on invalid dates)
- `PUT /api/leases/{id}` – Update lease (`200 OK`)
- `DELETE /api/leases/{id}` – Delete lease (`204 No Content`)

Sample `POST /api/leases` body:
```json
{
  "leaseNumber": "LEASE-2026-005",
  "unitId": 5,
  "tenantId": 5,
  "startDate": "2026-12-20",
  "endDate": "2027-12-19",
  "monthlyRent": 20500.00,
  "depositAmount": 61500.00,
  "leaseStatus": "Active"
}
```

### Maintenance Requests (`/api/maintenance-requests`)
- `GET /api/maintenance-requests` – List all requests (`200 OK`)
- `GET /api/maintenance-requests/{id}` – Get request by ID (`200 OK`)
- `POST /api/maintenance-requests` – Create request (`201 Created`)
- `PUT /api/maintenance-requests/{id}` – Update status/resolution notes (`200 OK`)
- `DELETE /api/maintenance-requests/{id}` – Delete request (`204 No Content`)

Allowed statuses: `Open`, `Assigned`, `In Progress`, `Resolved`.

### Dashboard (`/api/dashboard`)
- `GET /api/dashboard/summary` – Returns live counts of properties, units, occupied/vacant units, active leases, tenants, and open maintenance requests.
- `GET /api/dashboard/expiring-leases` – Returns active leases expiring within the next 30 days.
- `GET /api/dashboard/vacant-units` – Returns all currently vacant rental units.

---

## 9. Postman Testing Instructions

1. Open Postman and click **Import**.
2. Select `postman/Property_Rental_API.postman_collection.json`.
3. Ensure the Spring Boot server is running on `http://localhost:8080` and `sample-data.sql` is loaded.
4. Run the requests in folders `1` through `7` to verify CRUD operations, business rules, and error responses.

---

## 10. Project Folder Structure

```text
Property_Rental_Backend/
├── application.properties.template
├── pom.xml
├── README.md
├── database/
│   ├── schema.sql
│   └── sample-data.sql
├── docs/
│   └── ER_DIAGRAM.md
├── postman/
│   └── Property_Rental_API.postman_collection.json
└── src/
    └── main/
        ├── java/com/propertymanagement/
        │   ├── PropertyRentalApplication.java
        │   ├── config/
        │   │   └── CorsConfig.java
        │   ├── controller/
        │   │   ├── DashboardController.java
        │   │   ├── LeaseController.java
        │   │   ├── MaintenanceRequestController.java
        │   │   ├── PropertyController.java
        │   │   ├── RentalUnitController.java
        │   │   └── TenantController.java
        │   ├── dto/
        │   │   ├── DashboardSummaryDto.java
        │   │   ├── LeaseRequestDto.java
        │   │   ├── LeaseResponseDto.java
        │   │   ├── MaintenanceRequestDto.java
        │   │   ├── MaintenanceResponseDto.java
        │   │   ├── PropertyRequestDto.java
        │   │   ├── PropertyResponseDto.java
        │   │   ├── RentalUnitRequestDto.java
        │   │   ├── RentalUnitResponseDto.java
        │   │   ├── TenantRequestDto.java
        │   │   └── TenantResponseDto.java
        │   ├── entity/
        │   │   ├── Lease.java
        │   │   ├── MaintenanceRequest.java
        │   │   ├── Property.java
        │   │   ├── RentalUnit.java
        │   │   └── Tenant.java
        │   ├── exception/
        │   │   ├── BadRequestException.java
        │   │   ├── ConflictException.java
        │   │   ├── DuplicateResourceException.java
        │   │   ├── ErrorResponse.java
        │   │   ├── GlobalExceptionHandler.java
        │   │   └── ResourceNotFoundException.java
        │   ├── repository/
        │   │   ├── LeaseRepository.java
        │   │   ├── MaintenanceRequestRepository.java
        │   │   ├── PropertyRepository.java
        │   │   ├── RentalUnitRepository.java
        │   │   └── TenantRepository.java
        │   └── service/
        │       ├── DashboardService.java
        │       ├── LeaseService.java
        │       ├── MaintenanceRequestService.java
        │       ├── PropertyService.java
        │       ├── RentalUnitService.java
        │       └── TenantService.java
        └── resources/
            └── application.properties
```
