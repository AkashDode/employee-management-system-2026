import EmsSidebar from '../components/EmsSidebar'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  CheckCircle2,
  CircleUserRound,
  Edit3,
  LockKeyhole,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Users,
  X,
} from 'lucide-react'

import { useAuth } from '../context/AuthContext'
import userService from '../services/userService'
import employeeService from '../services/employeeService'
import roleService from '../services/roleService'
import './User.css'

const EMPTY_FORM = {
  username: '',
  password: '',
  employeeId: '',
  roleId: '',
  enabled: true,
}

function asArray(value) {
  if (Array.isArray(value)) return value
  if (Array.isArray(value?.data)) return value.data
  if (Array.isArray(value?.content)) return value.content
  return []
}

function getErrorMessage(error) {
  if (error?.response?.status === 403) {
    return 'Access denied. Only ADMIN users can manage user accounts.'
  }

  if (error?.response?.status === 401) {
    return 'Your session has expired. Please sign in again.'
  }

  return (
    error?.response?.data?.message ||
    error?.response?.data?.error ||
    error?.message ||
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

function employeeName(employee) {
  return (
    employee.fullName ||
    `${employee.firstName || ''} ${employee.lastName || ''}`.trim() ||
    employee.employeeCode ||
    `Employee #${employee.id}`
  )
}

function UserPage() {
  const { user, logout } = useAuth()
  const isAdmin = (user?.role || '').toUpperCase() === 'ADMIN'

  const [users, setUsers] = useState([])
  const [employees, setEmployees] = useState([])
  const [roles, setRoles] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [modalOpen, setModalOpen] = useState(false)
  const [editingUser, setEditingUser] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)

  const loadData = useCallback(async () => {
    if (!isAdmin) {
      setLoading(false)
      return
    }

    setLoading(true)
    setError('')

    try {
      const results = await Promise.all([
        userService.getAll(),
        employeeService.getAll(),
        roleService.getAll(),
      ])

      setUsers(asArray(results[0]))
      setEmployees(asArray(results[1]))
      setRoles(asArray(results[2]))
    } catch (loadError) {
      setError(getErrorMessage(loadError))
    } finally {
      setLoading(false)
    }
  }, [isAdmin])

  useEffect(() => {
    void Promise.resolve().then(() => loadData())
  }, [loadData])

  const availableEmployees = useMemo(() => {
    const assignedIds = new Set(users.map((account) => account.employeeId))

    return employees.filter(
      (employee) => !assignedIds.has(employee.id),
    )
  }, [employees, users])

  const filteredUsers = useMemo(() => {
    const query = search.trim().toLowerCase()

    return users.filter((account) => {
      const matchesSearch =
        !query ||
        [
          account.username,
          account.roleName,
          account.employeeId,
          account.id,
        ].some((value) => `${value ?? ''}`.toLowerCase().includes(query))

      const matchesStatus =
        statusFilter === 'ALL' ||
        (statusFilter === 'ACTIVE'
          ? account.enabled === true
          : account.enabled === false)

      return matchesSearch && matchesStatus
    })
  }, [users, search, statusFilter])

  const activeCount = users.filter((account) => account.enabled).length
  const disabledCount = users.length - activeCount

  function closeModal() {
    setModalOpen(false)
    setEditingUser(null)
    setForm(EMPTY_FORM)
  }

  function openCreate() {
    setEditingUser(null)
    setForm({
      ...EMPTY_FORM,
      employeeId: availableEmployees[0]
        ? String(availableEmployees[0].id)
        : '',
      roleId: roles[0] ? String(roles[0].id) : '',
    })
    setError('')
    setNotice('')
    setModalOpen(true)
  }

  function openEdit(account) {
    setEditingUser(account)
    setForm({
      username: account.username || '',
      password: '',
      employeeId: String(account.employeeId),
      roleId: String(account.roleId),
      enabled: account.enabled === true,
    })
    setError('')
    setNotice('')
    setModalOpen(true)
  }

  function updateField(event) {
    const { name, value, type, checked } = event.target

    setForm((current) => ({
      ...current,
      [name]: type === 'checkbox' ? checked : value,
    }))
  }

  async function handleSubmit(event) {
    event.preventDefault()

    if (!isAdmin || saving) return

    if (!form.username.trim() || !form.roleId) {
      setError('Username and role are required.')
      return
    }

    if (!editingUser && (!form.employeeId || !form.password.trim())) {
      setError('Employee and password are required.')
      return
    }

    setSaving(true)
    setError('')
    setNotice('')

    const payload = {
      username: form.username.trim(),
      role: { id: Number(form.roleId) },
      enabled: form.enabled,
    }

    if (!editingUser) {
      payload.password = form.password
      payload.employee = { id: Number(form.employeeId) }
    }

    try {
      if (editingUser) {
        await userService.update(editingUser.id, payload)
        setNotice('User account updated successfully.')
      } else {
        await userService.create(payload)
        setNotice('User account created successfully.')
      }

      closeModal()
      await loadData()
    } catch (saveError) {
      setError(getErrorMessage(saveError))
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(account) {
    if (!isAdmin) return

    const confirmed = window.confirm(
      `Delete the user account "${account.username}"? This action cannot be undone.`,
    )

    if (!confirmed) return

    setError('')
    setNotice('')

    try {
      await userService.remove(account.id)
      setNotice(`User account "${account.username}" deleted successfully.`)
      await loadData()
    } catch (deleteError) {
      setError(getErrorMessage(deleteError))
    }
  }

  async function handleLogout() {
    await logout()
  }

  if (!isAdmin) {
    return (
      <div className="user-access-denied">
        <LockKeyhole size={42} />
        <h2>Access Restricted</h2>
        <p>Only administrators can manage user accounts.</p>
        <Link to="/dashboard">Return to Dashboard</Link>
      </div>
    )
  }

  return (
    <div className="user-page">
      <EmsSidebar onLogout={handleLogout} />

      <main className="user-main">
        <header className="user-header">
          <div>
            <span className="user-breadcrumb">Workspace / User Accounts</span>
            <h1>User Account Management</h1>
            <p>Manage employee login accounts and application access.</p>
          </div>

          <button className="user-refresh-button" onClick={loadData} disabled={loading}>
            <RefreshCw size={17} className={loading ? 'user-spinning' : ''} />
            Refresh
          </button>
        </header>

        {error && (
          <div className="user-alert user-alert-error">
            <span>{error}</span>
            <button onClick={() => setError('')} aria-label="Dismiss error">
              <X size={17} />
            </button>
          </div>
        )}

        {notice && (
          <div className="user-alert user-alert-success">
            <CheckCircle2 size={18} />
            <span>{notice}</span>
            <button onClick={() => setNotice('')} aria-label="Dismiss notice">
              <X size={17} />
            </button>
          </div>
        )}

        <section className="user-stats">
          <div className="user-stat-card">
            <div className="user-stat-icon user-stat-blue"><Users size={21} /></div>
            <div>
              <span>Total Accounts</span>
              <strong>{users.length}</strong>
            </div>
          </div>

          <div className="user-stat-card">
            <div className="user-stat-icon user-stat-green"><CheckCircle2 size={21} /></div>
            <div>
              <span>Active Accounts</span>
              <strong>{activeCount}</strong>
            </div>
          </div>

          <div className="user-stat-card">
            <div className="user-stat-icon user-stat-orange"><LockKeyhole size={21} /></div>
            <div>
              <span>Disabled Accounts</span>
              <strong>{disabledCount}</strong>
            </div>
          </div>
        </section>

        <section className="user-content-card">
          <div className="user-content-heading">
            <div>
              <h2>All User Accounts</h2>
              <p>View and manage system login accounts.</p>
            </div>

            <button
              className="user-primary-button"
              onClick={openCreate}
              disabled={availableEmployees.length === 0 || roles.length === 0}
            >
              <Plus size={18} />
              Create Account
            </button>
          </div>

          <div className="user-toolbar">
            <div className="user-search">
              <Search size={18} />
              <input
                type="search"
                placeholder="Search username, role or ID..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>

            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              aria-label="Filter by account status"
            >
              <option value="ALL">All statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="DISABLED">Disabled</option>
            </select>
          </div>

          {loading ? (
            <div className="user-empty-state">
              <RefreshCw size={24} className="user-spinning" />
              <span>Loading user accounts...</span>
            </div>
          ) : users.length === 0 ? (
            <div className="user-empty-state">
              <CircleUserRound size={32} />
              <strong>No user accounts found</strong>
              <span>Create an account for an existing employee.</span>
            </div>
          ) : filteredUsers.length === 0 ? (
            <div className="user-empty-state">
              <Search size={28} />
              <strong>No matching accounts</strong>
              <span>Try changing your search or status filter.</span>
            </div>
          ) : (
            <div className="user-table-wrapper">
              <table className="user-table">
                <thead>
                  <tr>
                    <th>USER ACCOUNT</th>
                    <th>EMPLOYEE ID</th>
                    <th>ROLE</th>
                    <th>CREATED</th>
                    <th>STATUS</th>
                    <th>ACTIONS</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredUsers.map((account) => (
                    <tr key={account.id}>
                      <td>
                        <div className="user-account-cell">
                          <div className="user-account-avatar">
                            {account.username?.charAt(0).toUpperCase() || 'U'}
                          </div>
                          <div>
                            <strong>{account.username}</strong>
                            <span>Account #{account.id}</span>
                          </div>
                        </div>
                      </td>

                      <td>#{account.employeeId}</td>

                      <td>
                        <span className="user-role-badge">
                          {account.roleName || 'Unassigned'}
                        </span>
                      </td>

                      <td>{formatDate(account.createdAt)}</td>

                      <td>
                        <span className={`user-status ${account.enabled ? 'user-status-active' : 'user-status-disabled'}`}>
                          {account.enabled ? 'Active' : 'Disabled'}
                        </span>
                      </td>

                      <td>
                        <div className="user-actions">
                          <button
                            className="user-action-edit"
                            onClick={() => openEdit(account)}
                            title="Edit account"
                            aria-label={`Edit ${account.username}`}
                          >
                            <Edit3 size={16} />
                          </button>

                          <button
                            className="user-action-delete"
                            onClick={() => handleDelete(account)}
                            title="Delete account"
                            aria-label={`Delete ${account.username}`}
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="user-table-footer">
            Showing {filteredUsers.length} of {users.length} accounts
          </div>
        </section>
      </main>

      {modalOpen && (
        <div className="user-modal-overlay" onMouseDown={(event) => {
          if (event.target === event.currentTarget && !saving) closeModal()
        }}>
          <section className="user-modal" role="dialog" aria-modal="true" aria-labelledby="user-modal-title">
            <div className="user-modal-heading">
              <div>
                <h2 id="user-modal-title">
                  {editingUser ? 'Edit User Account' : 'Create User Account'}
                </h2>
                <p>
                  {editingUser
                    ? 'Update username, role and account status.'
                    : 'Create login credentials for an employee.'}
                </p>
              </div>

              <button onClick={closeModal} disabled={saving} aria-label="Close modal">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              {!editingUser && (
                <label className="user-form-field">
                  Employee <span>*</span>
                  <select
                    name="employeeId"
                    value={form.employeeId}
                    onChange={updateField}
                    required
                  >
                    <option value="">Select employee</option>
                    {availableEmployees.map((employee) => (
                      <option key={employee.id} value={employee.id}>
                        {employeeName(employee)} ({employee.employeeCode || employee.id})
                      </option>
                    ))}
                  </select>
                  {availableEmployees.length === 0 && (
                    <small>All employees already have user accounts.</small>
                  )}
                </label>
              )}

              <label className="user-form-field">
                Username <span>*</span>
                <input
                  name="username"
                  value={form.username}
                  onChange={updateField}
                  placeholder="Enter username"
                  maxLength={80}
                  autoComplete="username"
                  required
                />
              </label>

              {!editingUser && (
                <label className="user-form-field">
                  Password <span>*</span>
                  <input
                    name="password"
                    type="password"
                    value={form.password}
                    onChange={updateField}
                    placeholder="Enter initial password"
                    autoComplete="new-password"
                    required
                  />
                  <small>The password will be securely encoded by the backend.</small>
                </label>
              )}

              <label className="user-form-field">
                Application Role <span>*</span>
                <select
                  name="roleId"
                  value={form.roleId}
                  onChange={updateField}
                  required
                >
                  <option value="">Select role</option>
                  {roles.map((role) => (
                    <option key={role.id} value={role.id}>
                      {role.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="user-enabled-field">
                <input
                  type="checkbox"
                  name="enabled"
                  checked={form.enabled}
                  onChange={updateField}
                />
                <span>
                  <strong>Account enabled</strong>
                  <small>Allow this user to sign in to the application.</small>
                </span>
              </label>

              {error && (
                <div className="user-modal-error">{error}</div>
              )}

              <div className="user-modal-actions">
                <button
                  type="button"
                  className="user-cancel-button"
                  onClick={closeModal}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="user-primary-button"
                  disabled={saving}
                >
                  {saving ? 'Saving...' : editingUser ? 'Save Changes' : 'Create Account'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  )
}

export default UserPage
