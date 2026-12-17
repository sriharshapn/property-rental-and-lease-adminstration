package com.propertymanagement.controller;

import com.propertymanagement.dto.MaintenanceRequestDto;
import com.propertymanagement.dto.MaintenanceResponseDto;
import com.propertymanagement.service.MaintenanceRequestService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/maintenance-requests")
public class MaintenanceRequestController {

    private final MaintenanceRequestService maintenanceRequestService;

    public MaintenanceRequestController(MaintenanceRequestService maintenanceRequestService) {
        this.maintenanceRequestService = maintenanceRequestService;
    }

    @GetMapping
    public ResponseEntity<List<MaintenanceResponseDto>> getAllRequests() {
        return ResponseEntity.ok(maintenanceRequestService.getAllRequests());
    }

    @GetMapping("/{id}")
    public ResponseEntity<MaintenanceResponseDto> getRequestById(@PathVariable Long id) {
        return ResponseEntity.ok(maintenanceRequestService.getRequestById(id));
    }

    @PostMapping
    public ResponseEntity<MaintenanceResponseDto> createRequest(@Valid @RequestBody MaintenanceRequestDto requestDto) {
        return ResponseEntity.status(HttpStatus.CREATED).body(maintenanceRequestService.createRequest(requestDto));
    }

    @PutMapping("/{id}")
    public ResponseEntity<MaintenanceResponseDto> updateRequest(@PathVariable Long id,
                                                                @Valid @RequestBody MaintenanceRequestDto requestDto) {
        return ResponseEntity.ok(maintenanceRequestService.updateRequest(id, requestDto));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteRequest(@PathVariable Long id) {
        maintenanceRequestService.deleteRequest(id);
        return ResponseEntity.noContent().build();
    }
}
