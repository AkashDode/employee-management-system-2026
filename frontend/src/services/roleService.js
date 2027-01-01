import api from './api'

const roleService = {
  getAll: async () => {
    const response = await api.get('/roles')
    const result = response.data

    if (Array.isArray(result)) return result
    if (Array.isArray(result?.data)) return result.data
    if (Array.isArray(result?.content)) return result.content

    return []
  },
}

export default roleService
