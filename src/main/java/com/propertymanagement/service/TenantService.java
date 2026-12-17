package com.propertymanagement.service;

import com.propertymanagement.dto.TenantRequestDto;
import com.propertymanagement.dto.TenantResponseDto;
import com.propertymanagement.entity.Tenant;
import com.propertymanagement.exception.ConflictException;
import com.propertymanagement.exception.DuplicateResourceException;
import com.propertymanagement.exception.ResourceNotFoundException;
import com.propertymanagement.repository.LeaseRepository;
import com.propertymanagement.repository.MaintenanceRequestRepository;
import com.propertymanagement.repository.TenantRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class TenantService {

    private final TenantRepository tenantRepository;
    private final LeaseRepository leaseRepository;
    private final MaintenanceRequestRepository maintenanceRequestRepository;

    public TenantService(TenantRepository tenantRepository,
                         LeaseRepository leaseRepository,
                         MaintenanceRequestRepository maintenanceRequestRepository) {
        this.tenantRepository = tenantRepository;
        this.leaseRepository = leaseRepository;
        this.maintenanceRequestRepository = maintenanceRequestRepository;
    }

    @Transactional(readOnly = true)
    public List<TenantResponseDto> getAllTenants() {
        return tenantRepository.findAll()
                .stream()
                .map(this::toResponseDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public TenantResponseDto getTenantById(Long id) {
        return toResponseDto(findTenantOrThrow(id));
    }

    @Transactional
    public TenantResponseDto createTenant(TenantRequestDto dto) {
        String code = dto.getTenantCode().trim();
        String email = dto.getEmail().trim();

        if (tenantRepository.existsByTenantCodeIgnoreCase(code)) {
            throw new DuplicateResourceException("Tenant with code '" + code + "' already exists.");
        }
        if (tenantRepository.existsByEmailIgnoreCase(email)) {
            throw new DuplicateResourceException("Tenant with email '" + email + "' already exists.");
        }

        Tenant tenant = new Tenant();
        mapRequestToEntity(dto, tenant);
        return toResponseDto(tenantRepository.save(tenant));
    }

    @Transactional
    public TenantResponseDto updateTenant(Long id, TenantRequestDto dto) {
        Tenant tenant = findTenantOrThrow(id);
        String code = dto.getTenantCode().trim();
        String email = dto.getEmail().trim();

        if (tenantRepository.existsByTenantCodeIgnoreCaseAndTenantIdNot(code, id)) {
            throw new DuplicateResourceException("Tenant with code '" + code + "' already exists.");
        }
        if (tenantRepository.existsByEmailIgnoreCaseAndTenantIdNot(email, id)) {
            throw new DuplicateResourceException("Tenant with email '" + email + "' already exists.");
        }

        mapRequestToEntity(dto, tenant);
        return toResponseDto(tenantRepository.save(tenant));
    }

    @Transactional
    public void deleteTenant(Long id) {
        Tenant tenant = findTenantOrThrow(id);
        if (leaseRepository.existsByTenantTenantId(id)) {
            throw new ConflictException("Cannot delete tenant '" + tenant.getFullName()
                    + "' because they have existing lease history.");
        }
        if (maintenanceRequestRepository.existsByTenantTenantId(id)) {
            throw new ConflictException("Cannot delete tenant '" + tenant.getFullName()
                    + "' because they have associated maintenance requests.");
        }
        tenantRepository.delete(tenant);
    }

    public Tenant findTenantOrThrow(Long id) {
        return tenantRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Tenant not found with ID: " + id));
    }

    private void mapRequestToEntity(TenantRequestDto dto, Tenant tenant) {
        tenant.setTenantCode(dto.getTenantCode().trim());
        tenant.setFullName(dto.getFullName().trim());
        tenant.setPhone(dto.getPhone().trim());
        tenant.setEmail(dto.getEmail().trim());
        tenant.setCurrentAddress(dto.getCurrentAddress().trim());
    }

    private TenantResponseDto toResponseDto(Tenant tenant) {
        TenantResponseDto dto = new TenantResponseDto();
        dto.setTenantId(tenant.getTenantId());
        dto.setTenantCode(tenant.getTenantCode());
        dto.setFullName(tenant.getFullName());
        dto.setPhone(tenant.getPhone());
        dto.setEmail(tenant.getEmail());
        dto.setCurrentAddress(tenant.getCurrentAddress());
        return dto;
    }
}
