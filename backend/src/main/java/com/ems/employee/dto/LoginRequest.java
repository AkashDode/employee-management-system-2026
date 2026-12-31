package com.ems.employee.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record LoginRequest(

        @NotBlank(message = "Username is required.")
        @Size(max = 80, message = "Username cannot exceed 80 characters.")
        String username,

        @NotBlank(message = "Password is required.")
        @Size(max = 128, message = "Password cannot exceed 128 characters.")
        String password

) {
}
