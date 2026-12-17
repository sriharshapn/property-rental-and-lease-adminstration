package com.propertymanagement.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

public class RentalUnitRequestDto {

    @NotNull(message = "Property ID is required.")
    private Long propertyId;

    @NotBlank(message = "Unit number is required.")
    @Size(max = 30, message = "Unit number must not exceed 30 characters.")
    private String unitNumber;

    @NotNull(message = "Floor is required.")
    @Min(value = 0, message = "Floor must be 0 or greater.")
    private Integer floor;

    @NotNull(message = "Bedrooms count is required.")
    @Min(value = 0, message = "Bedrooms must be 0 or greater.")
    private Integer bedrooms;

    @NotNull(message = "Monthly rent is required.")
    @DecimalMin(value = "0.01", message = "Monthly rent must be greater than zero.")
    private BigDecimal monthlyRent;

    @Size(max = 30, message = "Unit status must not exceed 30 characters.")
    private String unitStatus = "Vacant";

    public Long getPropertyId() {
        return propertyId;
    }

    public void setPropertyId(Long propertyId) {
        this.propertyId = propertyId;
    }

    public String getUnitNumber() {
        return unitNumber;
    }

    public void setUnitNumber(String unitNumber) {
        this.unitNumber = unitNumber;
    }

    public Integer getFloor() {
        return floor;
    }

    public void setFloor(Integer floor) {
        this.floor = floor;
    }

    public Integer getBedrooms() {
        return bedrooms;
    }

    public void setBedrooms(Integer bedrooms) {
        this.bedrooms = bedrooms;
    }

    public BigDecimal getMonthlyRent() {
        return monthlyRent;
    }

    public void setMonthlyRent(BigDecimal monthlyRent) {
        this.monthlyRent = monthlyRent;
    }

    public String getUnitStatus() {
        return unitStatus;
    }

    public void setUnitStatus(String unitStatus) {
        this.unitStatus = unitStatus;
    }
}
