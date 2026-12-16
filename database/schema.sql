-- ============================================================
-- Property Rental and Lease Administration System - MySQL Schema
-- ============================================================

CREATE DATABASE IF NOT EXISTS property_rental_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE property_rental_db;

-- 1. Properties Table
CREATE TABLE IF NOT EXISTS properties (
    property_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    property_code VARCHAR(30) NOT NULL UNIQUE,
    property_name VARCHAR(150) NOT NULL,
    property_type VARCHAR(50) NOT NULL,
    address VARCHAR(255) NOT NULL,
    city VARCHAR(100) NOT NULL,
    manager_name VARCHAR(100) NOT NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE
) ENGINE=InnoDB;

-- 2. Rental Units Table
CREATE TABLE IF NOT EXISTS rental_units (
    unit_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    property_id BIGINT NOT NULL,
    unit_number VARCHAR(30) NOT NULL,
    floor INT NOT NULL,
    bedrooms INT NOT NULL,
    monthly_rent DECIMAL(12, 2) NOT NULL,
    unit_status VARCHAR(30) NOT NULL DEFAULT 'Vacant',
    CONSTRAINT fk_rental_units_property
        FOREIGN KEY (property_id) REFERENCES properties (property_id)
        ON UPDATE CASCADE
        ON DELETE RESTRICT,
    CONSTRAINT uk_property_unit_number
        UNIQUE (property_id, unit_number)
) ENGINE=InnoDB;

-- 3. Tenants Table
CREATE TABLE IF NOT EXISTS tenants (
    tenant_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    tenant_code VARCHAR(30) NOT NULL UNIQUE,
    full_name VARCHAR(150) NOT NULL,
    phone VARCHAR(20) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    current_address VARCHAR(255) NOT NULL
) ENGINE=InnoDB;

-- 4. Leases Table
CREATE TABLE IF NOT EXISTS leases (
    lease_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    lease_number VARCHAR(40) NOT NULL UNIQUE,
    unit_id BIGINT NOT NULL,
    tenant_id BIGINT NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    monthly_rent DECIMAL(12, 2) NOT NULL,
    deposit_amount DECIMAL(12, 2) NOT NULL,
    lease_status VARCHAR(30) NOT NULL DEFAULT 'Active',
    CONSTRAINT fk_leases_unit
        FOREIGN KEY (unit_id) REFERENCES rental_units (unit_id)
        ON UPDATE CASCADE
        ON DELETE RESTRICT,
    CONSTRAINT fk_leases_tenant
        FOREIGN KEY (tenant_id) REFERENCES tenants (tenant_id)
        ON UPDATE CASCADE
        ON DELETE RESTRICT
) ENGINE=InnoDB;

-- 5. Maintenance Requests Table
CREATE TABLE IF NOT EXISTS maintenance_requests (
    request_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    unit_id BIGINT NOT NULL,
    tenant_id BIGINT NOT NULL,
    request_date DATETIME NOT NULL,
    issue_category VARCHAR(60) NOT NULL,
    description VARCHAR(1000) NOT NULL,
    priority VARCHAR(20) NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'Open',
    resolution_notes VARCHAR(1000) NULL,
    CONSTRAINT fk_maintenance_unit
        FOREIGN KEY (unit_id) REFERENCES rental_units (unit_id)
        ON UPDATE CASCADE
        ON DELETE RESTRICT,
    CONSTRAINT fk_maintenance_tenant
        FOREIGN KEY (tenant_id) REFERENCES tenants (tenant_id)
        ON UPDATE CASCADE
        ON DELETE RESTRICT
) ENGINE=InnoDB;
