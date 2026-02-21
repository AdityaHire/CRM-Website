import axios from 'axios'

const API_BASE = 'http://localhost:8000/api'

const api = axios.create({ baseURL: API_BASE })

// Attach JWT token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('access_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// Auto-refresh on 401
api.interceptors.response.use(
  (res) => res,
  async (err) => {
    const original = err.config
    if (err.response?.status === 401 && !original._retry) {
      original._retry = true
      const refresh = localStorage.getItem('refresh_token')
      if (refresh) {
        try {
          const { data } = await axios.post(`${API_BASE}/auth/refresh/`, { refresh })
          localStorage.setItem('access_token', data.access)
          original.headers.Authorization = `Bearer ${data.access}`
          return api(original)
        } catch {
          localStorage.removeItem('access_token')
          localStorage.removeItem('refresh_token')
          window.location.href = '/login'
        }
      }
    }
    return Promise.reject(err)
  }
)

// ── Auth ──────────────────────────────────────────────────────────────────────
export const authAPI = {
  register: (data) => api.post('/auth/register/', data),
  login:    (data) => api.post('/auth/login/', data),
  profile:  ()     => api.get('/auth/profile/'),
  updateProfile: (data) => api.patch('/auth/profile/', data),
}

// ── Resources ─────────────────────────────────────────────────────────────────
export const contactsAPI = {
  list:   (params) => api.get('/contacts/', { params }),
  get:    (id)     => api.get(`/contacts/${id}/`),
  create: (data)   => api.post('/contacts/', data),
  update: (id, data) => api.patch(`/contacts/${id}/`, data),
  delete: (id)     => api.delete(`/contacts/${id}/`),
}

export const companiesAPI = {
  list:   (params) => api.get('/companies/', { params }),
  get:    (id)     => api.get(`/companies/${id}/`),
  create: (data)   => api.post('/companies/', data),
  update: (id, data) => api.patch(`/companies/${id}/`, data),
  delete: (id)     => api.delete(`/companies/${id}/`),
}

export const dealsAPI = {
  list:   (params) => api.get('/deals/', { params }),
  get:    (id)     => api.get(`/deals/${id}/`),
  create: (data)   => api.post('/deals/', data),
  update: (id, data) => api.patch(`/deals/${id}/`, data),
  delete: (id)     => api.delete(`/deals/${id}/`),
}

export const tasksAPI = {
  list:   (params) => api.get('/tasks/', { params }),
  get:    (id)     => api.get(`/tasks/${id}/`),
  create: (data)   => api.post('/tasks/', data),
  update: (id, data) => api.patch(`/tasks/${id}/`, data),
  delete: (id)     => api.delete(`/tasks/${id}/`),
}

export const notesAPI = {
  list:   (params) => api.get('/notes/', { params }),
  create: (data)   => api.post('/notes/', data),
  update: (id, data) => api.patch(`/notes/${id}/`, data),
  delete: (id)     => api.delete(`/notes/${id}/`),
}

export const dashboardAPI = {
  get: () => api.get('/dashboard/'),
}

export default api
