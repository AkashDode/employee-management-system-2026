import EmsSidebar from '../components/EmsSidebar'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowLeft,
  BriefcaseBusiness,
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
import designationService from '../services/designationService'
import './Employee.css'
import './Designation.css'

const EMPTY_FORM = {
  title: '',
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
        ? 'This designation cannot be changed because it is assigned to existing employees.'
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

function DesignationPage() {
  const { user, logout } = useAuth()
  const role = (user?.role || '').toUpperCase()
  const canWrite = ['ADMIN', 'HR'].includes(role)

  const [designations, setDesignations] = useState([])
  const [employees, setEmployees] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [search, setSearch] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editingDesignation, setEditingDesignation] = useState(null)
  const [viewingDesignation, setViewingDesignation] = useState(false)
  const [form, setForm] = useState(EMPTY_FORM)

  const loadData = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const results = await Promise.allSettled([
        designationService.getAll(),
        designationService.getEmployees(),
      ])

      if (results[0].status !== 'fulfilled') {
        throw results[0].reason
      }

      setDesignations(asArray(results[0].value))
      setEmployees(
        results[1].status === 'fulfilled'
          ? asArray(results[1].value)
          : [],
      )

      if (results[1].status === 'rejected') {
        setError(
          'Designations loaded, but employee counts could not be retrieved.',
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

  const designationRows = useMemo(() => {
    const query = search.trim().toLowerCase()

    return designations
      .map((designation) => {
        const assignedEmployees = employees.filter(
          (employee) =>
            `${employee.designationId ?? employee.designation?.id ?? ''}` ===
            `${designation.id}`,
        )

        return {
          ...designation,
          employeeCount: assignedEmployees.length,
        }
      })
      .filter((designation) => {
        if (!query) return true

        return [
          designation.title,
          designation.description,
          designation.id,
        ].some((value) =>
          `${value ?? ''}`.toLowerCase().includes(query),
        )
      })
      .sort((a, b) => `${a.title}`.localeCompare(`${b.title}`))
  }, [designations, employees, search])

  const assignedEmployeeCount = employees.filter(
    (employee) =>
      employee.designationId != null || employee.designation?.id != null,
  ).length

  const unassignedEmployeeCount = Math.max(
    employees.length - assignedEmployeeCount,
    0,
  )

  function closeModal() {
    setModalOpen(false)
    setEditingDesignation(null)
    setViewingDesignation(false)
    setForm(EMPTY_FORM)
  }

  function openCreate() {
    setEditingDesignation(null)
    setViewingDesignation(false)
    setForm(EMPTY_FORM)
    setError('')
    setModalOpen(true)
  }

  function openDesignation(designation, readOnly = false) {
    setEditingDesignation(designation)
    setViewingDesignation(readOnly)
    setForm({
      title: designation.title || '',
      description: designation.description || '',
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

    if (!canWrite || viewingDesignation) return

    const payload = {
      title: form.title.trim(),
      description: form.description.trim() || null,
    }

    if (!payload.title) {
      setError('Designation title is required.')
      return
    }

    setSaving(true)
    setError('')
    setNotice('')

    try {
      if (editingDesignation) {
        await designationService.update(editingDesignation.id, payload)
        setNotice('Designation updated successfully.')
      } else {
        await designationService.create(payload)
        setNotice('Designation created successfully.')
      }

      closeModal()
      await loadData()
    } catch (saveError) {
      setError(getErrorMessage(saveError))
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(designation) {
    if (!canWrite) return

    const assignedCount = employees.filter(
      (employee) =>
        `${employee.designationId ?? employee.designation?.id ?? ''}` ===
        `${designation.id}`,
    ).length

    const message = assignedCount > 0
      ? `This designation has ${assignedCount} assigned employee(s). The database may prevent deletion. Continue?`
      : `Delete the "${designation.title}" designation? This action cannot be undone.`

    if (!window.confirm(message)) return

    setError('')
    setNotice('')

    try {
      await designationService.remove(designation.id)
      setNotice('Designation deleted successfully.')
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
    <div className="dashboard-page employee-page designation-page">
      <EmsSidebar onLogout={handleLogout} />

      <main className="dashboard-main employee-main">
        <header className="dashboard-header employee-header">
          <div>
            <div className="employee-breadcrumb">
              <Link to="/dashboard"><ArrowLeft size={14} /> Dashboard</Link>
              <span>/</span>
              <span>Designations</span>
            </div>
            <h1>Designations</h1>
            <p>Manage job titles and employee designation assignments.</p>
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

        <section className="employee-summary designation-summary">
          <article>
            <div className="employee-summary-icon blue">
              <BriefcaseBusiness size={20} />
            </div>
            <div>
              <span>Total designations</span>
              <strong>{designations.length}</strong>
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
              <span>Employees without designation</span>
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
              <h2>Designation Directory</h2>
              <p>{designationRows.length} designation(s) found</p>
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
                  <Plus size={17} /> Add Designation
                </button>
              )}
            </div>
          </div>

          <div className="employee-filters designation-filters">
            <label className="employee-search">
              <Search size={17} />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search designation title or description..."
              />
            </label>
          </div>

          <div className="employee-table-scroll">
            <table className="employee-directory-table designation-table">
              <thead>
                <tr>
                  <th>Designation</th>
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
                      Loading designations...
                    </td>
                  </tr>
                ) : designationRows.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="employee-table-message">
                      No designations match your search.
                    </td>
                  </tr>
                ) : (
                  designationRows.map((designation) => (
                    <tr key={designation.id}>
                      <td>
                        <div className="employee-directory-person">
                          <div className="employee-directory-avatar designation-avatar">
                            <BriefcaseBusiness size={17} />
                          </div>
                          <div>
                            <strong>{designation.title}</strong>
                            <span>Designation #{designation.id}</span>
                          </div>
                        </div>
                      </td>

                      <td>
                        <div className="employee-directory-secondary designation-description">
                          <span>{designation.description || 'No description provided'}</span>
                        </div>
                      </td>

                      <td>
                        <span className="designation-employee-count">
                          <Users size={15} />
                          {designation.employeeCount}
                        </span>
                      </td>

                      <td>
                        <span className="employee-hire-date">
                          {formatDate(designation.createdAt)}
                        </span>
                      </td>

                      <td>
                        <div className="employee-row-actions">
                          <button
                            title="View designation"
                            onClick={() => openDesignation(designation, true)}
                          >
                            <Eye size={16} />
                          </button>

                          {canWrite && (
                            <button
                              title="Edit designation"
                              onClick={() => openDesignation(designation)}
                            >
                              <Edit3 size={16} />
                            </button>
                          )}

                          {canWrite && (
                            <button
                              title="Delete designation"
                              className="delete"
                              onClick={() => handleDelete(designation)}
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
          Employee Management System <span>•</span> Designation Management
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
            className="employee-modal designation-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="designation-modal-title"
          >
            <div className="employee-modal-heading">
              <div>
                <span>DESIGNATION RECORD</span>
                <h2 id="designation-modal-title">
                  {viewingDesignation
                    ? 'Designation details'
                    : editingDesignation
                      ? 'Edit designation'
                      : 'Add new designation'}
                </h2>
                <p>
                  {viewingDesignation
                    ? 'Review designation information.'
                    : 'Enter the designation information below.'}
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
              <div className="employee-form-grid designation-form-grid">
                <label className="employee-form-full">
                  Designation title *
                  <input
                    name="title"
                    value={form.title}
                    onChange={updateField}
                    required
                    maxLength="100"
                    placeholder="e.g. Software Engineer"
                    disabled={viewingDesignation}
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
                    placeholder="Enter designation description..."
                    disabled={viewingDesignation}
                  />
                  <span className="designation-character-count">
                    {form.description.length}/500 characters
                  </span>
                </label>

                {viewingDesignation && editingDesignation && (
                  <div className="employee-form-full designation-metadata">
                    <span>Designation ID: {editingDesignation.id}</span>
                    <span>Created: {formatDate(editingDesignation.createdAt)}</span>
                    <span>Last updated: {formatDate(editingDesignation.updatedAt)}</span>
                    <span>
                      Employees assigned: {
                        employees.filter(
                          (employee) =>
                            `${employee.designationId ?? employee.designation?.id ?? ''}` ===
                            `${editingDesignation.id}`,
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
                  {viewingDesignation ? 'Close' : 'Cancel'}
                </button>

                {!viewingDesignation && (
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
                      : editingDesignation
                        ? 'Save changes'
                        : 'Create designation'}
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

export default DesignationPage
