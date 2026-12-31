package com.ems.employee.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

public record EmployeeResponse(
        Long id,
        String employeeCode,
        String firstName,
        String lastName,
        String fullName,
        String email,
        String phone,
        LocalDate dateOfBirth,
        LocalDate hireDate,
        String employmentStatus,
        BigDecimal salary,
        Long departmentId,
        String departmentName,
        Long designationId,
        String designationTitle,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {
}
