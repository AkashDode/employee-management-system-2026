package com.ems.employee.repository;

import com.ems.employee.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByUsername(String username);

    Optional<User> findByEmployeeEmail(String email);

    boolean existsByUsername(String username);

    boolean existsByEmployeeId(Long employeeId);
}
