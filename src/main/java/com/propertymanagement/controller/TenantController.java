package com.propertymanagement.controller;

import com.propertymanagement.dto.TenantRequestDto;
import com.propertymanagement.dto.TenantResponseDto;
import com.propertymanagement.service.TenantService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/tenants")
public class TenantController {

    private final TenantService tenantService;

    public TenantController(TenantService tenantService) {
        this.tenantService = tenantService;
    }

    @GetMapping
    public ResponseEntity<List<TenantResponseDto>> getAllTenants() {
        return ResponseEntity.ok(tenantService.getAllTenants());
    }

    @GetMapping("/{id}")
    public ResponseEntity<TenantResponseDto> getTenantById(@PathVariable Long id) {
        return ResponseEntity.ok(tenantService.getTenantById(id));
    }

    @PostMapping
    public ResponseEntity<TenantResponseDto> createTenant(@Valid @RequestBody TenantRequestDto requestDto) {
        return ResponseEntity.status(HttpStatus.CREATED).body(tenantService.createTenant(requestDto));
    }

    @PutMapping("/{id}")
    public ResponseEntity<TenantResponseDto> updateTenant(@PathVariable Long id,
                                                          @Valid @RequestBody TenantRequestDto requestDto) {
        return ResponseEntity.ok(tenantService.updateTenant(id, requestDto));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteTenant(@PathVariable Long id) {
        tenantService.deleteTenant(id);
        return ResponseEntity.noContent().build();
    }
}
