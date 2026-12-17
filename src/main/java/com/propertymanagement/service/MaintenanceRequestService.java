package com.propertymanagement.service;

import com.propertymanagement.dto.MaintenanceRequestDto;
import com.propertymanagement.dto.MaintenanceResponseDto;
import com.propertymanagement.entity.MaintenanceRequest;
import com.propertymanagement.entity.RentalUnit;
import com.propertymanagement.entity.Tenant;
import com.propertymanagement.exception.BadRequestException;
import com.propertymanagement.exception.ResourceNotFoundException;
import com.propertymanagement.repository.MaintenanceRequestRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Set;

@Service
public class MaintenanceRequestService {

    private static final Set<String> VALID_STATUSES = Set.of("Open", "Assigned", "In Progress", "Resolved");
    private static final Set<String> VALID_PRIORITIES = Set.of("Low", "Medium", "High", "Urgent");

    private final MaintenanceRequestRepository maintenanceRequestRepository;
    private final RentalUnitService rentalUnitService;
    private final TenantService tenantService;

    public MaintenanceRequestService(MaintenanceRequestRepository maintenanceRequestRepository,
                                     RentalUnitService rentalUnitService,
                                     TenantService tenantService) {
        this.maintenanceRequestRepository = maintenanceRequestRepository;
        this.rentalUnitService = rentalUnitService;
        this.tenantService = tenantService;
    }

    @Transactional(readOnly = true)
    public List<MaintenanceResponseDto> getAllRequests() {
        return maintenanceRequestRepository.findAll()
                .stream()
                .map(this::toResponseDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public MaintenanceResponseDto getRequestById(Long id) {
        return toResponseDto(findRequestOrThrow(id));
    }

    @Transactional
    public MaintenanceResponseDto createRequest(MaintenanceRequestDto dto) {
        RentalUnit unit = rentalUnitService.findUnitOrThrow(dto.getUnitId());
        Tenant tenant = tenantService.findTenantOrThrow(dto.getTenantId());

        String priority = normalizeAndValidatePriority(dto.getPriority());
        String status = normalizeAndValidateStatus(dto.getStatus());

        MaintenanceRequest request = new MaintenanceRequest();
        request.setRentalUnit(unit);
        request.setTenant(tenant);
        request.setRequestDate(dto.getRequestDate() != null ? dto.getRequestDate() : LocalDateTime.now());
        request.setIssueCategory(dto.getIssueCategory().trim());
        request.setDescription(dto.getDescription().trim());
        request.setPriority(priority);
        request.setStatus(status);
        request.setResolutionNotes(dto.getResolutionNotes() != null ? dto.getResolutionNotes().trim() : null);

        return toResponseDto(maintenanceRequestRepository.save(request));
    }

    @Transactional
    public MaintenanceResponseDto updateRequest(Long id, MaintenanceRequestDto dto) {
        MaintenanceRequest request = findRequestOrThrow(id);
        RentalUnit unit = rentalUnitService.findUnitOrThrow(dto.getUnitId());
        Tenant tenant = tenantService.findTenantOrThrow(dto.getTenantId());

        String priority = normalizeAndValidatePriority(dto.getPriority());
        String status = normalizeAndValidateStatus(dto.getStatus());

        request.setRentalUnit(unit);
        request.setTenant(tenant);
        if (dto.getRequestDate() != null) {
            request.setRequestDate(dto.getRequestDate());
        }
        request.setIssueCategory(dto.getIssueCategory().trim());
        request.setDescription(dto.getDescription().trim());
        request.setPriority(priority);
        request.setStatus(status);
        request.setResolutionNotes(dto.getResolutionNotes() != null ? dto.getResolutionNotes().trim() : null);

        return toResponseDto(maintenanceRequestRepository.save(request));
    }

    @Transactional
    public void deleteRequest(Long id) {
        MaintenanceRequest request = findRequestOrThrow(id);
        maintenanceRequestRepository.delete(request);
    }

    private MaintenanceRequest findRequestOrThrow(Long id) {
        return maintenanceRequestRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Maintenance request not found with ID: " + id));
    }

    private String normalizeAndValidateStatus(String rawStatus) {
        if (rawStatus == null || rawStatus.isBlank()) {
            return "Open";
        }
        for (String valid : VALID_STATUSES) {
            if (valid.equalsIgnoreCase(rawStatus.trim())) {
                return valid;
            }
        }
        throw new BadRequestException("Invalid maintenance status '" + rawStatus
                + "'. Allowed values: Open, Assigned, In Progress, Resolved.");
    }

    private String normalizeAndValidatePriority(String rawPriority) {
        for (String valid : VALID_PRIORITIES) {
            if (valid.equalsIgnoreCase(rawPriority.trim())) {
                return valid;
            }
        }
        throw new BadRequestException("Invalid priority '" + rawPriority
                + "'. Allowed values: Low, Medium, High, Urgent.");
    }

    private MaintenanceResponseDto toResponseDto(MaintenanceRequest request) {
        MaintenanceResponseDto dto = new MaintenanceResponseDto();
        dto.setRequestId(request.getRequestId());
        dto.setUnitId(request.getRentalUnit().getUnitId());
        dto.setUnitNumber(request.getRentalUnit().getUnitNumber());
        dto.setPropertyName(request.getRentalUnit().getProperty().getPropertyName());
        dto.setTenantId(request.getTenant().getTenantId());
        dto.setTenantName(request.getTenant().getFullName());
        dto.setRequestDate(request.getRequestDate());
        dto.setIssueCategory(request.getIssueCategory());
        dto.setDescription(request.getDescription());
        dto.setPriority(request.getPriority());
        dto.setStatus(request.getStatus());
        dto.setResolutionNotes(request.getResolutionNotes());
        return dto;
    }
}
