package com.ems.employee.dto;

import java.time.LocalDateTime;

public record UserResponse(
        Long id,
        Long employeeId,
        String username,
        Long roleId,
        String roleName,
        Boolean enabled,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {
}
