package com.propertymanagement.controller;

import com.propertymanagement.dto.DashboardSummaryDto;
import com.propertymanagement.dto.LeaseResponseDto;
import com.propertymanagement.dto.RentalUnitResponseDto;
import com.propertymanagement.service.DashboardService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/dashboard")
public class DashboardController {

    private final DashboardService dashboardService;

    public DashboardController(DashboardService dashboardService) {
        this.dashboardService = dashboardService;
    }

    @GetMapping("/summary")
    public ResponseEntity<DashboardSummaryDto> getSummary() {
        return ResponseEntity.ok(dashboardService.getSummary());
    }

    @GetMapping("/expiring-leases")
    public ResponseEntity<List<LeaseResponseDto>> getExpiringLeases() {
        return ResponseEntity.ok(dashboardService.getExpiringLeases());
    }

    @GetMapping("/vacant-units")
    public ResponseEntity<List<RentalUnitResponseDto>> getVacantUnits() {
        return ResponseEntity.ok(dashboardService.getVacantUnits());
    }
}
