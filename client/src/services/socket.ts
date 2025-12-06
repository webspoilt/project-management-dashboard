import { io, Socket } from 'socket.io-client'
import { store } from '../store'
import { 
  taskUpdated, 
  taskCreated, 
  taskDeleted, 
  taskMoved, 
  commentAdded 
} from '../store/slices/taskSlice'
import { 
  addNotification, 
  updateNotification, 
  removeNotification 
} from '../store/slices/notificationSlice'
import { addNotification as addUINotification } from '../store/slices/uiSlice'

let socket: Socket | null = null

export const connectSocket = (token: string) => {
  if (socket?.connected) {
    return socket
  }

  const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'
  
  socket = io(API_BASE_URL, {
    auth: {
      token
    },
    transports: ['websocket', 'polling']
  })

  // Connection event handlers
  socket.on('connect', () => {
    console.log('Socket connected:', socket?.id)
  })

  socket.on('disconnect', (reason) => {
    console.log('Socket disconnected:', reason)
  })

  socket.on('connect_error', (error) => {
    console.error('Socket connection error:', error)
  })

  // Real-time task events
  socket.on('task_updated', (data) => {
    store.dispatch(taskUpdated(data))
  })

  socket.on('task_created', (data) => {
    store.dispatch(taskCreated(data))
  })

  socket.on('task_deleted', (data) => {
    store.dispatch(taskDeleted(data))
  })

  socket.on('task_moved', (data) => {
    store.dispatch(taskMoved(data))
  })

  socket.on('new_comment', (data) => {
    store.dispatch(commentAdded(data))
  })

  // Real-time notifications
  socket.on('new_notification', (data) => {
    store.dispatch(addNotification(data))
    store.dispatch(addUINotification({
      type: 'info',
      title: 'New Notification',
      message: data.message,
      duration: 5000
    }))
  })

  // User typing indicators
  socket.on('user_typing', (data) => {
    // Handle typing indicators for collaborative editing
    console.log('User typing:', data)
  })

  // Project activity events
  socket.on('project_activity', (data) => {
    // Handle project-wide activity updates
    console.log('Project activity:', data)
  })

  return socket
}

export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect()
    socket = null
  }
}

export const getSocket = (): Socket | null => socket

// Join a project room for real-time updates
export const joinProject = (projectId: string) => {
  if (socket) {
    socket.emit('join_project', projectId)
  }
}

// Leave a project room
export const leaveProject = (projectId: string) => {
  if (socket) {
    socket.emit('leave_project', projectId)
  }
}

// Send real-time task update
export const emitTaskUpdate = (data: {
  projectId: string
  taskId: string
  updates: any
}) => {
  if (socket) {
    socket.emit('task_update', data)
  }
}

// Send real-time task creation
export const emitTaskCreated = (data: {
  projectId: string
  task: any
}) => {
  if (socket) {
    socket.emit('task_created', data)
  }
}

// Send real-time task deletion
export const emitTaskDeleted = (data: {
  projectId: string
  taskId: string
}) => {
  if (socket) {
    socket.emit('task_deleted', data)
  }
}

// Send typing start
export const emitTypingStart = (data: {
  projectId: string
  taskId: string
}) => {
  if (socket) {
    socket.emit('typing_start', data)
  }
}

// Send typing stop
export const emitTypingStop = (data: {
  projectId: string
  taskId: string
}) => {
  if (socket) {
    socket.emit('typing_stop', data)
  }
}

// Send comment added
export const emitCommentAdded = (data: {
  projectId: string
  taskId: string
  comment: any
}) => {
  if (socket) {
    socket.emit('comment_added', data)
  }
}