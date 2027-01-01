import api from './api'

const userService = {
  async getAll() {
    const response = await api.get('/users')
    return response.data
  },

  async getById(id) {
    const response = await api.get(`/users/${id}`)
    return response.data
  },

  async create(payload) {
    const response = await api.post('/users', payload)
    return response.data
  },

  async update(id, payload) {
    const response = await api.put(`/users/${id}`, payload)
    return response.data
  },

  async remove(id) {
    const response = await api.delete(`/users/${id}`)
    return response.data
  },
}

export default userService
