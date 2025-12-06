import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import { taskApi } from '../../services/api'
import { Task, TaskStatusColumn, CreateTaskRequest, UpdateTaskRequest, MoveTaskRequest, AddCommentRequest } from '../../types'

interface TaskState {
  taskColumns: TaskStatusColumn[]
  tasksByStatus: { [key: string]: TaskStatusColumn }
  currentTask: Task | null
  isLoading: boolean
  error: string | null
  filters: {
    status?: string
    assignedTo?: string
    priority?: string
    search?: string
  }
}

const initialState: TaskState = {
  taskColumns: [],
  tasksByStatus: {},
  currentTask: null,
  isLoading: false,
  error: null,
  filters: {},
}

// Async thunks
export const fetchTasks = createAsyncThunk(
  'tasks/fetchTasks',
  async ({ projectId, ...filters }: { projectId: string; status?: string; assignedTo?: string; priority?: string; search?: string }, { rejectWithValue }) => {
    try {
      const response = await taskApi.getTasks(projectId, filters)
      return { projectId, data: response.data }
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.error || 'Failed to fetch tasks')
    }
  }
)

export const fetchTask = createAsyncThunk(
  'tasks/fetchTask',
  async (taskId: string, { rejectWithValue }) => {
    try {
      const response = await taskApi.getTask(taskId)
      return response.data
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.error || 'Failed to fetch task')
    }
  }
)

export const createTask = createAsyncThunk(
  'tasks/createTask',
  async (taskData: CreateTaskRequest, { rejectWithValue }) => {
    try {
      const response = await taskApi.createTask(taskData)
      return response.data
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.error || 'Failed to create task')
    }
  }
)

export const updateTask = createAsyncThunk(
  'tasks/updateTask',
  async ({ taskId, updates }: { taskId: string; updates: UpdateTaskRequest }, { rejectWithValue }) => {
    try {
      const response = await taskApi.updateTask(taskId, updates)
      return response.data
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.error || 'Failed to update task')
    }
  }
)

export const moveTask = createAsyncThunk(
  'tasks/moveTask',
  async ({ taskId, newStatusId, newPosition }: { taskId: string; newStatusId: string; newPosition: number }, { rejectWithValue }) => {
    try {
      await taskApi.moveTask(taskId, { newStatusId, newPosition })
      return { taskId, newStatusId, newPosition }
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.error || 'Failed to move task')
    }
  }
)

export const deleteTask = createAsyncThunk(
  'tasks/deleteTask',
  async (taskId: string, { rejectWithValue }) => {
    try {
      await taskApi.deleteTask(taskId)
      return taskId
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.error || 'Failed to delete task')
    }
  }
)

export const addComment = createAsyncThunk(
  'tasks/addComment',
  async ({ taskId, content }: { taskId: string; content: string }, { rejectWithValue }) => {
    try {
      const response = await taskApi.addComment(taskId, { content })
      return { taskId, data: response.data }
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.error || 'Failed to add comment')
    }
  }
)

const taskSlice = createSlice({
  name: 'tasks',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null
    },
    clearCurrentTask: (state) => {
      state.currentTask = null
    },
    clearTasks: (state) => {
      state.taskColumns = []
      state.tasksByStatus = {}
    },
    setFilters: (state, action) => {
      state.filters = { ...state.filters, ...action.payload }
    },
    clearFilters: (state) => {
      state.filters = {}
    },
    // Real-time updates
    taskUpdated: (state, action) => {
      const { taskId, updates, statusId } = action.payload
      // Update in tasksByStatus
      Object.keys(state.tasksByStatus).forEach(statusName => {
        const status = state.tasksByStatus[statusName]
        const taskIndex = status.tasks.findIndex(t => t.id === taskId)
        if (taskIndex !== -1) {
          if (statusId && status.id !== statusId) {
            // Task moved to different status
            status.tasks.splice(taskIndex, 1)
          } else {
            // Task updated in same status
            status.tasks[taskIndex] = { ...status.tasks[taskIndex], ...updates }
          }
        }
      })
      
      // Update currentTask if it's the same task
      if (state.currentTask?.id === taskId) {
        state.currentTask = { ...state.currentTask, ...updates }
      }
    },
    taskCreated: (state, action) => {
      const { task, statusId } = action.payload
      const statusName = Object.keys(state.tasksByStatus).find(name => 
        state.tasksByStatus[name].statusId === statusId
      )
      if (statusName) {
        state.tasksByStatus[statusName].tasks.unshift(task)
      }
    },
    taskDeleted: (state, action) => {
      const { taskId } = action.payload
      Object.keys(state.tasksByStatus).forEach(statusName => {
        const status = state.tasksByStatus[statusName]
        const taskIndex = status.tasks.findIndex(t => t.id === taskId)
        if (taskIndex !== -1) {
          status.tasks.splice(taskIndex, 1)
        }
      })
      
      if (state.currentTask?.id === taskId) {
        state.currentTask = null
      }
    },
    taskMoved: (state, action) => {
      const { taskId, newStatusId, newPosition } = action.payload
      // Find and remove task from current status
      let movedTask = null
      Object.keys(state.tasksByStatus).forEach(statusName => {
        const status = state.tasksByStatus[statusName]
        const taskIndex = status.tasks.findIndex(t => t.id === taskId)
        if (taskIndex !== -1) {
          movedTask = status.tasks.splice(taskIndex, 1)[0]
        }
      })
      
      // Add task to new status
      if (movedTask) {
        const newStatusName = Object.keys(state.tasksByStatus).find(name => 
          state.tasksByStatus[name].statusId === newStatusId
        )
        if (newStatusName) {
          movedTask.status.id = newStatusId
          state.tasksByStatus[newStatusName].tasks.splice(newPosition, 0, movedTask)
        }
      }
    },
    commentAdded: (state, action) => {
      const { taskId, comment } = action.payload
      if (state.currentTask?.id === taskId) {
        state.currentTask.comments.unshift(comment)
        state.currentTask.commentCount = (state.currentTask.commentCount || 0) + 1
      }
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch tasks
      .addCase(fetchTasks.pending, (state) => {
        state.isLoading = true
        state.error = null
      })
      .addCase(fetchTasks.fulfilled, (state, action) => {
        state.isLoading = false
        const { data } = action.payload
        state.taskColumns = data.data.statuses || []
        state.tasksByStatus = {}
        data.data.statuses.forEach((status: TaskStatusColumn) => {
          state.tasksByStatus[status.statusName] = status
        })
      })
      .addCase(fetchTasks.rejected, (state, action) => {
        state.isLoading = false
        state.error = action.payload as string
      })
      // Fetch task
      .addCase(fetchTask.pending, (state) => {
        state.isLoading = true
        state.error = null
      })
      .addCase(fetchTask.fulfilled, (state, action) => {
        state.isLoading = false
        state.currentTask = action.payload.data.task
      })
      .addCase(fetchTask.rejected, (state, action) => {
        state.isLoading = false
        state.error = action.payload as string
      })
      // Create task
      .addCase(createTask.pending, (state) => {
        state.isLoading = true
        state.error = null
      })
      .addCase(createTask.fulfilled, (state, action) => {
        state.isLoading = false
        // Task will be added via real-time update
      })
      .addCase(createTask.rejected, (state, action) => {
        state.isLoading = false
        state.error = action.payload as string
      })
      // Update task
      .addCase(updateTask.fulfilled, (state, action) => {
        // Task will be updated via real-time update
      })
      // Move task
      .addCase(moveTask.fulfilled, (state, action) => {
        // Task will be moved via real-time update
      })
      // Delete task
      .addCase(deleteTask.fulfilled, (state, action) => {
        // Task will be removed via real-time update
      })
      // Add comment
      .addCase(addComment.fulfilled, (state, action) => {
        // Comment will be added via real-time update
      })
  },
})

export const {
  clearError,
  clearCurrentTask,
  clearTasks,
  setFilters,
  clearFilters,
  taskUpdated,
  taskCreated,
  taskDeleted,
  taskMoved,
  commentAdded,
} = taskSlice.actions

export default taskSlice.reducer