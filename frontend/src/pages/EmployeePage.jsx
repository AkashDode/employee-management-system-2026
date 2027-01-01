import EmsSidebar from '../components/EmsSidebar'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowLeft,
  Building2,
  CalendarDays,
  Check,
  ChevronDown,
  Edit3,
  Eye,
  Filter,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Users,
  X,
} from 'lucide-react'

import { useAuth } from '../context/AuthContext'
import employeeService from '../services/employeeService'
import './Employee.css'

const EMPTY_FORM = {
  employeeCode: '',
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  dateOfBirth: '',
  hireDate: '',
  employmentStatus: 'ACTIVE',
  salary: '',
  departmentId: '',
  designationId: '',
}

function asArray(value) {
  if (Array.isArray(value)) return value
  if (Array.isArray(value?.data)) return value.data
  if (Array.isArray(value?.content)) return value.content
  return []
}

function getErrorMessage(error) {
  return (
    error?.response?.data?.message ||
    error?.response?.data?.error ||
    (error?.response?.status === 403
      ? 'You do not have permission to perform this action.'
      : error?.message) ||
    'Something went wrong. Please try again.'
  )
}

function formatDate(value) {
  if (!value) return '—'
  const date = new Date(`${value}`.slice(0, 10))
  if (Number.isNaN(date.getTime())) return '—'

  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date)
}

function initials(employee) {
  return `${employee.firstName?.[0] || ''}${employee.lastName?.[0] || ''}`
    .toUpperCase() || 'U'
}

function EmployeePage() {
  const { user, logout } = useAuth()
  const role = (user?.role || '').toUpperCase()
  const canWrite = ['ADMIN', 'HR'].includes(role)
  const canDelete = role === 'ADMIN'

  const [employees, setEmployees] = useState([])
  const [departments, setDepartments] = useState([])
  const [designations, setDesignations] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [search, setSearch] = useState('')
  const [departmentFilter, setDepartmentFilter] = useState('ALL')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [modalOpen, setModalOpen] = useState(false)
  const [editingEmployee, setEditingEmployee] = useState(null)
  const [viewingEmployee, setViewingEmployee] = useState(false)
  const [form, setForm] = useState(EMPTY_FORM)

  const loadData = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const results = await Promise.allSettled([
        employeeService.getAll(),
        employeeService.getDepartments(),
        employeeService.getDesignations(),
      ])

      if (results[0].status === 'fulfilled') {
        setEmployees(asArray(results[0].value))
      } else {
        throw results[0].reason
      }

      setDepartments(
        results[1].status === 'fulfilled'
          ? asArray(results[1].value)
          : [],
      )
      setDesignations(
        results[2].status === 'fulfilled'
          ? asArray(results[2].value)
          : [],
      )
    } catch (loadError) {
      setError(getErrorMessage(loadError))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void Promise.resolve().then(() => loadData())
  }, [loadData])

  const filteredEmployees = useMemo(() => {
    const query = search.trim().toLowerCase()

    return employees.filter((employee) => {
      const matchesSearch =
        !query ||
        [
          employee.employeeCode,
          employee.firstName,
          employee.lastName,
          employee.fullName,
          employee.email,
          employee.phone,
          employee.departmentName,
          employee.designationTitle,
        ].some((value) => `${value || ''}`.toLowerCase().includes(query))

      const matchesDepartment =
        departmentFilter === 'ALL' ||
        `${employee.departmentId ?? ''}` === departmentFilter

      const matchesStatus =
        statusFilter === 'ALL' ||
        `${employee.employmentStatus || ''}`.toUpperCase() === statusFilter

      return matchesSearch && matchesDepartment && matchesStatus
    })
  }, [employees, search, departmentFilter, statusFilter])

  function closeModal() {
    setModalOpen(false)
    setEditingEmployee(null)
    setViewingEmployee(false)
    setForm(EMPTY_FORM)
  }

  function openCreate() {
    setEditingEmployee(null)
    setViewingEmployee(false)
    setForm(EMPTY_FORM)
    setError('')
    setModalOpen(true)
  }

  function openEdit(employee, readOnly = false) {
    setEditingEmployee(employee)
    setViewingEmployee(readOnly)
    setForm({
      employeeCode: employee.employeeCode || '',
      firstName: employee.firstName || '',
      lastName: employee.lastName || '',
      email: employee.email || '',
      phone: employee.phone || '',
      dateOfBirth: employee.dateOfBirth || '',
      hireDate: employee.hireDate || '',
      employmentStatus: employee.employmentStatus || 'ACTIVE',
      salary: employee.salary ?? '',
      departmentId:
        employee.departmentId != null ? `${employee.departmentId}` : '',
      designationId:
        employee.designationId != null ? `${employee.designationId}` : '',
    })
    setError('')
    setModalOpen(true)
  }

  function updateField(event) {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (!canWrite || viewingEmployee) return

    setSaving(true)
    setError('')
    setNotice('')

    const payload = {
      employeeCode: form.employeeCode.trim(),
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      email: form.email.trim(),
      phone: form.phone.trim() || null,
      dateOfBirth: form.dateOfBirth || null,
      hireDate: form.hireDate,
      employmentStatus: form.employmentStatus,
      salary: form.salary === '' ? null : Number(form.salary),
      department: form.departmentId
        ? { id: Number(form.departmentId) }
        : null,
      designation: form.designationId
        ? { id: Number(form.designationId) }
        : null,
    }

    try {
      if (editingEmployee) {
        await employeeService.update(editingEmployee.id, payload)
        setNotice('Employee updated successfully.')
      } else {
        await employeeService.create(payload)
        setNotice('Employee created successfully.')
      }

      closeModal()
      await loadData()
    } catch (saveError) {
      setError(getErrorMessage(saveError))
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(employee) {
    const name =
      employee.fullName ||
      `${employee.firstName || ''} ${employee.lastName || ''}`.trim()

    if (!canDelete) return
    if (!window.confirm(`Delete employee ${name || employee.employeeCode}? This action cannot be undone.`)) {
      return
    }

    setError('')
    setNotice('')

    try {
      await employeeService.remove(employee.id)
      setNotice('Employee deleted successfully.')
      await loadData()
    } catch (deleteError) {
      setError(getErrorMessage(deleteError))
    }
  }

  function handleLogout() {
    logout()
    window.location.replace('/login')
  }

  const activeCount = employees.filter(
    (employee) => employee.employmentStatus?.toUpperCase() === 'ACTIVE',
  ).length

  return (
    <div className="dashboard-page employee-page">
      <EmsSidebar onLogout={handleLogout} />

      <main className="dashboard-main employee-main">
        <header className="dashboard-header employee-header">
          <div>
            <div className="employee-breadcrumb">
              <Link to="/dashboard"><ArrowLeft size={14} /> Dashboard</Link>
              <span>/</span>
              <span>Employees</span>
            </div>
            <h1>Employees</h1>
            <p>Manage and review your organization's employee records.</p>
          </div>

          <div className="employee-header-user">
            <div className="user-avatar">
              {(user?.username || 'U').charAt(0).toUpperCase()}
            </div>
            <div>
              <strong>{user?.username || 'User'}</strong>
              <span>{role || 'USER'}</span>
            </div>
          </div>
        </header>

        <section className="employee-summary">
          <article>
            <div className="employee-summary-icon blue"><Users size={20} /></div>
            <div><span>Total employees</span><strong>{employees.length}</strong></div>
          </article>
          <article>
            <div className="employee-summary-icon green"><Check size={20} /></div>
            <div><span>Active employees</span><strong>{activeCount}</strong></div>
          </article>
          <article>
            <div className="employee-summary-icon purple"><Building2 size={20} /></div>
            <div><span>Departments</span><strong>{departments.length}</strong></div>
          </article>
        </section>

        {notice && (
          <div className="employee-alert employee-alert-success">
            <Check size={17} /> {notice}
            <button onClick={() => setNotice('')} aria-label="Dismiss notification"><X size={16} /></button>
          </div>
        )}

        {error && !modalOpen && (
          <div className="employee-alert employee-alert-error">
            <span>{error}</span>
            <button onClick={() => setError('')} aria-label="Dismiss error"><X size={16} /></button>
          </div>
        )}

        <section className="employee-list-panel">
          <div className="employee-list-heading">
            <div>
              <h2>Employee Directory</h2>
              <p>{filteredEmployees.length} employee record(s) found</p>
            </div>
            <div className="employee-heading-actions">
              <button className="employee-refresh-button" onClick={loadData} disabled={loading}>
                <RefreshCw size={15} className={loading ? 'refresh-spinning' : ''} />
                Refresh
              </button>
              {canWrite && (
                <button className="employee-primary-button" onClick={openCreate}>
                  <Plus size={17} /> Add Employee
                </button>
              )}
            </div>
          </div>

          <div className="employee-filters">
            <label className="employee-search">
              <Search size={17} />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search name, code, email or phone..."
              />
            </label>

            <label className="employee-select">
              <Filter size={15} />
              <select value={departmentFilter} onChange={(event) => setDepartmentFilter(event.target.value)}>
                <option value="ALL">All departments</option>
                {departments.map((department) => (
                  <option key={department.id} value={`${department.id}`}>{department.name}</option>
                ))}
              </select>
              <ChevronDown size={15} />
            </label>

            <label className="employee-select">
              <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
                <option value="ALL">All statuses</option>
                <option value="ACTIVE">Active</option>
                <option value="INACTIVE">Inactive</option>
                <option value="ON_LEAVE">On Leave</option>
                <option value="TERMINATED">Terminated</option>
              </select>
              <ChevronDown size={15} />
            </label>
          </div>

          <div className="employee-table-scroll">
            <table className="employee-directory-table">
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Department / Designation</th>
                  <th>Contact</th>
                  <th>Hire date</th>
                  <th>Status</th>
                  <th className="employee-actions-column">Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan="6" className="employee-table-message"><RefreshCw size={19} className="refresh-spinning" /> Loading employees...</td></tr>
                ) : filteredEmployees.length === 0 ? (
                  <tr><td colSpan="6" className="employee-table-message">No employees match your search.</td></tr>
                ) : (
                  filteredEmployees.map((employee) => (
                    <tr key={employee.id}>
                      <td>
                        <div className="employee-directory-person">
                          <div className="employee-directory-avatar">{initials(employee)}</div>
                          <div>
                            <strong>{employee.fullName || `${employee.firstName || ''} ${employee.lastName || ''}`.trim()}</strong>
                            <span>{employee.employeeCode || '—'}</span>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div className="employee-directory-secondary">
                          <strong>{employee.departmentName || '—'}</strong>
                          <span>{employee.designationTitle || '—'}</span>
                        </div>
                      </td>
                      <td>
                        <div className="employee-directory-secondary">
                          <strong>{employee.email || '—'}</strong>
                          <span>{employee.phone || 'No phone number'}</span>
                        </div>
                      </td>
                      <td><span className="employee-hire-date"><CalendarDays size={14} />{formatDate(employee.hireDate)}</span></td>
                      <td>
                        <span className={`employee-directory-status ${employee.employmentStatus?.toLowerCase() === 'active' ? 'active' : 'other'}`}>
                          {employee.employmentStatus || 'UNKNOWN'}
                        </span>
                      </td>
                      <td>
                        <div className="employee-row-actions">
                          <button title="View employee" onClick={() => openEdit(employee, true)}><Eye size={16} /></button>
                          {canWrite && <button title="Edit employee" onClick={() => openEdit(employee)}><Edit3 size={16} /></button>}
                          {canDelete && <button title="Delete employee" className="delete" onClick={() => handleDelete(employee)}><Trash2 size={16} /></button>}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        <footer className="dashboard-footer">Employee Management System <span>•</span> Employee Directory</footer>
      </main>

      {modalOpen && (
        <div className="employee-modal-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget) closeModal()
        }}>
          <section className="employee-modal" role="dialog" aria-modal="true" aria-labelledby="employee-modal-title">
            <div className="employee-modal-heading">
              <div>
                <span>EMPLOYEE RECORD</span>
                <h2 id="employee-modal-title">
                  {viewingEmployee ? 'Employee details' : editingEmployee ? 'Edit employee' : 'Add new employee'}
                </h2>
                <p>{viewingEmployee ? 'Review employee information.' : 'Enter the employee information below.'}</p>
              </div>
              <button className="employee-modal-close" onClick={closeModal} aria-label="Close"><X size={20} /></button>
            </div>

            {error && <div className="employee-alert employee-alert-error">{error}</div>}

            <form onSubmit={handleSubmit}>
              <div className="employee-form-grid">
                <label>
                  Employee code *
                  <input name="employeeCode" value={form.employeeCode} onChange={updateField} required maxLength="30" disabled={viewingEmployee} />
                </label>
                <label>
                  Email address *
                  <input name="email" type="email" value={form.email} onChange={updateField} required maxLength="150" disabled={viewingEmployee} />
                </label>
                <label>
                  First name *
                  <input name="firstName" value={form.firstName} onChange={updateField} required maxLength="100" disabled={viewingEmployee} />
                </label>
                <label>
                  Last name *
                  <input name="lastName" value={form.lastName} onChange={updateField} required maxLength="100" disabled={viewingEmployee} />
                </label>
                <label>
                  Phone number
                  <input name="phone" value={form.phone} onChange={updateField} maxLength="20" disabled={viewingEmployee} />
                </label>
                <label>
                  Date of birth
                  <input name="dateOfBirth" type="date" value={form.dateOfBirth} onChange={updateField} disabled={viewingEmployee} />
                </label>
                <label>
                  Hire date *
                  <input name="hireDate" type="date" value={form.hireDate} onChange={updateField} required disabled={viewingEmployee} />
                </label>
                <label>
                  Employment status *
                  <select name="employmentStatus" value={form.employmentStatus} onChange={updateField} disabled={viewingEmployee} required>
                    <option value="ACTIVE">Active</option>
                    <option value="INACTIVE">Inactive</option>
                    <option value="ON_LEAVE">On Leave</option>
                    <option value="TERMINATED">Terminated</option>
                  </select>
                </label>
                <label>
                  Department
                  <select name="departmentId" value={form.departmentId} onChange={updateField} disabled={viewingEmployee}>
                    <option value="">No department</option>
                    {departments.map((department) => <option key={department.id} value={`${department.id}`}>{department.name}</option>)}
                  </select>
                </label>
                <label>
                  Designation
                  <select name="designationId" value={form.designationId} onChange={updateField} disabled={viewingEmployee}>
                    <option value="">No designation</option>
                    {designations.map((designation) => <option key={designation.id} value={`${designation.id}`}>{designation.title}</option>)}
                  </select>
                </label>
                <label className="employee-form-full">
                  Salary
                  <input name="salary" type="number" min="0" step="0.01" value={form.salary} onChange={updateField} placeholder="Enter salary" disabled={viewingEmployee} />
                </label>
              </div>

              <div className="employee-modal-footer">
                <button type="button" className="employee-cancel-button" onClick={closeModal}>
                  {viewingEmployee ? 'Close' : 'Cancel'}
                </button>
                {!viewingEmployee && (
                  <button type="submit" className="employee-primary-button" disabled={saving}>
                    {saving ? <RefreshCw size={16} className="refresh-spinning" /> : <Check size={16} />}
                    {saving ? 'Saving...' : editingEmployee ? 'Save changes' : 'Create employee'}
                  </button>
                )}
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  )
}

export default EmployeePage
