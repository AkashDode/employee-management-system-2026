import EmsSidebar from '../components/EmsSidebar'
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowLeft,
  Check,
  Info,
  RefreshCw,
  ShieldCheck,
  X,
} from 'lucide-react'

import { useAuth } from '../context/AuthContext'
import roleService from '../services/roleService'
import './Role.css'

const ROLE_DETAILS = {
  ADMIN: {
    title: 'Administrator',
    description: 'System administrator',
    className: 'role-admin',
  },
  HR: {
    title: 'Human Resources',
    description: 'Human resources administrator',
    className: 'role-hr',
  },
  MANAGER: {
    title: 'Manager',
    description: 'Department manager',
    className: 'role-manager',
  },
  EMPLOYEE: {
    title: 'Employee',
    description: 'Standard employee account',
    className: 'role-employee',
  },
}

const PERMISSIONS = [
  {
    module: 'Employees',
    read: 'All roles',
    create: 'ADMIN, HR',
    update: 'ADMIN, HR',
    delete: 'ADMIN',
  },
  {
    module: 'Departments',
    read: 'All roles',
    create: 'ADMIN, HR',
    update: 'ADMIN, HR',
    delete: 'ADMIN, HR',
  },
  {
    module: 'Designations',
    read: 'All roles',
    create: 'ADMIN, HR',
    update: 'ADMIN, HR',
    delete: 'ADMIN, HR',
  },
  {
    module: 'Roles',
    read: 'All roles',
    create: 'Not available',
    update: 'Not available',
    delete: 'Not available',
  },
  {
    module: 'User Accounts',
    read: 'ADMIN',
    create: 'ADMIN',
    update: 'ADMIN',
    delete: 'ADMIN',
  },
]

function getErrorMessage(error) {
  if (error?.response?.status === 403) {
    return 'You do not have permission to view system roles.'
  }

  if (error?.response?.status === 401) {
    return 'Your session is no longer valid. Please sign in again.'
  }

  return (
    error?.response?.data?.message ||
    error?.message ||
    'Unable to load system roles. Please try again.'
  )
}

function RolePage() {
  const { user, logout } = useAuth()

  const [roles, setRoles] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadRoles = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const result = await roleService.getAll()
      setRoles(result)
    } catch (loadError) {
      setError(getErrorMessage(loadError))
      setRoles([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void Promise.resolve().then(() => loadRoles())
  }, [loadRoles])

  function handleLogout() {
    logout()
    window.location.replace('/login')
  }

  return (
    <div className="dashboard-page role-page">
      <EmsSidebar onLogout={handleLogout} />

      <main className="dashboard-main employee-main role-main">
        <header className="dashboard-header employee-header">
          <div>
            <div className="employee-breadcrumb">
              <Link to="/dashboard">
                <ArrowLeft size={14} />
                Dashboard
              </Link>
              <span>/</span>
              <span>Roles &amp; Permissions</span>
            </div>

            <h1>Roles &amp; Permissions</h1>
            <p>
              Review system roles and understand access across the EMS portal.
            </p>
          </div>

          <div className="employee-header-user">
            <div className="user-avatar">
              {(user?.username || 'U').charAt(0).toUpperCase()}
            </div>
            <div>
              <strong>{user?.username || 'User'}</strong>
              <span>{user?.role || 'Authenticated user'}</span>
            </div>
          </div>
        </header>

        <section className="role-intro">
          <div className="role-intro-icon">
            <ShieldCheck size={25} />
          </div>
          <div>
            <h2>Role-based access control</h2>
            <p>
              Access to system features is controlled by the role assigned to
              each user account. The information below reflects the current
              backend access configuration.
            </p>
          </div>
        </section>

        <section className="role-section">
          <div className="role-section-heading">
            <div>
              <h2>System Roles</h2>
              <p>Roles currently configured in the system.</p>
            </div>

            <button
              className="role-refresh-button"
              onClick={loadRoles}
              disabled={loading}
              type="button"
            >
              <RefreshCw size={15} className={loading ? 'role-spinning' : ''} />
              <span>Refresh</span>
            </button>
          </div>

          {error && (
            <div className="role-error" role="alert">
              <Info size={17} />
              <span>{error}</span>
            </div>
          )}

          {loading ? (
            <div className="role-state">
              <RefreshCw size={22} className="role-spinning" />
              <span>Loading system roles...</span>
            </div>
          ) : !error && roles.length === 0 ? (
            <div className="role-state">
              <ShieldCheck size={25} />
              <span>No roles were returned by the server.</span>
            </div>
          ) : (
            <div className="role-cards">
              {roles.map((role) => {
                const roleName = (role.name || 'UNKNOWN').toUpperCase()
                const details = ROLE_DETAILS[roleName] || {}

                return (
                  <article className="role-card" key={role.id ?? role.name}>
                    <div className={`role-card-icon ${details.className || ''}`}>
                      <ShieldCheck size={22} />
                    </div>

                    <div className="role-card-content">
                      <div className="role-card-heading">
                        <h3>{details.title || role.name}</h3>
                        <span className="role-code">{role.name}</span>
                      </div>
                      <p>
                        {role.description ||
                          details.description ||
                          'No description provided.'}
                      </p>
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </section>

        <section className="role-section">
          <div className="role-section-heading">
            <div>
              <h2>Permissions Overview</h2>
              <p>
                A summary of the access rules configured in the backend.
              </p>
            </div>
          </div>

          <div className="role-table-wrapper">
            <table className="role-permission-table">
              <thead>
                <tr>
                  <th>MODULE</th>
                  <th>VIEW</th>
                  <th>CREATE</th>
                  <th>UPDATE</th>
                  <th>DELETE</th>
                </tr>
              </thead>

              <tbody>
                {PERMISSIONS.map((permission) => (
                  <tr key={permission.module}>
                    <td className="role-module-name">{permission.module}</td>
                    {[permission.read, permission.create, permission.update, permission.delete].map(
                      (value, index) => (
                        <td key={`${permission.module}-${index}`}>
                          {value === 'Not available' ? (
                            <span className="permission-unavailable">
                              <X size={13} />
                              Not available
                            </span>
                          ) : (
                            <span className="permission-allowed">
                              <Check size={13} />
                              {value}
                            </span>
                          )}
                        </td>
                      ),
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="role-note">
            <Info size={17} />
            <p>
              User account management is restricted to ADMIN. The Roles API
              currently provides read access only; role creation, editing,
              and deletion are not exposed by the current controller.
            </p>
          </div>
        </section>

        <footer className="dashboard-footer">
          Employee Management System <span>•</span> Roles &amp; Permissions
        </footer>
      </main>
    </div>
  )
}

export default RolePage
