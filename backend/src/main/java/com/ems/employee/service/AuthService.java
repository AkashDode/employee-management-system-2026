package com.ems.employee.service;

import com.ems.employee.dto.LoginRequest;
import com.ems.employee.dto.LoginResponse;
import com.ems.employee.entity.User;
import com.ems.employee.repository.UserRepository;
import com.ems.employee.security.JwtService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final long tokenExpiration;

    public AuthService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            @Value("${app.jwt.expiration}") long tokenExpiration) {

        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.tokenExpiration = tokenExpiration;
    }

    @Transactional(readOnly = true)
    public LoginResponse login(LoginRequest request) {

        User user = userRepository.findByUsername(request.username())
                .orElseThrow(() ->
                        new BadCredentialsException("Invalid username or password."));

        if (!Boolean.TRUE.equals(user.getEnabled())
                || !passwordEncoder.matches(
                        request.password(), user.getPassword())) {

            throw new BadCredentialsException(
                    "Invalid username or password.");
        }

        String token = jwtService.generateToken(user.getUsername());

        return new LoginResponse(
                token,
                "Bearer",
                tokenExpiration,
                user.getId(),
                user.getUsername(),
                user.getEmployee().getId(),
                user.getRole().getName()
        );
    }
}
