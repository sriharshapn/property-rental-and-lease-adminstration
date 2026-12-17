package com.propertymanagement.service;

import com.propertymanagement.dto.DashboardSummaryDto;
import com.propertymanagement.dto.LeaseResponseDto;
import com.propertymanagement.dto.RentalUnitResponseDto;
import com.propertymanagement.repository.LeaseRepository;
import com.propertymanagement.repository.MaintenanceRequestRepository;
import com.propertymanagement.repository.PropertyRepository;
import com.propertymanagement.repository.RentalUnitRepository;
import com.propertymanagement.repository.TenantRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class DashboardService {

    private static final int EXPIRING_LEASE_WINDOW_DAYS = 30;

    private final PropertyRepository propertyRepository;
    private final RentalUnitRepository rentalUnitRepository;
    private final TenantRepository tenantRepository;
    private final LeaseRepository leaseRepository;
    private final MaintenanceRequestRepository maintenanceRequestRepository;
    private final LeaseService leaseService;
    private final RentalUnitService rentalUnitService;

    public DashboardService(PropertyRepository propertyRepository,
                            RentalUnitRepository rentalUnitRepository,
                            TenantRepository tenantRepository,
                            LeaseRepository leaseRepository,
                            MaintenanceRequestRepository maintenanceRequestRepository,
                            LeaseService leaseService,
                            RentalUnitService rentalUnitService) {
        this.propertyRepository = propertyRepository;
        this.rentalUnitRepository = rentalUnitRepository;
        this.tenantRepository = tenantRepository;
        this.leaseRepository = leaseRepository;
        this.maintenanceRequestRepository = maintenanceRequestRepository;
        this.leaseService = leaseService;
        this.rentalUnitService = rentalUnitService;
    }

    @Transactional(readOnly = true)
    public DashboardSummaryDto getSummary() {
        long totalProperties = propertyRepository.count();
        long totalRentalUnits = rentalUnitRepository.count();
        long occupiedUnits = rentalUnitRepository.countByUnitStatusIgnoreCase("Occupied");
        long vacantUnits = rentalUnitRepository.countByUnitStatusIgnoreCase("Vacant");
        long activeLeases = leaseRepository.countByLeaseStatusIgnoreCase("Active");
        long totalTenants = tenantRepository.count();
        long openMaintenanceRequests = maintenanceRequestRepository.countByStatusIgnoreCase("Open");

        return new DashboardSummaryDto(
                totalProperties,
                totalRentalUnits,
                occupiedUnits,
                vacantUnits,
                activeLeases,
                totalTenants,
                openMaintenanceRequests
        );
    }

    @Transactional(readOnly = true)
    public List<LeaseResponseDto> getExpiringLeases() {
        return leaseService.getExpiringLeases(EXPIRING_LEASE_WINDOW_DAYS);
    }

    @Transactional(readOnly = true)
    public List<RentalUnitResponseDto> getVacantUnits() {
        return rentalUnitService.getVacantUnits();
    }
}
