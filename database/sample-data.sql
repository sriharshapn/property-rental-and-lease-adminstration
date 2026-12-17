-- ============================================================
-- Property Rental and Lease Administration System - Sample Data
-- Safe to run multiple times (uses INSERT IGNORE with unique keys)
-- ============================================================

USE property_rental_db;

-- 1. Properties
INSERT IGNORE INTO properties (property_id, property_code, property_name, property_type, address, city, manager_name, active) VALUES
(1, 'PROP-101', 'Maplewood Apartments', 'Apartment Complex', '120 Maplewood Ave', 'Bengaluru', 'Ananya Rao', TRUE),
(2, 'PROP-102', 'Oakridge Residences', 'Residential Villa', '45 Oakridge Road', 'Mysuru', 'Vikram Nair', TRUE),
(3, 'PROP-103', 'Harborview Plaza', 'Mixed Use', '88 Coastal Highway', 'Mangaluru', 'Meera Kulkarni', TRUE);

-- 2. Rental Units (4 Occupied, 2 Vacant)
INSERT IGNORE INTO rental_units (unit_id, property_id, unit_number, floor, bedrooms, monthly_rent, unit_status) VALUES
(1, 1, 'A-101', 1, 2, 18500.00, 'Occupied'),
(2, 1, 'A-102', 1, 1, 14000.00, 'Occupied'),
(3, 1, 'A-201', 2, 3, 24000.00, 'Vacant'),
(4, 2, 'B-101', 1, 2, 21000.00, 'Occupied'),
(5, 2, 'B-102', 1, 2, 20500.00, 'Vacant'),
(6, 3, 'C-301', 3, 2, 22500.00, 'Occupied');

-- 3. Tenants (4 with lease history, 1 without lease history)
INSERT IGNORE INTO tenants (tenant_id, tenant_code, full_name, phone, email, current_address) VALUES
(1, 'TEN-001', 'Rohan Sharma', '+91-9845011122', 'rohan.sharma@example.com', '120 Maplewood Ave, Apt A-101, Bengaluru'),
(2, 'TEN-002', 'Priya Menon', '+91-9845022233', 'priya.menon@example.com', '120 Maplewood Ave, Apt A-102, Bengaluru'),
(3, 'TEN-003', 'Karthik Hegde', '+91-9845033344', 'karthik.hegde@example.com', '45 Oakridge Road, Unit B-101, Mysuru'),
(4, 'TEN-004', 'Sneha Iyer', '+91-9845044455', 'sneha.iyer@example.com', '88 Coastal Highway, Unit C-301, Mangaluru'),
(5, 'TEN-005', 'Arjun Verma', '+91-9845055566', 'arjun.verma@example.com', '19 MG Road, Indiranagar, Bengaluru');

-- 4. Leases (4 Active leases matching Occupied units, 1 Expired lease)
-- Lease 4 expires in 15 days so /api/dashboard/expiring-leases returns an upcoming expiration
INSERT IGNORE INTO leases (lease_id, lease_number, unit_id, tenant_id, start_date, end_date, monthly_rent, deposit_amount, lease_status) VALUES
(1, 'LEASE-2026-001', 1, 1, DATE_SUB(CURDATE(), INTERVAL 180 DAY), DATE_ADD(CURDATE(), INTERVAL 185 DAY), 18500.00, 55500.00, 'Active'),
(2, 'LEASE-2026-002', 2, 2, DATE_SUB(CURDATE(), INTERVAL 120 DAY), DATE_ADD(CURDATE(), INTERVAL 245 DAY), 14000.00, 42000.00, 'Active'),
(3, 'LEASE-2026-003', 4, 3, DATE_SUB(CURDATE(), INTERVAL 90 DAY), DATE_ADD(CURDATE(), INTERVAL 275 DAY), 21000.00, 63000.00, 'Active'),
(4, 'LEASE-2026-004', 6, 4, DATE_SUB(CURDATE(), INTERVAL 350 DAY), DATE_ADD(CURDATE(), INTERVAL 15 DAY), 22500.00, 67500.00, 'Active'),
(5, 'LEASE-2025-009', 3, 1, DATE_SUB(CURDATE(), INTERVAL 400 DAY), DATE_SUB(CURDATE(), INTERVAL 35 DAY), 24000.00, 72000.00, 'Expired');

-- 5. Maintenance Requests (covering Open, Assigned, In Progress, Resolved)
INSERT IGNORE INTO maintenance_requests (request_id, unit_id, tenant_id, request_date, issue_category, description, priority, status, resolution_notes) VALUES
(1, 1, 1, DATE_SUB(NOW(), INTERVAL 2 DAY), 'Plumbing', 'Kitchen sink pipe is leaking slowly under the cabinet.', 'High', 'Open', NULL),
(2, 2, 2, DATE_SUB(NOW(), INTERVAL 5 DAY), 'Electrical', 'Bedroom ceiling fan regulator is not adjusting speed.', 'Medium', 'Assigned', 'Assigned to building electrician Suresh.'),
(3, 4, 3, DATE_SUB(NOW(), INTERVAL 7 DAY), 'HVAC', 'Living room AC unit needs coolant refill and filter cleaning.', 'Medium', 'In Progress', 'Technician ordered replacement air filter.'),
(4, 6, 4, DATE_SUB(NOW(), INTERVAL 14 DAY), 'Carpentry', 'Main door latch alignment was loose.', 'Low', 'Resolved', 'Latch tightened and aligned; verified with tenant.');
