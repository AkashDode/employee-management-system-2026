import api from './api'

const employeeService = {
  async getAll() {
    const response = await api.get('/employees')
    return response.data
  },

  async getDepartments() {
    const response = await api.get('/departments')
    return response.data
  },

  async getDesignations() {
    const response = await api.get('/designations')
    return response.data
  },

  async create(payload) {
    const response = await api.post('/employees', payload)
    return response.data
  },

  async update(id, payload) {
    const response = await api.put(`/employees/${id}`, payload)
    return response.data
  },

  async remove(id) {
    const response = await api.delete(`/employees/${id}`)
    return response.data
  },
}

export default employeeService
