import axios, { AxiosInstance, AxiosRequestConfig, AxiosResponse } from 'axios'
import { toast } from 'react-hot-toast'

// API Configuration
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

// Create axios instance
const apiClient: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Request interceptor
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// Response interceptor
apiClient.interceptors.response.use(
  (response: AxiosResponse) => {
    return response
  },
  (error) => {
    // Handle common errors
    if (error.response) {
      const { status, data } = error.response
      
      switch (status) {
        case 401:
          // Unauthorized - clear token and redirect to login
          localStorage.removeItem('token')
          if (window.location.pathname !== '/login') {
            window.location.href = '/login'
          }
          break
        case 403:
          toast.error(data.error || 'Access denied')
          break
        case 404:
          toast.error('Resource not found')
          break
        case 429:
          toast.error('Too many requests. Please try again later.')
          break
        case 500:
          toast.error('Internal server error. Please try again later.')
          break
        default:
          if (data?.error) {
            toast.error(data.error)
          }
      }
    } else if (error.request) {
      toast.error('Network error. Please check your connection.')
    } else {
      toast.error('An unexpected error occurred')
    }
    
    return Promise.reject(error)
  }
)

// Auth API
export const authApi = {
  login: (credentials: { email: string; password: string }) =>
    apiClient.post('/api/auth/login', credentials),
  
  register: (userData: { email: string; password: string; firstName: string; lastName: string }) =>
    apiClient.post('/api/auth/register', userData),
  
  getCurrentUser: () =>
    apiClient.get('/api/auth/me'),
  
  refresh: () =>
    apiClient.post('/api/auth/refresh'),
  
  logout: () =>
    apiClient.post('/api/auth/logout'),
}

// User API
export const userApi = {
  getUsers: (params?: { page?: number; limit?: number; search?: string; status?: string }) =>
    apiClient.get('/api/users', { params }),
  
  getUser: (id: string) =>
    apiClient.get(`/api/users/${id}`),
  
  updateUser: (id: string, data: { firstName?: string; lastName?: string; timezone?: string }) =>
    apiClient.put(`/api/users/${id}`, data),
  
  changePassword: (id: string, data: { currentPassword: string; newPassword: string }) =>
    apiClient.put(`/api/users/${id}/password`, data),
  
  updateAvatar: (id: string, data: { avatarUrl: string }) =>
    apiClient.put(`/api/users/${id}/avatar`, data),
  
  searchUsers: (data: { query: string; limit?: number }) =>
    apiClient.post('/api/users/search', data),
  
  updateUserStatus: (id: string, data: { status: 'active' | 'inactive' }) =>
    apiClient.put(`/api/users/${id}/status`, data),
}

// Organization API
export const organizationApi = {
  getOrganizations: () =>
    apiClient.get('/api/organizations'),
  
  getOrganization: (id: string) =>
    apiClient.get(`/api/organizations/${id}`),
  
  createOrganization: (data: { name: string; description?: string }) =>
    apiClient.post('/api/organizations', data),
  
  updateOrganization: (id: string, data: { name?: string; description?: string; logoUrl?: string }) =>
    apiClient.put(`/api/organizations/${id}`, data),
  
  inviteMember: (id: string, data: { email: string; role?: string }) =>
    apiClient.post(`/api/organizations/${id}/members`, data),
  
  updateMemberRole: (id: string, userId: string, data: { role: string }) =>
    apiClient.put(`/api/organizations/${id}/members/${userId}`, data),
  
  removeMember: (id: string, userId: string) =>
    apiClient.delete(`/api/organizations/${id}/members/${userId}`),
  
  deleteOrganization: (id: string) =>
    apiClient.delete(`/api/organizations/${id}`),
}

// Project API
export const projectApi = {
  getProjects: (params?: { page?: number; limit?: number; status?: string; search?: string }) =>
    apiClient.get('/api/projects', { params }),
  
  getProject: (id: string) =>
    apiClient.get(`/api/projects/${id}`),
  
  createProject: (data: {
    name: string
    description?: string
    status?: string
    priority?: string
    startDate?: string
    dueDate?: string
    budget?: number
    organizationId?: string
  }) =>
    apiClient.post('/api/projects', data),
  
  updateProject: (id: string, data: {
    name?: string
    description?: string
    status?: string
    priority?: string
    startDate?: string
    dueDate?: string
    budget?: number
  }) =>
    apiClient.put(`/api/projects/${id}`, data),
  
  deleteProject: (id: string) =>
    apiClient.delete(`/api/projects/${id}`),
  
  addMember: (id: string, data: { userId: string; role?: string }) =>
    apiClient.post(`/api/projects/${id}/members`, data),
  
  removeMember: (id: string, userId: string) =>
    apiClient.delete(`/api/projects/${id}/members/${userId}`),
}

// Task API
export const taskApi = {
  getTasks: (projectId: string, params?: { status?: string; assignedTo?: string; priority?: string; search?: string }) =>
    apiClient.get(`/api/tasks/project/${projectId}`, { params }),
  
  getTask: (id: string) =>
    apiClient.get(`/api/tasks/${id}`),
  
  createTask: (data: {
    projectId: string
    title: string
    description?: string
    priority?: string
    assignedTo?: string
    statusId?: string
    dueDate?: string
    estimatedHours?: number
  }) =>
    apiClient.post('/api/tasks', data),
  
  updateTask: (id: string, data: {
    title?: string
    description?: string
    priority?: string
    assignedTo?: string
    dueDate?: string
    estimatedHours?: number
  }) =>
    apiClient.put(`/api/tasks/${id}`, data),
  
  moveTask: (id: string, data: { newStatusId: string; newPosition: number }) =>
    apiClient.put(`/api/tasks/${id}/move`, data),
  
  deleteTask: (id: string) =>
    apiClient.delete(`/api/tasks/${id}`),
  
  addComment: (taskId: string, data: { content: string }) =>
    apiClient.post(`/api/tasks/${taskId}/comments`, data),
}

// Analytics API
export const analyticsApi = {
  getDashboardAnalytics: () =>
    apiClient.get('/api/analytics/dashboard'),
  
  getProjectAnalytics: (projectId: string) =>
    apiClient.get(`/api/analytics/project/${projectId}`),
  
  getBurndownData: (projectId: string, params?: { startDate?: string; endDate?: string }) =>
    apiClient.get(`/api/analytics/burndown/${projectId}`, { params }),
  
  getProductivityData: (timeframe?: string) =>
    apiClient.get('/api/analytics/productivity', { params: { timeframe } }),
  
  getTimeTrackingData: (params?: { startDate?: string; endDate?: string }) =>
    apiClient.get('/api/analytics/time-tracking', { params }),
}

// Notification API
export const notificationApi = {
  getNotifications: (params?: { page?: number; limit?: number; unreadOnly?: boolean }) =>
    apiClient.get('/api/notifications', { params }),
  
  getNotification: (id: string) =>
    apiClient.get(`/api/notifications/${id}`),
  
  markAsRead: (id: string) =>
    apiClient.put(`/api/notifications/${id}/read`),
  
  markAllAsRead: () =>
    apiClient.put('/api/notifications/mark-all-read'),
  
  deleteNotification: (id: string) =>
    apiClient.delete(`/api/notifications/${id}`),
  
  clearReadNotifications: () =>
    apiClient.delete('/api/notifications/clear-read'),
  
  getUnreadCount: () =>
    apiClient.get('/api/notifications/unread-count'),
}

// File upload utility
export const uploadFile = async (file: File, endpoint: string = '/api/upload'): Promise<string> => {
  const formData = new FormData()
  formData.append('file', file)
  
  const response = await apiClient.post(endpoint, formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  })
  
  return response.data.url
}

// Utility functions
export const getApiErrorMessage = (error: any): string => {
  if (error.response?.data?.error) {
    return error.response.data.error
  }
  if (error.message) {
    return error.message
  }
  return 'An unexpected error occurred'
}

export { apiClient }
export default apiClient