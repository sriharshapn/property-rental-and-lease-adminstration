package com.propertymanagement.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDateTime;

public class MaintenanceRequestDto {

    @NotNull(message = "Unit ID is required.")
    private Long unitId;

    @NotNull(message = "Tenant ID is required.")
    private Long tenantId;

    private LocalDateTime requestDate;

    @NotBlank(message = "Issue category is required.")
    @Size(max = 60, message = "Issue category must not exceed 60 characters.")
    private String issueCategory;

    @NotBlank(message = "Description is required.")
    @Size(max = 1000, message = "Description must not exceed 1000 characters.")
    private String description;

    @NotBlank(message = "Priority is required.")
    @Size(max = 20, message = "Priority must not exceed 20 characters.")
    private String priority;

    @Size(max = 30, message = "Status must not exceed 30 characters.")
    private String status = "Open";

    @Size(max = 1000, message = "Resolution notes must not exceed 1000 characters.")
    private String resolutionNotes;

    public Long getUnitId() {
        return unitId;
    }

    public void setUnitId(Long unitId) {
        this.unitId = unitId;
    }

    public Long getTenantId() {
        return tenantId;
    }

    public void setTenantId(Long tenantId) {
        this.tenantId = tenantId;
    }

    public LocalDateTime getRequestDate() {
        return requestDate;
    }

    public void setRequestDate(LocalDateTime requestDate) {
        this.requestDate = requestDate;
    }

    public String getIssueCategory() {
        return issueCategory;
    }

    public void setIssueCategory(String issueCategory) {
        this.issueCategory = issueCategory;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public String getPriority() {
        return priority;
    }

    public void setPriority(String priority) {
        this.priority = priority;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public String getResolutionNotes() {
        return resolutionNotes;
    }

    public void setResolutionNotes(String resolutionNotes) {
        this.resolutionNotes = resolutionNotes;
    }
}
