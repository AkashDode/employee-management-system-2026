import api from './api'

const designationService = {
  async getAll() {
    const response = await api.get('/designations')
    return response.data
  },

  async getEmployees() {
    const response = await api.get('/employees')
    return response.data
  },

  async create(payload) {
    const response = await api.post('/designations', payload)
    return response.data
  },

  async update(id, payload) {
    const response = await api.put(`/designations/${id}`, payload)
    return response.data
  },

  async remove(id) {
    const response = await api.delete(`/designations/${id}`)
    return response.data
  },
}

export default designationService
