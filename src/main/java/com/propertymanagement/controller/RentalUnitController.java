package com.propertymanagement.controller;

import com.propertymanagement.dto.RentalUnitRequestDto;
import com.propertymanagement.dto.RentalUnitResponseDto;
import com.propertymanagement.service.RentalUnitService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/units")
public class RentalUnitController {

    private final RentalUnitService rentalUnitService;

    public RentalUnitController(RentalUnitService rentalUnitService) {
        this.rentalUnitService = rentalUnitService;
    }

    @GetMapping
    public ResponseEntity<List<RentalUnitResponseDto>> getAllUnits() {
        return ResponseEntity.ok(rentalUnitService.getAllUnits());
    }

    @GetMapping("/{id}")
    public ResponseEntity<RentalUnitResponseDto> getUnitById(@PathVariable Long id) {
        return ResponseEntity.ok(rentalUnitService.getUnitById(id));
    }

    @PostMapping
    public ResponseEntity<RentalUnitResponseDto> createUnit(@Valid @RequestBody RentalUnitRequestDto requestDto) {
        return ResponseEntity.status(HttpStatus.CREATED).body(rentalUnitService.createUnit(requestDto));
    }

    @PutMapping("/{id}")
    public ResponseEntity<RentalUnitResponseDto> updateUnit(@PathVariable Long id,
                                                            @Valid @RequestBody RentalUnitRequestDto requestDto) {
        return ResponseEntity.ok(rentalUnitService.updateUnit(id, requestDto));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteUnit(@PathVariable Long id) {
        rentalUnitService.deleteUnit(id);
        return ResponseEntity.noContent().build();
    }
}
