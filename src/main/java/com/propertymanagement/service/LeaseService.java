package com.propertymanagement.service;

import com.propertymanagement.dto.LeaseRequestDto;
import com.propertymanagement.dto.LeaseResponseDto;
import com.propertymanagement.entity.Lease;
import com.propertymanagement.entity.RentalUnit;
import com.propertymanagement.entity.Tenant;
import com.propertymanagement.exception.BadRequestException;
import com.propertymanagement.exception.ConflictException;
import com.propertymanagement.exception.DuplicateResourceException;
import com.propertymanagement.exception.ResourceNotFoundException;
import com.propertymanagement.repository.LeaseRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.Set;

@Service
public class LeaseService {

    private static final Set<String> VALID_LEASE_STATUSES = Set.of("Active", "Expired", "Cancelled", "Completed");

    private final LeaseRepository leaseRepository;
    private final RentalUnitService rentalUnitService;
    private final TenantService tenantService;

    public LeaseService(LeaseRepository leaseRepository,
                        RentalUnitService rentalUnitService,
                        TenantService tenantService) {
        this.leaseRepository = leaseRepository;
        this.rentalUnitService = rentalUnitService;
        this.tenantService = tenantService;
    }

    @Transactional(readOnly = true)
    public List<LeaseResponseDto> getAllLeases() {
        return leaseRepository.findAll()
                .stream()
                .map(this::toResponseDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public LeaseResponseDto getLeaseById(Long id) {
        return toResponseDto(findLeaseOrThrow(id));
    }

    @Transactional(readOnly = true)
    public List<LeaseResponseDto> getExpiringLeases(int days) {
        LocalDate today = LocalDate.now();
        LocalDate targetDate = today.plusDays(days);
        return leaseRepository.findByLeaseStatusIgnoreCaseAndEndDateBetweenOrderByEndDateAsc("Active", today, targetDate)
                .stream()
                .map(this::toResponseDto)
                .toList();
    }

    @Transactional
    public LeaseResponseDto createLease(LeaseRequestDto dto) {
        validateDateRange(dto.getStartDate(), dto.getEndDate());
        String leaseNumber = dto.getLeaseNumber().trim();

        if (leaseRepository.existsByLeaseNumberIgnoreCase(leaseNumber)) {
            throw new DuplicateResourceException("Lease with number '" + leaseNumber + "' already exists.");
        }

        RentalUnit unit = rentalUnitService.findUnitOrThrow(dto.getUnitId());
        Tenant tenant = tenantService.findTenantOrThrow(dto.getTenantId());
        String status = normalizeAndValidateStatus(dto.getLeaseStatus());

        if ("Active".equals(status)) {
            ensureNoOverlappingActiveLease(unit.getUnitId(), dto.getStartDate(), dto.getEndDate(), null);
        }

        Lease lease = new Lease();
        lease.setLeaseNumber(leaseNumber);
        lease.setRentalUnit(unit);
        lease.setTenant(tenant);
        lease.setStartDate(dto.getStartDate());
        lease.setEndDate(dto.getEndDate());
        lease.setMonthlyRent(dto.getMonthlyRent());
        lease.setDepositAmount(dto.getDepositAmount());
        lease.setLeaseStatus(status);

        Lease saved = leaseRepository.save(lease);
        rentalUnitService.syncOccupancyStatus(unit);
        return toResponseDto(saved);
    }

    @Transactional
    public LeaseResponseDto updateLease(Long id, LeaseRequestDto dto) {
        Lease existingLease = findLeaseOrThrow(id);
        validateDateRange(dto.getStartDate(), dto.getEndDate());

        String leaseNumber = dto.getLeaseNumber().trim();
        if (leaseRepository.existsByLeaseNumberIgnoreCaseAndLeaseIdNot(leaseNumber, id)) {
            throw new DuplicateResourceException("Lease with number '" + leaseNumber + "' already exists.");
        }

        RentalUnit previousUnit = existingLease.getRentalUnit();
        RentalUnit newUnit = rentalUnitService.findUnitOrThrow(dto.getUnitId());
        Tenant tenant = tenantService.findTenantOrThrow(dto.getTenantId());

        String currentStatus = existingLease.getLeaseStatus();
        String newStatus = normalizeAndValidateStatus(dto.getLeaseStatus());
        validateStatusTransition(currentStatus, newStatus);

        if ("Active".equals(newStatus)) {
            ensureNoOverlappingActiveLease(newUnit.getUnitId(), dto.getStartDate(), dto.getEndDate(), id);
        }

        existingLease.setLeaseNumber(leaseNumber);
        existingLease.setRentalUnit(newUnit);
        existingLease.setTenant(tenant);
        existingLease.setStartDate(dto.getStartDate());
        existingLease.setEndDate(dto.getEndDate());
        existingLease.setMonthlyRent(dto.getMonthlyRent());
        existingLease.setDepositAmount(dto.getDepositAmount());
        existingLease.setLeaseStatus(newStatus);

        Lease updated = leaseRepository.save(existingLease);
        rentalUnitService.syncOccupancyStatus(newUnit);
        if (!previousUnit.getUnitId().equals(newUnit.getUnitId())) {
            rentalUnitService.syncOccupancyStatus(previousUnit);
        }
        return toResponseDto(updated);
    }

    @Transactional
    public void deleteLease(Long id) {
        Lease lease = findLeaseOrThrow(id);
        RentalUnit unit = lease.getRentalUnit();
        leaseRepository.delete(lease);
        leaseRepository.flush();
        rentalUnitService.syncOccupancyStatus(unit);
    }

    private Lease findLeaseOrThrow(Long id) {
        return leaseRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Lease not found with ID: " + id));
    }

    private void validateDateRange(LocalDate startDate, LocalDate endDate) {
        if (startDate == null || endDate == null || !endDate.isAfter(startDate)) {
            throw new BadRequestException("Lease end date must be strictly after start date.");
        }
    }

    private void ensureNoOverlappingActiveLease(Long unitId, LocalDate startDate, LocalDate endDate, Long excludeLeaseId) {
        if (leaseRepository.hasOverlappingActiveLease(unitId, startDate, endDate, excludeLeaseId)) {
            throw new ConflictException("Rental unit is already occupied by an overlapping active lease during the requested period.");
        }
    }

    private String normalizeAndValidateStatus(String rawStatus) {
        if (rawStatus == null || rawStatus.isBlank()) {
            return "Active";
        }
        for (String valid : VALID_LEASE_STATUSES) {
            if (valid.equalsIgnoreCase(rawStatus.trim())) {
                return valid;
            }
        }
        throw new BadRequestException("Invalid lease status '" + rawStatus
                + "'. Allowed values: Active, Expired, Cancelled, Completed.");
    }

    private void validateStatusTransition(String currentStatus, String newStatus) {
        if (currentStatus.equalsIgnoreCase(newStatus)) {
            return;
        }
        if (!"Active".equalsIgnoreCase(currentStatus)) {
            throw new BadRequestException("Invalid lease status transition from '" + currentStatus
                    + "' to '" + newStatus + "'. Closed leases cannot change status.");
        }
    }

    public LeaseResponseDto toResponseDto(Lease lease) {
        LeaseResponseDto dto = new LeaseResponseDto();
        dto.setLeaseId(lease.getLeaseId());
        dto.setLeaseNumber(lease.getLeaseNumber());
        dto.setUnitId(lease.getRentalUnit().getUnitId());
        dto.setUnitNumber(lease.getRentalUnit().getUnitNumber());
        dto.setPropertyName(lease.getRentalUnit().getProperty().getPropertyName());
        dto.setTenantId(lease.getTenant().getTenantId());
        dto.setTenantName(lease.getTenant().getFullName());
        dto.setTenantCode(lease.getTenant().getTenantCode());
        dto.setStartDate(lease.getStartDate());
        dto.setEndDate(lease.getEndDate());
        dto.setMonthlyRent(lease.getMonthlyRent());
        dto.setDepositAmount(lease.getDepositAmount());
        dto.setLeaseStatus(lease.getLeaseStatus());
        return dto;
    }
}
