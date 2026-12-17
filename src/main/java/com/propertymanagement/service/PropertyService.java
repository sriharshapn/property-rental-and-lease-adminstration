package com.propertymanagement.service;

import com.propertymanagement.dto.PropertyRequestDto;
import com.propertymanagement.dto.PropertyResponseDto;
import com.propertymanagement.entity.Property;
import com.propertymanagement.exception.ConflictException;
import com.propertymanagement.exception.DuplicateResourceException;
import com.propertymanagement.exception.ResourceNotFoundException;
import com.propertymanagement.repository.PropertyRepository;
import com.propertymanagement.repository.RentalUnitRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class PropertyService {

    private final PropertyRepository propertyRepository;
    private final RentalUnitRepository rentalUnitRepository;

    public PropertyService(PropertyRepository propertyRepository,
                           RentalUnitRepository rentalUnitRepository) {
        this.propertyRepository = propertyRepository;
        this.rentalUnitRepository = rentalUnitRepository;
    }

    @Transactional(readOnly = true)
    public List<PropertyResponseDto> getAllProperties() {
        return propertyRepository.findAll()
                .stream()
                .map(this::toResponseDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public PropertyResponseDto getPropertyById(Long id) {
        Property property = findPropertyOrThrow(id);
        return toResponseDto(property);
    }

    @Transactional
    public PropertyResponseDto createProperty(PropertyRequestDto dto) {
        String normalizedCode = dto.getPropertyCode().trim();
        if (propertyRepository.existsByPropertyCodeIgnoreCase(normalizedCode)) {
            throw new DuplicateResourceException("Property with code '" + normalizedCode + "' already exists.");
        }

        Property property = new Property();
        mapRequestToEntity(dto, property);
        Property saved = propertyRepository.save(property);
        return toResponseDto(saved);
    }

    @Transactional
    public PropertyResponseDto updateProperty(Long id, PropertyRequestDto dto) {
        Property property = findPropertyOrThrow(id);
        String normalizedCode = dto.getPropertyCode().trim();

        if (propertyRepository.existsByPropertyCodeIgnoreCaseAndPropertyIdNot(normalizedCode, id)) {
            throw new DuplicateResourceException("Property with code '" + normalizedCode + "' already exists.");
        }

        mapRequestToEntity(dto, property);
        Property updated = propertyRepository.save(property);
        return toResponseDto(updated);
    }

    @Transactional
    public void deleteProperty(Long id) {
        Property property = findPropertyOrThrow(id);
        if (rentalUnitRepository.existsByPropertyPropertyId(id)) {
            throw new ConflictException("Cannot delete property '" + property.getPropertyName()
                    + "' because it has associated rental units.");
        }
        propertyRepository.delete(property);
    }

    public Property findPropertyOrThrow(Long id) {
        return propertyRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Property not found with ID: " + id));
    }

    private void mapRequestToEntity(PropertyRequestDto dto, Property property) {
        property.setPropertyCode(dto.getPropertyCode().trim());
        property.setPropertyName(dto.getPropertyName().trim());
        property.setPropertyType(dto.getPropertyType().trim());
        property.setAddress(dto.getAddress().trim());
        property.setCity(dto.getCity().trim());
        property.setManagerName(dto.getManagerName().trim());
        property.setActive(dto.getActive() != null ? dto.getActive() : Boolean.TRUE);
    }

    private PropertyResponseDto toResponseDto(Property property) {
        PropertyResponseDto dto = new PropertyResponseDto();
        dto.setPropertyId(property.getPropertyId());
        dto.setPropertyCode(property.getPropertyCode());
        dto.setPropertyName(property.getPropertyName());
        dto.setPropertyType(property.getPropertyType());
        dto.setAddress(property.getAddress());
        dto.setCity(property.getCity());
        dto.setManagerName(property.getManagerName());
        dto.setActive(property.getActive());
        return dto;
    }
}
