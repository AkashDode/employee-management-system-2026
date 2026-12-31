package com.ems.employee.service;

import com.ems.employee.entity.Employee;
import com.ems.employee.entity.Role;
import com.ems.employee.entity.User;
import com.ems.employee.repository.EmployeeRepository;
import com.ems.employee.repository.RoleRepository;
import com.ems.employee.repository.UserRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional
public class UserService {

    private final UserRepository userRepository;
    private final EmployeeRepository employeeRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;

    public UserService(
            UserRepository userRepository,
            EmployeeRepository employeeRepository,
            RoleRepository roleRepository,
            PasswordEncoder passwordEncoder) {

        this.userRepository = userRepository;
        this.employeeRepository = employeeRepository;
        this.roleRepository = roleRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional(readOnly = true)
    public List<User> getAllUsers() {
        return userRepository.findAll();
    }

    @Transactional(readOnly = true)
    public User getUserById(Long id) {
        return userRepository.findById(id)
                .orElseThrow(() ->
                        new RuntimeException("User not found with ID: " + id));
    }

    @Transactional(readOnly = true)
    public User getUserByUsername(String username) {
        return userRepository.findByUsername(username)
                .orElseThrow(() ->
                        new RuntimeException("User not found: " + username));
    }

    public User createUser(User user) {

        if (userRepository.existsByUsername(user.getUsername())) {
            throw new RuntimeException(
                    "Username already exists: " + user.getUsername());
        }

        Employee suppliedEmployee = user.getEmployee();

        if (suppliedEmployee == null || suppliedEmployee.getId() == null) {
            throw new RuntimeException("A valid employee is required.");
        }

        Employee employee = employeeRepository.findById(suppliedEmployee.getId())
                .orElseThrow(() ->
                        new RuntimeException(
                                "Employee not found with ID: " + suppliedEmployee.getId()));

        if (userRepository.existsByEmployeeId(employee.getId())) {
            throw new RuntimeException(
                    "This employee already has a user account.");
        }

        Role suppliedRole = user.getRole();

        if (suppliedRole == null || suppliedRole.getId() == null) {
            throw new RuntimeException("A valid role is required.");
        }

        Role role = roleRepository.findById(suppliedRole.getId())
                .orElseThrow(() ->
                        new RuntimeException(
                                "Role not found with ID: " + suppliedRole.getId()));

        if (user.getPassword() == null || user.getPassword().isBlank()) {
            throw new RuntimeException("Password is required.");
        }

        user.setEmployee(employee);
        user.setRole(role);
        user.setPassword(passwordEncoder.encode(user.getPassword()));

        return userRepository.save(user);
    }

    public User updateUser(Long id, User updatedUser) {

        User existingUser = getUserById(id);

        userRepository.findByUsername(updatedUser.getUsername())
                .filter(user -> !user.getId().equals(id))
                .ifPresent(user -> {
                    throw new RuntimeException(
                            "Username already exists: " + updatedUser.getUsername());
                });

        Role suppliedRole = updatedUser.getRole();

        if (suppliedRole == null || suppliedRole.getId() == null) {
            throw new RuntimeException("A valid role is required.");
        }

        Role role = roleRepository.findById(suppliedRole.getId())
                .orElseThrow(() ->
                        new RuntimeException(
                                "Role not found with ID: " + suppliedRole.getId()));

        existingUser.setUsername(updatedUser.getUsername());
        existingUser.setRole(role);
        existingUser.setEnabled(updatedUser.getEnabled());

        return userRepository.save(existingUser);
    }

    public void deleteUser(Long id) {
        User user = getUserById(id);
        userRepository.delete(user);
    }
}
