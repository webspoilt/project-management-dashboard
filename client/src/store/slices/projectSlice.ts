import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import { projectApi } from '../../services/api'
import { Project, CreateProjectRequest, ApiResponse, PaginatedResponse } from '../../types'

interface ProjectState {
  projects: Project[]
  currentProject: Project | null
  isLoading: boolean
  error: string | null
  pagination: {
    currentPage: number
    totalPages: number
    totalItems: number
    itemsPerPage: number
  } | null
  filters: {
    status?: string
    search?: string
  }
}

const initialState: ProjectState = {
  projects: [],
  currentProject: null,
  isLoading: false,
  error: null,
  pagination: null,
  filters: {},
}

// Async thunks
export const fetchProjects = createAsyncThunk(
  'projects/fetchProjects',
  async (params: { page?: number; limit?: number; status?: string; search?: string } = {}, { rejectWithValue }) => {
    try {
      const response = await projectApi.getProjects(params)
      return response.data
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.error || 'Failed to fetch projects')
    }
  }
)

export const fetchProject = createAsyncThunk(
  'projects/fetchProject',
  async (projectId: string, { rejectWithValue }) => {
    try {
      const response = await projectApi.getProject(projectId)
      return response.data
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.error || 'Failed to fetch project')
    }
  }
)

export const createProject = createAsyncThunk(
  'projects/createProject',
  async (projectData: CreateProjectRequest, { rejectWithValue }) => {
    try {
      const response = await projectApi.createProject(projectData)
      return response.data
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.error || 'Failed to create project')
    }
  }
)

export const updateProject = createAsyncThunk(
  'projects/updateProject',
  async ({ projectId, updates }: { projectId: string; updates: Partial<CreateProjectRequest> }, { rejectWithValue }) => {
    try {
      const response = await projectApi.updateProject(projectId, updates)
      return response.data
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.error || 'Failed to update project')
    }
  }
)

export const deleteProject = createAsyncThunk(
  'projects/deleteProject',
  async (projectId: string, { rejectWithValue }) => {
    try {
      await projectApi.deleteProject(projectId)
      return projectId
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.error || 'Failed to delete project')
    }
  }
)

export const addProjectMember = createAsyncThunk(
  'projects/addMember',
  async ({ projectId, userId, role }: { projectId: string; userId: string; role: string }, { rejectWithValue }) => {
    try {
      const response = await projectApi.addMember(projectId, { userId, role })
      return response.data
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.error || 'Failed to add member')
    }
  }
)

export const removeProjectMember = createAsyncThunk(
  'projects/removeMember',
  async ({ projectId, userId }: { projectId: string; userId: string }, { rejectWithValue }) => {
    try {
      await projectApi.removeMember(projectId, userId)
      return { projectId, userId }
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.error || 'Failed to remove member')
    }
  }
)

const projectSlice = createSlice({
  name: 'projects',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null
    },
    clearCurrentProject: (state) => {
      state.currentProject = null
    },
    setFilters: (state, action) => {
      state.filters = { ...state.filters, ...action.payload }
    },
    clearFilters: (state) => {
      state.filters = {}
    },
    updateProjectInList: (state, action) => {
      const { projectId, updates } = action.payload
      const index = state.projects.findIndex(p => p.id === projectId)
      if (index !== -1) {
        state.projects[index] = { ...state.projects[index], ...updates }
      }
    },
    removeProjectFromList: (state, action) => {
      const projectId = action.payload
      state.projects = state.projects.filter(p => p.id !== projectId)
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch projects
      .addCase(fetchProjects.pending, (state) => {
        state.isLoading = true
        state.error = null
      })
      .addCase(fetchProjects.fulfilled, (state, action) => {
        state.isLoading = false
        state.projects = action.payload.data.projects
        state.pagination = action.payload.data.pagination
      })
      .addCase(fetchProjects.rejected, (state, action) => {
        state.isLoading = false
        state.error = action.payload as string
      })
      // Fetch project
      .addCase(fetchProject.pending, (state) => {
        state.isLoading = true
        state.error = null
      })
      .addCase(fetchProject.fulfilled, (state, action) => {
        state.isLoading = false
        state.currentProject = action.payload.data.project
      })
      .addCase(fetchProject.rejected, (state, action) => {
        state.isLoading = false
        state.error = action.payload as string
      })
      // Create project
      .addCase(createProject.pending, (state) => {
        state.isLoading = true
        state.error = null
      })
      .addCase(createProject.fulfilled, (state, action) => {
        state.isLoading = false
        state.projects.unshift(action.payload.data.project)
        state.pagination = state.pagination ? {
          ...state.pagination,
          totalItems: state.pagination.totalItems + 1
        } : null
      })
      .addCase(createProject.rejected, (state, action) => {
        state.isLoading = false
        state.error = action.payload as string
      })
      // Update project
      .addCase(updateProject.fulfilled, (state, action) => {
        const updatedProject = action.payload.data.project
        const index = state.projects.findIndex(p => p.id === updatedProject.id)
        if (index !== -1) {
          state.projects[index] = updatedProject
        }
        if (state.currentProject?.id === updatedProject.id) {
          state.currentProject = updatedProject
        }
      })
      // Delete project
      .addCase(deleteProject.fulfilled, (state, action) => {
        const projectId = action.payload
        state.projects = state.projects.filter(p => p.id !== projectId)
        if (state.currentProject?.id === projectId) {
          state.currentProject = null
        }
        state.pagination = state.pagination ? {
          ...state.pagination,
          totalItems: state.pagination.totalItems - 1
        } : null
      })
      // Add member
      .addCase(addProjectMember.fulfilled, (state, action) => {
        if (state.currentProject) {
          // Update member count or member list
        }
      })
  },
})

export const {
  clearError,
  clearCurrentProject,
  setFilters,
  clearFilters,
  updateProjectInList,
  removeProjectFromList,
} = projectSlice.actions

export default projectSlice.reducer