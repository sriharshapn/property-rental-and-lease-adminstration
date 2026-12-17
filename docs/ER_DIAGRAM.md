# Database Entity-Relationship (ER) Diagram

The **Property Rental and Lease Administration System** uses exactly five relational tables in MySQL (`property_rental_db`, InnoDB engine).

```mermaid
erDiagram
    PROPERTIES {
        BIGINT property_id PK
        VARCHAR property_code UK
        VARCHAR property_name
        VARCHAR property_type
        VARCHAR address
        VARCHAR city
        VARCHAR manager_name
        BOOLEAN active
    }

    RENTAL_UNITS {
        BIGINT unit_id PK
        BIGINT property_id FK
        VARCHAR unit_number
        INT floor
        INT bedrooms
        DECIMAL monthly_rent
        VARCHAR unit_status
    }

    TENANTS {
        BIGINT tenant_id PK
        VARCHAR tenant_code UK
        VARCHAR full_name
        VARCHAR phone
        VARCHAR email UK
        VARCHAR current_address
    }

    LEASES {
        BIGINT lease_id PK
        VARCHAR lease_number UK
        BIGINT unit_id FK
        BIGINT tenant_id FK
        DATE start_date
        DATE end_date
        DECIMAL monthly_rent
        DECIMAL deposit_amount
        VARCHAR lease_status
    }

    MAINTENANCE_REQUESTS {
        BIGINT request_id PK
        BIGINT unit_id FK
        BIGINT tenant_id FK
        DATETIME request_date
        VARCHAR issue_category
        VARCHAR description
        VARCHAR priority
        VARCHAR status
        VARCHAR resolution_notes
    }

    PROPERTIES ||--o{ RENTAL_UNITS : "contains (1:N)"
    RENTAL_UNITS ||--o{ LEASES : "leased via (1:N)"
    TENANTS ||--o{ LEASES : "signs (1:N)"
    RENTAL_UNITS ||--o{ MAINTENANCE_REQUESTS : "has (1:N)"
    TENANTS ||--o{ MAINTENANCE_REQUESTS : "submits (1:N)"
```

## Relationship Summary

1. **Property -> RentalUnit (1 : N)**
   - One property can contain multiple rental units (`rental_units.property_id` references `properties.property_id`).
   - `(property_id, unit_number)` is unique so unit numbers cannot repeat within the same property.
2. **RentalUnit -> Lease (1 : N)**
   - A rental unit can have multiple leases over time, but **cannot** have overlapping `Active` leases.
3. **Tenant -> Lease (1 : N)**
   - A tenant can have multiple leases over time (`leases.tenant_id` references `tenants.tenant_id`).
4. **RentalUnit -> MaintenanceRequest (1 : N)** & **Tenant -> MaintenanceRequest (1 : N)**
   - Each maintenance request is linked to an existing rental unit (`unit_id`) and reporting tenant (`tenant_id`).
