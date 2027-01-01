import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from 'react'
import authService from '../services/authService'

const AuthContext = createContext(null)

function readStoredUser() {
  try {
    const storedUser = localStorage.getItem('ems_user')
    return storedUser ? JSON.parse(storedUser) : null
  } catch {
    localStorage.removeItem('ems_user')
    return null
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(
    () => localStorage.getItem('ems_token'),
  )

  const [user, setUser] = useState(readStoredUser)

  const login = useCallback(async (username, password) => {
    const response = await authService.login(username, password)

    if (!response?.accessToken) {
      throw new Error('Authentication token was not returned by the server.')
    }

    const userData = {
      userId: response.userId,
      username: response.username,
      employeeId: response.employeeId,
      role: response.role,
    }

    localStorage.setItem('ems_token', response.accessToken)
    localStorage.setItem('ems_user', JSON.stringify(userData))

    setToken(response.accessToken)
    setUser(userData)

    return userData
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem('ems_token')
    localStorage.removeItem('ems_user')

    setToken(null)
    setUser(null)
  }, [])

  const value = useMemo(
    () => ({
      token,
      user,
      isAuthenticated: Boolean(token),
      login,
      logout,
    }),
    [token, user, login, logout],
  )

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider.')
  }

  return context
}
