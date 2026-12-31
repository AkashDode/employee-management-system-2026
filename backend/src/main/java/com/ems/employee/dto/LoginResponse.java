package com.ems.employee.dto;

public record LoginResponse(
        String accessToken,
        String tokenType,
        long expiresIn,
        Long userId,
        String username,
        Long employeeId,
        String role
) {
}
