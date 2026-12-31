package com.ems.employee.service;

import com.ems.employee.entity.Designation;
import com.ems.employee.repository.DesignationRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional
public class DesignationService {

    private final DesignationRepository designationRepository;

    public DesignationService(DesignationRepository designationRepository) {
        this.designationRepository = designationRepository;
    }

    public List<Designation> getAllDesignations() {
        return designationRepository.findAll();
    }

    @Transactional(readOnly = true)
    public Designation getDesignationById(Long id) {
        return designationRepository.findById(id)
                .orElseThrow(() ->
                        new RuntimeException("Designation not found with ID: " + id));
    }

    public Designation createDesignation(Designation designation) {

        if (designationRepository.existsByTitle(designation.getTitle())) {
            throw new RuntimeException(
                    "Designation already exists: " + designation.getTitle());
        }

        return designationRepository.save(designation);
    }

    public Designation updateDesignation(Long id, Designation updatedDesignation) {

        Designation existingDesignation = getDesignationById(id);

        designationRepository.findByTitle(updatedDesignation.getTitle())
                .filter(designation -> !designation.getId().equals(id))
                .ifPresent(designation -> {
                    throw new RuntimeException(
                            "Designation already exists: " + updatedDesignation.getTitle());
                });

        existingDesignation.setTitle(updatedDesignation.getTitle());
        existingDesignation.setDescription(updatedDesignation.getDescription());

        return designationRepository.save(existingDesignation);
    }

    public void deleteDesignation(Long id) {
        Designation designation = getDesignationById(id);
        designationRepository.delete(designation);
    }
}
