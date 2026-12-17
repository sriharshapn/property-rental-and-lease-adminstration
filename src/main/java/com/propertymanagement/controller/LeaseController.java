package com.propertymanagement.controller;

import com.propertymanagement.dto.LeaseRequestDto;
import com.propertymanagement.dto.LeaseResponseDto;
import com.propertymanagement.service.LeaseService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/leases")
public class LeaseController {

    private final LeaseService leaseService;

    public LeaseController(LeaseService leaseService) {
        this.leaseService = leaseService;
    }

    @GetMapping
    public ResponseEntity<List<LeaseResponseDto>> getAllLeases() {
        return ResponseEntity.ok(leaseService.getAllLeases());
    }

    @GetMapping("/{id}")
    public ResponseEntity<LeaseResponseDto> getLeaseById(@PathVariable Long id) {
        return ResponseEntity.ok(leaseService.getLeaseById(id));
    }

    @PostMapping
    public ResponseEntity<LeaseResponseDto> createLease(@Valid @RequestBody LeaseRequestDto requestDto) {
        return ResponseEntity.status(HttpStatus.CREATED).body(leaseService.createLease(requestDto));
    }

    @PutMapping("/{id}")
    public ResponseEntity<LeaseResponseDto> updateLease(@PathVariable Long id,
                                                        @Valid @RequestBody LeaseRequestDto requestDto) {
        return ResponseEntity.ok(leaseService.updateLease(id, requestDto));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteLease(@PathVariable Long id) {
        leaseService.deleteLease(id);
        return ResponseEntity.noContent().build();
    }
}
