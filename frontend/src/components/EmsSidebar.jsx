import { Link, useLocation } from 'react-router-dom'
import {
  LayoutDashboard,
  Users,
  Building2,
  BriefcaseBusiness,
  ShieldCheck,
  CircleUserRound,
  LogOut,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import './EmsSidebar.css'

export default function EmsSidebar({ onLogout }) {
  const { user } = useAuth()
  const location = useLocation()

  const isAdmin = (user?.role || '').toUpperCase() === 'ADMIN'

  const navigation = [
    { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { label: 'Employees', path: '/employees', icon: Users },
    { label: 'Departments', path: '/departments', icon: Building2 },
    { label: 'Designations', path: '/designations', icon: BriefcaseBusiness },
    { label: 'Roles & Permissions', path: '/roles', icon: ShieldCheck },
  ]

  function isActive(path) {
    return location.pathname === path
  }

  return (
    <aside className="ems-sidebar">
      <Link to="/dashboard" className="ems-brand">
        <div className="ems-brand-icon">
          <Users size={22} />
        </div>
        <div>
          <strong>EMS</strong>
          <span>Management System</span>
        </div>
      </Link>

      <div className="ems-sidebar-label">WORKSPACE</div>

      <nav className="ems-nav-list">
        {navigation.map(({ label, path, icon: Icon }) => (
          <Link
            key={path}
            to={path}
            className={`ems-nav-link ${isActive(path) ? 'ems-nav-active' : ''}`}
          >
            <Icon size={19} />
            <span>{label}</span>
          </Link>
        ))}

        {isAdmin && (
          <Link
            to="/users"
            className={`ems-nav-link ${isActive('/users') ? 'ems-nav-active' : ''}`}
          >
            <CircleUserRound size={19} />
            <span>User Accounts</span>
          </Link>
        )}
      </nav>

      <div className="ems-sidebar-bottom">
        <div className="ems-sidebar-profile">
          <div className="ems-profile-avatar">
            {(user?.username || 'A').charAt(0).toUpperCase()}
          </div>
          <div className="ems-profile-details">
            <strong>{user?.username || 'User'}</strong>
            <span>{user?.role || 'Employee'}</span>
          </div>
        </div>

        <button
          type="button"
          className="ems-logout-button"
          onClick={onLogout}
        >
          <LogOut size={18} />
          <span>Sign out</span>
        </button>
      </div>
    </aside>
  )
}
