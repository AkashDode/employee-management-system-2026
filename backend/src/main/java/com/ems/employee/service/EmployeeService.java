package com.ems.employee.service;

import com.ems.employee.entity.Department;
import com.ems.employee.entity.Designation;
import com.ems.employee.entity.Employee;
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
    public List<Employee> getAllEmployees() {
        return employeeRepository.findAll();
    }

    @Transactional(readOnly = true)
    public Employee getEmployeeById(Long id) {
        return employeeRepository.findById(id)
                .orElseThrow(() ->
                        new RuntimeException("Employee not found with ID: " + id));
    }

    public Employee createEmployee(Employee employee) {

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

        return employeeRepository.save(employee);
    }

    public Employee updateEmployee(Long id, Employee updatedEmployee) {

        Employee existingEmployee = getEmployeeById(id);

        employeeRepository.findByEmployeeCode(updatedEmployee.getEmployeeCode())
                .filter(employee -> !employee.getId().equals(id))
                .ifPresent(employee -> {
                    throw new RuntimeException(
                            "Employee code already exists: " + updatedEmployee.getEmployeeCode());
                });

        employeeRepository.findByEmail(updatedEmployee.getEmail())
                .filter(employee -> !employee.getId().equals(id))
                .ifPresent(employee -> {
                    throw new RuntimeException(
                            "Employee email already exists: " + updatedEmployee.getEmail());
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

        return employeeRepository.save(existingEmployee);
    }

    @Transactional(readOnly = true)
    public List<Employee> getEmployeesByDepartment(Long departmentId) {
        return employeeRepository.findByDepartmentId(departmentId);
    }

    @Transactional(readOnly = true)
    public List<Employee> getEmployeesByDesignation(Long designationId) {
        return employeeRepository.findByDesignationId(designationId);
    }

    @Transactional(readOnly = true)
    public List<Employee> getEmployeesByStatus(String status) {
        return employeeRepository.findByEmploymentStatus(status);
    }

    public void deleteEmployee(Long id) {
        Employee employee = getEmployeeById(id);
        employeeRepository.delete(employee);
    }

    private void validateDepartment(Department department) {
        if (department != null &&
                !departmentRepository.existsById(department.getId())) {
            throw new RuntimeException(
                    "Department not found with ID: " + department.getId());
        }
    }

    private void validateDesignation(Designation designation) {
        if (designation != null &&
                !designationRepository.existsById(designation.getId())) {
            throw new RuntimeException(
                    "Designation not found with ID: " + designation.getId());
        }
    }
}
