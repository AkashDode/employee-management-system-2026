import api from './api'

const dashboardService = {
  getEmployees: async () => {
    const response = await api.get('/employees')
    return response.data
  },

  getDepartments: async () => {
    const response = await api.get('/departments')
    return response.data
  },

  getDesignations: async () => {
    const response = await api.get('/designations')
    return response.data
  },

  getRoles: async () => {
    const response = await api.get('/roles')
    return response.data
  },

  async getDashboardData() {
    const requests = [
      this.getEmployees(),
      this.getDepartments(),
      this.getDesignations(),
      this.getRoles(),
    ]

    const results = await Promise.allSettled(requests)
    const keys = ['employees', 'departments', 'designations', 'roles']

    return Object.fromEntries(
      keys.map((key, index) => [
        key,
        results[index].status === 'fulfilled'
          ? { data: results[index].value, error: null }
          : { data: [], error: results[index].reason },
      ]),
    )
  },
}

export default dashboardService
