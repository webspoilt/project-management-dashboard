import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import { notificationApi } from '../../services/api'
import { Notification } from '../../types'

interface NotificationState {
  notifications: Notification[]
  unreadCount: number
  isLoading: boolean
  error: string | null
  pagination: {
    currentPage: number
    totalPages: number
    totalItems: number
    itemsPerPage: number
  } | null
  filters: {
    unreadOnly?: boolean
  }
}

const initialState: NotificationState = {
  notifications: [],
  unreadCount: 0,
  isLoading: false,
  error: null,
  pagination: null,
  filters: {},
}

// Async thunks
export const fetchNotifications = createAsyncThunk(
  'notifications/fetchNotifications',
  async (params: { page?: number; limit?: number; unreadOnly?: boolean } = {}, { rejectWithValue }) => {
    try {
      const response = await notificationApi.getNotifications(params)
      return response.data
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.error || 'Failed to fetch notifications')
    }
  }
)

export const fetchNotification = createAsyncThunk(
  'notifications/fetchNotification',
  async (notificationId: string, { rejectWithValue }) => {
    try {
      const response = await notificationApi.getNotification(notificationId)
      return response.data
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.error || 'Failed to fetch notification')
    }
  }
)

export const markAsRead = createAsyncThunk(
  'notifications/markAsRead',
  async (notificationId: string, { rejectWithValue }) => {
    try {
      await notificationApi.markAsRead(notificationId)
      return notificationId
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.error || 'Failed to mark notification as read')
    }
  }
)

export const markAllAsRead = createAsyncThunk(
  'notifications/markAllAsRead',
  async (_, { rejectWithValue }) => {
    try {
      const response = await notificationApi.markAllAsRead()
      return response.data
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.error || 'Failed to mark all notifications as read')
    }
  }
)

export const deleteNotification = createAsyncThunk(
  'notifications/deleteNotification',
  async (notificationId: string, { rejectWithValue }) => {
    try {
      await notificationApi.deleteNotification(notificationId)
      return notificationId
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.error || 'Failed to delete notification')
    }
  }
)

export const clearReadNotifications = createAsyncThunk(
  'notifications/clearRead',
  async (_, { rejectWithValue }) => {
    try {
      const response = await notificationApi.clearReadNotifications()
      return response.data
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.error || 'Failed to clear read notifications')
    }
  }
)

export const fetchUnreadCount = createAsyncThunk(
  'notifications/fetchUnreadCount',
  async (_, { rejectWithValue }) => {
    try {
      const response = await notificationApi.getUnreadCount()
      return response.data
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.error || 'Failed to fetch unread count')
    }
  }
)

const notificationSlice = createSlice({
  name: 'notifications',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null
    },
    setFilters: (state, action) => {
      state.filters = { ...state.filters, ...action.payload }
    },
    addNotification: (state, action) => {
      const notification = action.payload
      state.notifications.unshift(notification)
      if (!notification.isRead) {
        state.unreadCount += 1
      }
    },
    updateNotification: (state, action) => {
      const { notificationId, updates } = action.payload
      const index = state.notifications.findIndex(n => n.id === notificationId)
      if (index !== -1) {
        const wasUnread = !state.notifications[index].isRead
        const isUnread = !updates.isRead
        
        state.notifications[index] = { ...state.notifications[index], ...updates }
        
        if (wasUnread && isUnread === false) {
          state.unreadCount = Math.max(0, state.unreadCount - 1)
        } else if (!wasUnread && isUnread) {
          state.unreadCount += 1
        }
      }
    },
    removeNotification: (state, action) => {
      const notificationId = action.payload
      const index = state.notifications.findIndex(n => n.id === notificationId)
      if (index !== -1) {
        const wasUnread = !state.notifications[index].isRead
        if (wasUnread) {
          state.unreadCount = Math.max(0, state.unreadCount - 1)
        }
        state.notifications.splice(index, 1)
      }
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch notifications
      .addCase(fetchNotifications.pending, (state) => {
        state.isLoading = true
        state.error = null
      })
      .addCase(fetchNotifications.fulfilled, (state, action) => {
        state.isLoading = false
        state.notifications = action.payload.data.notifications
        state.unreadCount = action.payload.data.unreadCount
        state.pagination = action.payload.data.pagination
      })
      .addCase(fetchNotifications.rejected, (state, action) => {
        state.isLoading = false
        state.error = action.payload as string
      })
      // Fetch single notification
      .addCase(fetchNotification.fulfilled, (state, action) => {
        const notification = action.payload.data.notification
        const existingIndex = state.notifications.findIndex(n => n.id === notification.id)
        if (existingIndex !== -1) {
          state.notifications[existingIndex] = notification
        } else {
          state.notifications.unshift(notification)
        }
        if (!notification.isRead) {
          state.unreadCount = Math.max(0, state.unreadCount - 1)
        }
      })
      // Mark as read
      .addCase(markAsRead.fulfilled, (state, action) => {
        const notificationId = action.payload
        const index = state.notifications.findIndex(n => n.id === notificationId)
        if (index !== -1 && !state.notifications[index].isRead) {
          state.notifications[index].isRead = true
          state.unreadCount = Math.max(0, state.unreadCount - 1)
        }
      })
      // Mark all as read
      .addCase(markAllAsRead.fulfilled, (state) => {
        state.notifications.forEach(notification => {
          notification.isRead = true
        })
        state.unreadCount = 0
      })
      // Delete notification
      .addCase(deleteNotification.fulfilled, (state, action) => {
        const notificationId = action.payload
        const index = state.notifications.findIndex(n => n.id === notificationId)
        if (index !== -1) {
          const wasUnread = !state.notifications[index].isRead
          if (wasUnread) {
            state.unreadCount = Math.max(0, state.unreadCount - 1)
          }
          state.notifications.splice(index, 1)
        }
        state.pagination = state.pagination ? {
          ...state.pagination,
          totalItems: state.pagination.totalItems - 1
        } : null
      })
      // Clear read notifications
      .addCase(clearReadNotifications.fulfilled, (state, action) => {
        const deletedCount = parseInt(action.payload.message.match(/(\d+)/)?.[1] || '0')
        state.notifications = state.notifications.filter(n => !n.isRead)
        state.pagination = state.pagination ? {
          ...state.pagination,
          totalItems: state.pagination.totalItems - deletedCount
        } : null
      })
      // Fetch unread count
      .addCase(fetchUnreadCount.fulfilled, (state, action) => {
        state.unreadCount = action.payload.data.unreadCount
      })
  },
})

export const {
  clearError,
  setFilters,
  addNotification,
  updateNotification,
  removeNotification,
} = notificationSlice.actions

export default notificationSlice.reducer