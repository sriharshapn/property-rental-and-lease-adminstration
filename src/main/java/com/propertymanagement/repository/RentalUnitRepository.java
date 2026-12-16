package com.propertymanagement.repository;

import com.propertymanagement.entity.RentalUnit;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface RentalUnitRepository extends JpaRepository<RentalUnit, Long> {

    boolean existsByPropertyPropertyIdAndUnitNumberIgnoreCase(Long propertyId, String unitNumber);

    boolean existsByPropertyPropertyIdAndUnitNumberIgnoreCaseAndUnitIdNot(Long propertyId, String unitNumber, Long unitId);

    boolean existsByPropertyPropertyId(Long propertyId);

    long countByUnitStatusIgnoreCase(String unitStatus);

    List<RentalUnit> findByUnitStatusIgnoreCase(String unitStatus);
}
