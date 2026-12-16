package com.propertymanagement.repository;

import com.propertymanagement.entity.Lease;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface LeaseRepository extends JpaRepository<Lease, Long> {

    boolean existsByLeaseNumberIgnoreCase(String leaseNumber);

    boolean existsByLeaseNumberIgnoreCaseAndLeaseIdNot(String leaseNumber, Long leaseId);

    boolean existsByTenantTenantId(Long tenantId);

    boolean existsByRentalUnitUnitId(Long unitId);

    boolean existsByRentalUnitUnitIdAndLeaseStatusIgnoreCase(Long unitId, String leaseStatus);

    boolean existsByRentalUnitUnitIdAndLeaseStatusIgnoreCaseAndLeaseIdNot(Long unitId, String leaseStatus, Long leaseId);

    @Query("SELECT COUNT(l) > 0 FROM Lease l " +
           "WHERE l.rentalUnit.unitId = :unitId " +
           "AND LOWER(l.leaseStatus) = 'active' " +
           "AND (:excludeLeaseId IS NULL OR l.leaseId <> :excludeLeaseId) " +
           "AND l.startDate <= :endDate " +
           "AND l.endDate >= :startDate")
    boolean hasOverlappingActiveLease(@Param("unitId") Long unitId,
                                      @Param("startDate") LocalDate startDate,
                                      @Param("endDate") LocalDate endDate,
                                      @Param("excludeLeaseId") Long excludeLeaseId);

    long countByLeaseStatusIgnoreCase(String leaseStatus);

    List<Lease> findByLeaseStatusIgnoreCaseAndEndDateBetweenOrderByEndDateAsc(
            String leaseStatus, LocalDate startDate, LocalDate endDate);
}
