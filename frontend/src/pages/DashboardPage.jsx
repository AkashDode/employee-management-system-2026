import EmsSidebar from '../components/EmsSidebar'
import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Activity,
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock3,
  RefreshCw,
  ShieldCheck,
  Users,
  UserRoundCheck,
  AlertCircle,
} from 'lucide-react'

import { useAuth } from '../context/AuthContext'
import dashboardService from '../services/dashboardService'
import './Dashboard.css'

const EMPTY_DATA = {
  employees: [],
  departments: [],
  designations: [],
  roles: [],
}

function getErrorMessage(error) {
  if (error?.response?.status === 403) {
    return 'Access denied. Your account does not have permission to view this data.'
  }

  if (error?.response?.status === 401) {
    return 'Your session is no longer valid. Please sign in again.'
  }

  if (error?.response?.data?.message) {
    return error.response.data.message
  }

  if (error?.code === 'ERR_NETWORK') {
    return 'Cannot connect to the backend. Check that Tomcat is running.'
  }

  return error?.message || 'Unable to load this information.'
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

function getInitials(firstName, lastName) {
  return `${firstName?.charAt(0) || ''}${lastName?.charAt(0) || ''}`
    .toUpperCase() || 'U'
}

function DashboardPage() {
  const { user, logout } = useAuth()

  const [data, setData] = useState(EMPTY_DATA)
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(true)
  const [lastUpdated, setLastUpdated] = useState(null)

  const loadDashboard = useCallback(async () => {
    try {
      const result = await dashboardService.getDashboardData()

      const nextData = {}
      const nextErrors = {}

      Object.entries(result).forEach(([key, value]) => {
        nextData[key] = Array.isArray(value.data) ? value.data : []

        if (value.error) {
          nextErrors[key] = getErrorMessage(value.error)
        }
      })

      setData(nextData)
      setErrors(nextErrors)
      setLastUpdated(new Date())
    } catch (error) {
      setErrors({
        general: getErrorMessage(error),
      })
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void Promise.resolve().then(() => loadDashboard())
  }, [loadDashboard])

  const handleRefresh = async () => {
    setLoading(true)
    await loadDashboard()
  }

  const activeEmployees = useMemo(
    () =>
      data.employees.filter(
        (employee) =>
          employee.employmentStatus?.toUpperCase() === 'ACTIVE',
      ).length,
    [data.employees],
  )

  const recentEmployees = useMemo(
    () =>
      [...data.employees]
        .sort((a, b) => {
          const dateA = new Date(a.createdAt || a.hireDate || 0).getTime()
          const dateB = new Date(b.createdAt || b.hireDate || 0).getTime()
          return dateB - dateA
        })
        .slice(0, 6),
    [data.employees],
  )

  const stats = [
    {
      title: 'Total Employees',
      value: data.employees.length,
      icon: Users,
      color: 'blue',
      error: errors.employees,
    },
    {
      title: 'Active Employees',
      value: activeEmployees,
      icon: UserRoundCheck,
      color: 'green',
      error: errors.employees,
    },
    {
      title: 'Departments',
      value: data.departments.length,
      icon: Building2,
      color: 'purple',
      error: errors.departments,
    },
    {
      title: 'Designations',
      value: data.designations.length,
      icon: BriefcaseBusiness,
      color: 'orange',
      error: errors.designations,
    },
    {
      title: 'System Roles',
      value: data.roles.length,
      icon: ShieldCheck,
      color: 'teal',
      error: errors.roles,
    },
  ]

  function handleLogout() {
    logout()
    window.location.replace('/login')
  }

  return (
    <div className="dashboard-page">
      <EmsSidebar onLogout={handleLogout} />

      <main className="dashboard-main">
        <header className="dashboard-header">
          <div>
            <h1>Dashboard</h1>
            <p>Overview of your employee management workspace.</p>
          </div>

          <div className="dashboard-header-actions">
            <button
              className="dashboard-refresh-button"
              onClick={handleRefresh}
              disabled={loading}
              title="Refresh dashboard"
            >
              <RefreshCw
                size={16}
                className={loading ? 'refresh-spinning' : ''}
              />
              <span>{loading ? 'Loading...' : 'Refresh'}</span>
            </button>

            <div className="user-profile">
              <div className="user-avatar">
                {(user?.username || 'U').charAt(0).toUpperCase()}
              </div>

              <div>
                <strong>{user?.username || 'User'}</strong>
                <span>{user?.role || 'USER'}</span>
              </div>
            </div>
          </div>
        </header>

        <section className="dashboard-welcome">
          <div>
            <span>EMPLOYEE MANAGEMENT SYSTEM</span>
            <h2>Welcome back, {user?.username || 'User'}!</h2>
            <p>
              Here's an overview of your organization's workforce
              and employee records.
            </p>
          </div>

          <div className="welcome-decoration">
            <Users size={76} strokeWidth={1.2} />
          </div>
        </section>

        {errors.general && (
          <div className="dashboard-error">
            <AlertCircle size={18} />
            <span>{errors.general}</span>
          </div>
        )}

        <section className="dashboard-section">
          <div className="dashboard-section-heading">
            <div>
              <h2>Workforce Overview</h2>
              <p>Live statistics retrieved from your backend.</p>
            </div>

            {lastUpdated && (
              <span className="last-updated">
                <Clock3 size={13} />
                Updated {lastUpdated.toLocaleTimeString()}
              </span>
            )}
          </div>

          <div className="dashboard-stats">
            {stats.map((stat) => {
              const Icon = stat.icon

              return (
                <article className="stat-card" key={stat.title}>
                  <div className={`stat-icon ${stat.color}`}>
                    <Icon size={22} />
                  </div>

                  <div className="stat-content">
                    <p>{stat.title}</p>
                    <h3>
                      {loading && !lastUpdated ? '...' : stat.value}
                    </h3>
                    {stat.error && (
                      <span className="stat-error">API unavailable</span>
                    )}
                  </div>
                </article>
              )
            })}
          </div>
        </section>

        <section className="dashboard-lower-grid">
          <div className="dashboard-panel employee-panel">
            <div className="panel-heading">
              <div>
                <h2>Recent Employees</h2>
                <p>Latest employee records from your database.</p>
              </div>
              <Users size={20} />
            </div>

            {loading && !lastUpdated ? (
              <div className="dashboard-empty">
                <RefreshCw size={22} className="refresh-spinning" />
                <span>Loading employee records...</span>
              </div>
            ) : errors.employees ? (
              <div className="dashboard-empty dashboard-empty-error">
                <AlertCircle size={23} />
                <span>{errors.employees}</span>
              </div>
            ) : recentEmployees.length === 0 ? (
              <div className="dashboard-empty">
                <Users size={25} />
                <span>No employee records found.</span>
              </div>
            ) : (
              <div className="employee-table-wrapper">
                <table className="employee-table">
                  <thead>
                    <tr>
                      <th>Employee</th>
                      <th>Department</th>
                      <th>Status</th>
                      <th>Hire Date</th>
                    </tr>
                  </thead>

                  <tbody>
                    {recentEmployees.map((employee) => (
                      <tr key={employee.id}>
                        <td>
                          <div className="employee-cell">
                            <div className="employee-avatar">
                              {getInitials(
                                employee.firstName,
                                employee.lastName,
                              )}
                            </div>
                            <div>
                              <strong>
                                {employee.fullName ||
                                  `${employee.firstName || ''} ${employee.lastName || ''}`.trim()}
                              </strong>
                              <span>
                                {employee.employeeCode || '—'}
                              </span>
                            </div>
                          </div>
                        </td>

                        <td>
                          <div className="employee-secondary">
                            <strong>{employee.departmentName || '—'}</strong>
                            <span>{employee.designationTitle || '—'}</span>
                          </div>
                        </td>

                        <td>
                          <span
                            className={`employee-status ${
                              employee.employmentStatus?.toLowerCase() === 'active'
                                ? 'status-active'
                                : 'status-inactive'
                            }`}
                          >
                            {employee.employmentStatus || 'UNKNOWN'}
                          </span>
                        </td>

                        <td className="employee-date">
                          <CalendarDays size={14} />
                          {formatDate(employee.hireDate)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="dashboard-panel system-panel">
            <div className="panel-heading">
              <div>
                <h2>Account Overview</h2>
                <p>Your authenticated account details.</p>
              </div>
              <ShieldCheck size={20} />
            </div>

            <div className="account-avatar">
              {(user?.username || 'U').charAt(0).toUpperCase()}
            </div>

            <h3 className="account-name">{user?.username || 'User'}</h3>
            <span className="account-role">
              {user?.role || 'USER'}
            </span>

            <div className="account-details">
              <div>
                <span>User ID</span>
                <strong>{user?.userId ?? '—'}</strong>
              </div>
              <div>
                <span>Employee ID</span>
                <strong>{user?.employeeId ?? '—'}</strong>
              </div>
              <div>
                <span>Authentication</span>
                <strong className="authenticated-label">
                  <CheckCircle2 size={14} />
                  Authenticated
                </strong>
              </div>
              <div>
                <span>Backend APIs</span>
                <strong className={Object.keys(errors).length ? 'api-warning' : 'authenticated-label'}>
                  <Activity size={14} />
                  {Object.keys(errors).length ? 'Partial availability' : 'Connected'}
                </strong>
              </div>
            </div>
          </div>
        </section>

        <footer className="dashboard-footer">
          Employee Management System <span>•</span> Dashboard
        </footer>
      </main>
    </div>
  )
}

export default DashboardPage
