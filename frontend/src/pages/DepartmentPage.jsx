import EmsSidebar from '../components/EmsSidebar'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowLeft,
  Building2,
  Check,
  Edit3,
  Eye,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Users,
  X,
} from 'lucide-react'

import { useAuth } from '../context/AuthContext'
import departmentService from '../services/departmentService'
import './Employee.css'
import './Department.css'

const EMPTY_FORM = {
  name: '',
  description: '',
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
    (error?.response?.status === 403
      ? 'You do not have permission to perform this action.'
      : error?.response?.status === 409
        ? 'This department cannot be changed because it conflicts with existing records.'
        : error?.message) ||
    'Something went wrong. Please try again.'
  )
}

function formatDate(value) {
  if (!value) return '—'

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'

  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date)
}

function DepartmentPage() {
  const { user, logout } = useAuth()
  const role = (user?.role || '').toUpperCase()
  const canWrite = ['ADMIN', 'HR'].includes(role)

  const [departments, setDepartments] = useState([])
  const [employees, setEmployees] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [search, setSearch] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editingDepartment, setEditingDepartment] = useState(null)
  const [viewingDepartment, setViewingDepartment] = useState(false)
  const [form, setForm] = useState(EMPTY_FORM)

  const loadData = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const results = await Promise.allSettled([
        departmentService.getAll(),
        departmentService.getEmployees(),
      ])

      if (results[0].status !== 'fulfilled') {
        throw results[0].reason
      }

      setDepartments(asArray(results[0].value))
      setEmployees(
        results[1].status === 'fulfilled'
          ? asArray(results[1].value)
          : [],
      )

      if (results[1].status === 'rejected') {
        setError(
          'Departments loaded, but employee counts could not be retrieved.',
        )
      }
    } catch (loadError) {
      setError(getErrorMessage(loadError))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void Promise.resolve().then(() => loadData())
  }, [loadData])

  const departmentRows = useMemo(() => {
    const query = search.trim().toLowerCase()

    return departments
      .map((department) => {
        const assignedEmployees = employees.filter(
          (employee) =>
            `${employee.departmentId ?? employee.department?.id ?? ''}` ===
            `${department.id}`,
        )

        return {
          ...department,
          employeeCount: assignedEmployees.length,
        }
      })
      .filter((department) => {
        if (!query) return true

        return [
          department.name,
          department.description,
          department.id,
        ].some((value) =>
          `${value ?? ''}`.toLowerCase().includes(query),
        )
      })
      .sort((a, b) => `${a.name}`.localeCompare(`${b.name}`))
  }, [departments, employees, search])

  const assignedEmployeeCount = employees.filter(
    (employee) => employee.departmentId != null || employee.department?.id != null,
  ).length

  const unassignedEmployeeCount = Math.max(
    employees.length - assignedEmployeeCount,
    0,
  )

  function closeModal() {
    setModalOpen(false)
    setEditingDepartment(null)
    setViewingDepartment(false)
    setForm(EMPTY_FORM)
  }

  function openCreate() {
    setEditingDepartment(null)
    setViewingDepartment(false)
    setForm(EMPTY_FORM)
    setError('')
    setModalOpen(true)
  }

  function openDepartment(department, readOnly = false) {
    setEditingDepartment(department)
    setViewingDepartment(readOnly)
    setForm({
      name: department.name || '',
      description: department.description || '',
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

    if (!canWrite || viewingDepartment) return

    const payload = {
      name: form.name.trim(),
      description: form.description.trim() || null,
    }

    if (!payload.name) {
      setError('Department name is required.')
      return
    }

    setSaving(true)
    setError('')
    setNotice('')

    try {
      if (editingDepartment) {
        await departmentService.update(editingDepartment.id, payload)
        setNotice('Department updated successfully.')
      } else {
        await departmentService.create(payload)
        setNotice('Department created successfully.')
      }

      closeModal()
      await loadData()
    } catch (saveError) {
      setError(getErrorMessage(saveError))
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(department) {
    if (!canWrite) return

    const assignedCount = employees.filter(
      (employee) =>
        `${employee.departmentId ?? employee.department?.id ?? ''}` ===
        `${department.id}`,
    ).length

    const message = assignedCount > 0
      ? `This department has ${assignedCount} assigned employee(s). Deleting it may be blocked by the database. Continue?`
      : `Delete the "${department.name}" department? This action cannot be undone.`

    if (!window.confirm(message)) return

    setError('')
    setNotice('')

    try {
      await departmentService.remove(department.id)
      setNotice('Department deleted successfully.')
      await loadData()
    } catch (deleteError) {
      setError(getErrorMessage(deleteError))
    }
  }

  function handleLogout() {
    logout()
    window.location.replace('/login')
  }

  return (
    <div className="dashboard-page employee-page department-page">
      <EmsSidebar onLogout={handleLogout} />

      <main className="dashboard-main employee-main">
        <header className="dashboard-header employee-header">
          <div>
            <div className="employee-breadcrumb">
              <Link to="/dashboard"><ArrowLeft size={14} /> Dashboard</Link>
              <span>/</span>
              <span>Departments</span>
            </div>
            <h1>Departments</h1>
            <p>Manage your organization's departments and employee allocation.</p>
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

        <section className="employee-summary department-summary">
          <article>
            <div className="employee-summary-icon blue"><Building2 size={20} /></div>
            <div>
              <span>Total departments</span>
              <strong>{departments.length}</strong>
            </div>
          </article>

          <article>
            <div className="employee-summary-icon green"><Users size={20} /></div>
            <div>
              <span>Assigned employees</span>
              <strong>{assignedEmployeeCount}</strong>
            </div>
          </article>

          <article>
            <div className="employee-summary-icon purple"><Users size={20} /></div>
            <div>
              <span>Employees without department</span>
              <strong>{unassignedEmployeeCount}</strong>
            </div>
          </article>
        </section>

        {notice && (
          <div className="employee-alert employee-alert-success">
            <Check size={17} /> {notice}
            <button onClick={() => setNotice('')} aria-label="Dismiss notification">
              <X size={16} />
            </button>
          </div>
        )}

        {error && !modalOpen && (
          <div className="employee-alert employee-alert-error">
            <span>{error}</span>
            <button onClick={() => setError('')} aria-label="Dismiss error">
              <X size={16} />
            </button>
          </div>
        )}

        <section className="employee-list-panel">
          <div className="employee-list-heading">
            <div>
              <h2>Department Directory</h2>
              <p>{departmentRows.length} department(s) found</p>
            </div>

            <div className="employee-heading-actions">
              <button
                className="employee-refresh-button"
                onClick={loadData}
                disabled={loading}
              >
                <RefreshCw
                  size={15}
                  className={loading ? 'refresh-spinning' : ''}
                />
                Refresh
              </button>

              {canWrite && (
                <button className="employee-primary-button" onClick={openCreate}>
                  <Plus size={17} /> Add Department
                </button>
              )}
            </div>
          </div>

          <div className="employee-filters department-filters">
            <label className="employee-search">
              <Search size={17} />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search department name or description..."
              />
            </label>
          </div>

          <div className="employee-table-scroll">
            <table className="employee-directory-table department-table">
              <thead>
                <tr>
                  <th>Department</th>
                  <th>Description</th>
                  <th>Employees</th>
                  <th>Created</th>
                  <th className="employee-actions-column">Actions</th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="5" className="employee-table-message">
                      <RefreshCw size={19} className="refresh-spinning" />
                      Loading departments...
                    </td>
                  </tr>
                ) : departmentRows.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="employee-table-message">
                      No departments match your search.
                    </td>
                  </tr>
                ) : (
                  departmentRows.map((department) => (
                    <tr key={department.id}>
                      <td>
                        <div className="employee-directory-person">
                          <div className="employee-directory-avatar department-avatar">
                            <Building2 size={17} />
                          </div>
                          <div>
                            <strong>{department.name}</strong>
                            <span>Department #{department.id}</span>
                          </div>
                        </div>
                      </td>

                      <td>
                        <div className="employee-directory-secondary department-description">
                          <span>{department.description || 'No description provided'}</span>
                        </div>
                      </td>

                      <td>
                        <span className="department-employee-count">
                          <Users size={15} />
                          {department.employeeCount}
                        </span>
                      </td>

                      <td>
                        <span className="employee-hire-date">
                          {formatDate(department.createdAt)}
                        </span>
                      </td>

                      <td>
                        <div className="employee-row-actions">
                          <button
                            title="View department"
                            onClick={() => openDepartment(department, true)}
                          >
                            <Eye size={16} />
                          </button>

                          {canWrite && (
                            <button
                              title="Edit department"
                              onClick={() => openDepartment(department)}
                            >
                              <Edit3 size={16} />
                            </button>
                          )}

                          {canWrite && (
                            <button
                              title="Delete department"
                              className="delete"
                              onClick={() => handleDelete(department)}
                            >
                              <Trash2 size={16} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        <footer className="dashboard-footer">
          Employee Management System <span>•</span> Department Management
        </footer>
      </main>

      {modalOpen && (
        <div
          className="employee-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeModal()
          }}
        >
          <section
            className="employee-modal department-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="department-modal-title"
          >
            <div className="employee-modal-heading">
              <div>
                <span>DEPARTMENT RECORD</span>
                <h2 id="department-modal-title">
                  {viewingDepartment
                    ? 'Department details'
                    : editingDepartment
                      ? 'Edit department'
                      : 'Add new department'}
                </h2>
                <p>
                  {viewingDepartment
                    ? 'Review department information.'
                    : 'Enter the department information below.'}
                </p>
              </div>

              <button
                className="employee-modal-close"
                onClick={closeModal}
                aria-label="Close"
              >
                <X size={20} />
              </button>
            </div>

            {error && (
              <div className="employee-alert employee-alert-error">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit}>
              <div className="employee-form-grid department-form-grid">
                <label className="employee-form-full">
                  Department name *
                  <input
                    name="name"
                    value={form.name}
                    onChange={updateField}
                    required
                    maxLength="100"
                    placeholder="e.g. Human Resources"
                    disabled={viewingDepartment}
                  />
                </label>

                <label className="employee-form-full">
                  Description
                  <textarea
                    name="description"
                    value={form.description}
                    onChange={updateField}
                    maxLength="500"
                    rows="5"
                    placeholder="Enter department description..."
                    disabled={viewingDepartment}
                  />
                  <span className="department-character-count">
                    {form.description.length}/500 characters
                  </span>
                </label>

                {viewingDepartment && editingDepartment && (
                  <div className="employee-form-full department-metadata">
                    <span>Department ID: {editingDepartment.id}</span>
                    <span>Created: {formatDate(editingDepartment.createdAt)}</span>
                    <span>Last updated: {formatDate(editingDepartment.updatedAt)}</span>
                    <span>
                      Employees assigned: {
                        employees.filter(
                          (employee) =>
                            `${employee.departmentId ?? employee.department?.id ?? ''}` ===
                            `${editingDepartment.id}`,
                        ).length
                      }
                    </span>
                  </div>
                )}
              </div>

              <div className="employee-modal-footer">
                <button
                  type="button"
                  className="employee-cancel-button"
                  onClick={closeModal}
                >
                  {viewingDepartment ? 'Close' : 'Cancel'}
                </button>

                {!viewingDepartment && (
                  <button
                    type="submit"
                    className="employee-primary-button"
                    disabled={saving}
                  >
                    {saving
                      ? <RefreshCw size={16} className="refresh-spinning" />
                      : <Check size={16} />}
                    {saving
                      ? 'Saving...'
                      : editingDepartment
                        ? 'Save changes'
                        : 'Create department'}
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

export default DepartmentPage
