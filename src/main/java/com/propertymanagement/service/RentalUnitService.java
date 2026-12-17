package com.propertymanagement.service;

import com.propertymanagement.dto.RentalUnitRequestDto;
import com.propertymanagement.dto.RentalUnitResponseDto;
import com.propertymanagement.entity.Property;
import com.propertymanagement.entity.RentalUnit;
import com.propertymanagement.exception.BadRequestException;
import com.propertymanagement.exception.ConflictException;
import com.propertymanagement.exception.DuplicateResourceException;
import com.propertymanagement.exception.ResourceNotFoundException;
import com.propertymanagement.repository.LeaseRepository;
import com.propertymanagement.repository.MaintenanceRequestRepository;
import com.propertymanagement.repository.RentalUnitRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Set;

@Service
public class RentalUnitService {

    private static final Set<String> VALID_STATUSES = Set.of("Vacant", "Occupied", "Under Maintenance");

    private final RentalUnitRepository rentalUnitRepository;
    private final PropertyService propertyService;
    private final LeaseRepository leaseRepository;
    private final MaintenanceRequestRepository maintenanceRequestRepository;

    public RentalUnitService(RentalUnitRepository rentalUnitRepository,
                             PropertyService propertyService,
                             LeaseRepository leaseRepository,
                             MaintenanceRequestRepository maintenanceRequestRepository) {
        this.rentalUnitRepository = rentalUnitRepository;
        this.propertyService = propertyService;
        this.leaseRepository = leaseRepository;
        this.maintenanceRequestRepository = maintenanceRequestRepository;
    }

    @Transactional(readOnly = true)
    public List<RentalUnitResponseDto> getAllUnits() {
        return rentalUnitRepository.findAll()
                .stream()
                .map(this::toResponseDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public RentalUnitResponseDto getUnitById(Long id) {
        return toResponseDto(findUnitOrThrow(id));
    }

    @Transactional(readOnly = true)
    public List<RentalUnitResponseDto> getVacantUnits() {
        return rentalUnitRepository.findByUnitStatusIgnoreCase("Vacant")
                .stream()
                .map(this::toResponseDto)
                .toList();
    }

    @Transactional
    public RentalUnitResponseDto createUnit(RentalUnitRequestDto dto) {
        Property property = propertyService.findPropertyOrThrow(dto.getPropertyId());
        String unitNumber = dto.getUnitNumber().trim();

        if (rentalUnitRepository.existsByPropertyPropertyIdAndUnitNumberIgnoreCase(property.getPropertyId(), unitNumber)) {
            throw new DuplicateResourceException("Unit number '" + unitNumber
                    + "' already exists in property '" + property.getPropertyName() + "'.");
        }

        String status = normalizeAndValidateStatus(dto.getUnitStatus());
        if ("Occupied".equals(status)) {
            throw new BadRequestException("A new rental unit cannot be created with status 'Occupied' before an active lease exists.");
        }

        RentalUnit unit = new RentalUnit();
        unit.setProperty(property);
        unit.setUnitNumber(unitNumber);
        unit.setFloor(dto.getFloor());
        unit.setBedrooms(dto.getBedrooms());
        unit.setMonthlyRent(dto.getMonthlyRent());
        unit.setUnitStatus(status);

        return toResponseDto(rentalUnitRepository.save(unit));
    }

    @Transactional
    public RentalUnitResponseDto updateUnit(Long id, RentalUnitRequestDto dto) {
        RentalUnit unit = findUnitOrThrow(id);
        Property property = propertyService.findPropertyOrThrow(dto.getPropertyId());
        String unitNumber = dto.getUnitNumber().trim();

        if (rentalUnitRepository.existsByPropertyPropertyIdAndUnitNumberIgnoreCaseAndUnitIdNot(
                property.getPropertyId(), unitNumber, id)) {
            throw new DuplicateResourceException("Unit number '" + unitNumber
                    + "' already exists in property '" + property.getPropertyName() + "'.");
        }

        String requestedStatus = normalizeAndValidateStatus(dto.getUnitStatus());
        boolean hasActiveLease = leaseRepository.existsByRentalUnitUnitIdAndLeaseStatusIgnoreCase(id, "Active");
        if (hasActiveLease && "Vacant".equals(requestedStatus)) {
            throw new ConflictException("Unit '" + unit.getUnitNumber()
                    + "' has an active lease and cannot be marked as Vacant.");
        }

        unit.setProperty(property);
        unit.setUnitNumber(unitNumber);
        unit.setFloor(dto.getFloor());
        unit.setBedrooms(dto.getBedrooms());
        unit.setMonthlyRent(dto.getMonthlyRent());
        unit.setUnitStatus(hasActiveLease && !"Under Maintenance".equals(requestedStatus) ? "Occupied" : requestedStatus);

        return toResponseDto(rentalUnitRepository.save(unit));
    }

    @Transactional
    public void deleteUnit(Long id) {
        RentalUnit unit = findUnitOrThrow(id);
        if (leaseRepository.existsByRentalUnitUnitId(id)) {
            throw new ConflictException("Cannot delete rental unit '" + unit.getUnitNumber()
                    + "' because it has existing lease history.");
        }
        if (maintenanceRequestRepository.existsByRentalUnitUnitId(id)) {
            throw new ConflictException("Cannot delete rental unit '" + unit.getUnitNumber()
                    + "' because it has associated maintenance requests.");
        }
        rentalUnitRepository.delete(unit);
    }

    public RentalUnit findUnitOrThrow(Long id) {
        return rentalUnitRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Rental unit not found with ID: " + id));
    }

    @Transactional
    public void syncOccupancyStatus(RentalUnit unit) {
        boolean hasActiveLease = leaseRepository.existsByRentalUnitUnitIdAndLeaseStatusIgnoreCase(unit.getUnitId(), "Active");
        if (hasActiveLease) {
            unit.setUnitStatus("Occupied");
        } else if ("Occupied".equalsIgnoreCase(unit.getUnitStatus())) {
            unit.setUnitStatus("Vacant");
        }
        rentalUnitRepository.save(unit);
    }

    private String normalizeAndValidateStatus(String rawStatus) {
        if (rawStatus == null || rawStatus.isBlank()) {
            return "Vacant";
        }
        for (String valid : VALID_STATUSES) {
            if (valid.equalsIgnoreCase(rawStatus.trim())) {
                return valid;
            }
        }
        throw new BadRequestException("Invalid unit status '" + rawStatus
                + "'. Allowed values: Vacant, Occupied, Under Maintenance.");
    }

    public RentalUnitResponseDto toResponseDto(RentalUnit unit) {
        RentalUnitResponseDto dto = new RentalUnitResponseDto();
        dto.setUnitId(unit.getUnitId());
        dto.setPropertyId(unit.getProperty().getPropertyId());
        dto.setPropertyName(unit.getProperty().getPropertyName());
        dto.setPropertyCode(unit.getProperty().getPropertyCode());
        dto.setUnitNumber(unit.getUnitNumber());
        dto.setFloor(unit.getFloor());
        dto.setBedrooms(unit.getBedrooms());
        dto.setMonthlyRent(unit.getMonthlyRent());
        dto.setUnitStatus(unit.getUnitStatus());
        return dto;
    }
}
