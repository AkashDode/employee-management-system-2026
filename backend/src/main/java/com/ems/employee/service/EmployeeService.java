package com.ems.employee.service;

import com.ems.employee.dto.EmployeeResponse;
import com.ems.employee.entity.Department;
import com.ems.employee.entity.Designation;
import com.ems.employee.entity.Employee;
import com.ems.employee.exception.ResourceNotFoundException;
import com.ems.employee.repository.DepartmentRepository;
import com.ems.employee.repository.DesignationRepository;
import com.ems.employee.repository.EmployeeRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional
public class EmployeeService {

    private final EmployeeRepository employeeRepository;
    private final DepartmentRepository departmentRepository;
    private final DesignationRepository designationRepository;

    public EmployeeService(
            EmployeeRepository employeeRepository,
            DepartmentRepository departmentRepository,
            DesignationRepository designationRepository) {

        this.employeeRepository = employeeRepository;
        this.departmentRepository = departmentRepository;
        this.designationRepository = designationRepository;
    }

    @Transactional(readOnly = true)
    public List<EmployeeResponse> getAllEmployees() {
        return employeeRepository.findAll()
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public EmployeeResponse getEmployeeById(Long id) {
        return toResponse(findEmployeeById(id));
    }

    public EmployeeResponse createEmployee(Employee employee) {

        if (employeeRepository.existsByEmployeeCode(employee.getEmployeeCode())) {
            throw new RuntimeException(
                    "Employee code already exists: " + employee.getEmployeeCode());
        }

        if (employeeRepository.existsByEmail(employee.getEmail())) {
            throw new RuntimeException(
                    "Employee email already exists: " + employee.getEmail());
        }

        validateDepartment(employee.getDepartment());
        validateDesignation(employee.getDesignation());

        return toResponse(employeeRepository.save(employee));
    }

    public EmployeeResponse updateEmployee(Long id, Employee updatedEmployee) {

        Employee existingEmployee = findEmployeeById(id);

        employeeRepository.findByEmployeeCode(updatedEmployee.getEmployeeCode())
                .filter(employee -> !employee.getId().equals(id))
                .ifPresent(employee -> {
                    throw new RuntimeException(
                            "Employee code already exists: "
                                    + updatedEmployee.getEmployeeCode());
                });

        employeeRepository.findByEmail(updatedEmployee.getEmail())
                .filter(employee -> !employee.getId().equals(id))
                .ifPresent(employee -> {
                    throw new RuntimeException(
                            "Employee email already exists: "
                                    + updatedEmployee.getEmail());
                });

        validateDepartment(updatedEmployee.getDepartment());
        validateDesignation(updatedEmployee.getDesignation());

        existingEmployee.setEmployeeCode(updatedEmployee.getEmployeeCode());
        existingEmployee.setFirstName(updatedEmployee.getFirstName());
        existingEmployee.setLastName(updatedEmployee.getLastName());
        existingEmployee.setEmail(updatedEmployee.getEmail());
        existingEmployee.setPhone(updatedEmployee.getPhone());
        existingEmployee.setDateOfBirth(updatedEmployee.getDateOfBirth());
        existingEmployee.setHireDate(updatedEmployee.getHireDate());
        existingEmployee.setEmploymentStatus(updatedEmployee.getEmploymentStatus());
        existingEmployee.setSalary(updatedEmployee.getSalary());
        existingEmployee.setDepartment(updatedEmployee.getDepartment());
        existingEmployee.setDesignation(updatedEmployee.getDesignation());

        return toResponse(employeeRepository.save(existingEmployee));
    }

    @Transactional(readOnly = true)
    public List<EmployeeResponse> getEmployeesByDepartment(Long departmentId) {
        return employeeRepository.findByDepartmentId(departmentId)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<EmployeeResponse> getEmployeesByDesignation(Long designationId) {
        return employeeRepository.findByDesignationId(designationId)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<EmployeeResponse> getEmployeesByStatus(String status) {
        return employeeRepository.findByEmploymentStatus(status)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    public void deleteEmployee(Long id) {
        employeeRepository.delete(findEmployeeById(id));
    }

    private Employee findEmployeeById(Long id) {
        return employeeRepository.findById(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Employee not found with ID: " + id));
    }

    private EmployeeResponse toResponse(Employee employee) {

        Department department = employee.getDepartment();
        Designation designation = employee.getDesignation();

        return new EmployeeResponse(
                employee.getId(),
                employee.getEmployeeCode(),
                employee.getFirstName(),
                employee.getLastName(),
                employee.getFirstName() + " " + employee.getLastName(),
                employee.getEmail(),
                employee.getPhone(),
                employee.getDateOfBirth(),
                employee.getHireDate(),
                employee.getEmploymentStatus(),
                employee.getSalary(),
                department != null ? department.getId() : null,
                department != null ? department.getName() : null,
                designation != null ? designation.getId() : null,
                designation != null ? designation.getTitle() : null,
                employee.getCreatedAt(),
                employee.getUpdatedAt()
        );
    }

    private void validateDepartment(Department department) {
        if (department != null &&
                (department.getId() == null ||
                        !departmentRepository.existsById(department.getId()))) {
            throw new RuntimeException(
                    "Department not found with ID: " + department.getId());
        }
    }

    private void validateDesignation(Designation designation) {
        if (designation != null &&
                (designation.getId() == null ||
                        !designationRepository.existsById(designation.getId()))) {
            throw new RuntimeException(
                    "Designation not found with ID: " + designation.getId());
        }
    }
}
