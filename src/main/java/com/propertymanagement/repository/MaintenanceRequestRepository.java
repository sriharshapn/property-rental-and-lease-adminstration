package com.propertymanagement.repository;

import com.propertymanagement.entity.MaintenanceRequest;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface MaintenanceRequestRepository extends JpaRepository<MaintenanceRequest, Long> {

    boolean existsByRentalUnitUnitId(Long unitId);

    boolean existsByTenantTenantId(Long tenantId);

    long countByStatusIgnoreCase(String status);
}
