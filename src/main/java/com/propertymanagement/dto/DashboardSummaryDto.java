package com.propertymanagement.dto;

public class DashboardSummaryDto {

    private long totalProperties;
    private long totalRentalUnits;
    private long occupiedUnits;
    private long vacantUnits;
    private long activeLeases;
    private long totalTenants;
    private long openMaintenanceRequests;

    public DashboardSummaryDto() {
    }

    public DashboardSummaryDto(long totalProperties,
                               long totalRentalUnits,
                               long occupiedUnits,
                               long vacantUnits,
                               long activeLeases,
                               long totalTenants,
                               long openMaintenanceRequests) {
        this.totalProperties = totalProperties;
        this.totalRentalUnits = totalRentalUnits;
        this.occupiedUnits = occupiedUnits;
        this.vacantUnits = vacantUnits;
        this.activeLeases = activeLeases;
        this.totalTenants = totalTenants;
        this.openMaintenanceRequests = openMaintenanceRequests;
    }

    public long getTotalProperties() {
        return totalProperties;
    }

    public void setTotalProperties(long totalProperties) {
        this.totalProperties = totalProperties;
    }

    public long getTotalRentalUnits() {
        return totalRentalUnits;
    }

    public void setTotalRentalUnits(long totalRentalUnits) {
        this.totalRentalUnits = totalRentalUnits;
    }

    public long getOccupiedUnits() {
        return occupiedUnits;
    }

    public void setOccupiedUnits(long occupiedUnits) {
        this.occupiedUnits = occupiedUnits;
    }

    public long getVacantUnits() {
        return vacantUnits;
    }

    public void setVacantUnits(long vacantUnits) {
        this.vacantUnits = vacantUnits;
    }

    public long getActiveLeases() {
        return activeLeases;
    }

    public void setActiveLeases(long activeLeases) {
        this.activeLeases = activeLeases;
    }

    public long getTotalTenants() {
        return totalTenants;
    }

    public void setTotalTenants(long totalTenants) {
        this.totalTenants = totalTenants;
    }

    public long getOpenMaintenanceRequests() {
        return openMaintenanceRequests;
    }

    public void setOpenMaintenanceRequests(long openMaintenanceRequests) {
        this.openMaintenanceRequests = openMaintenanceRequests;
    }
}
