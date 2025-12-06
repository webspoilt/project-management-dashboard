import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import { analyticsApi } from '../../services/api'
import { Analytics, ProjectAnalytics, BurndownData, ProductivityData, TimeTrackingData } from '../../types'

interface AnalyticsState {
  dashboardData: Analytics | null
  projectAnalytics: { [projectId: string]: ProjectAnalytics }
  burndownData: { [projectId: string]: BurndownData }
  productivityData: ProductivityData | null
  timeTracking: TimeTrackingData | null
  isLoading: boolean
  error: string | null
}

const initialState: AnalyticsState = {
  dashboardData: null,
  projectAnalytics: {},
  burndownData: {},
  productivityData: null,
  timeTracking: null,
  isLoading: false,
  error: null,
}

// Async thunks
export const fetchDashboardAnalytics = createAsyncThunk(
  'analytics/fetchDashboard',
  async (_, { rejectWithValue }) => {
    try {
      const response = await analyticsApi.getDashboardAnalytics()
      return response.data
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.error || 'Failed to fetch dashboard analytics')
    }
  }
)

export const fetchProjectAnalytics = createAsyncThunk(
  'analytics/fetchProject',
  async (projectId: string, { rejectWithValue }) => {
    try {
      const response = await analyticsApi.getProjectAnalytics(projectId)
      return { projectId, data: response.data }
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.error || 'Failed to fetch project analytics')
    }
  }
)

export const fetchBurndownData = createAsyncThunk(
  'analytics/fetchBurndown',
  async ({ projectId, startDate, endDate }: { projectId: string; startDate?: string; endDate?: string }, { rejectWithValue }) => {
    try {
      const response = await analyticsApi.getBurndownData(projectId, { startDate, endDate })
      return { projectId, data: response.data }
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.error || 'Failed to fetch burndown data')
    }
  }
)

export const fetchProductivityData = createAsyncThunk(
  'analytics/fetchProductivity',
  async (timeframe: string = '30', { rejectWithValue }) => {
    try {
      const response = await analyticsApi.getProductivityData(timeframe)
      return response.data
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.error || 'Failed to fetch productivity data')
    }
  }
)

export const fetchTimeTrackingData = createAsyncThunk(
  'analytics/fetchTimeTracking',
  async ({ startDate, endDate }: { startDate?: string; endDate?: string }, { rejectWithValue }) => {
    try {
      const response = await analyticsApi.getTimeTrackingData({ startDate, endDate })
      return response.data
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.error || 'Failed to fetch time tracking data')
    }
  }
)

const analyticsSlice = createSlice({
  name: 'analytics',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null
    },
    clearProjectAnalytics: (state, action) => {
      const projectId = action.payload
      delete state.projectAnalytics[projectId]
      delete state.burndownData[projectId]
    },
  },
  extraReducers: (builder) => {
    builder
      // Dashboard analytics
      .addCase(fetchDashboardAnalytics.pending, (state) => {
        state.isLoading = true
        state.error = null
      })
      .addCase(fetchDashboardAnalytics.fulfilled, (state, action) => {
        state.isLoading = false
        state.dashboardData = action.payload.data
      })
      .addCase(fetchDashboardAnalytics.rejected, (state, action) => {
        state.isLoading = false
        state.error = action.payload as string
      })
      // Project analytics
      .addCase(fetchProjectAnalytics.pending, (state) => {
        state.isLoading = true
        state.error = null
      })
      .addCase(fetchProjectAnalytics.fulfilled, (state, action) => {
        state.isLoading = false
        const { projectId, data } = action.payload
        state.projectAnalytics[projectId] = data.data
      })
      .addCase(fetchProjectAnalytics.rejected, (state, action) => {
        state.isLoading = false
        state.error = action.payload as string
      })
      // Burndown data
      .addCase(fetchBurndownData.fulfilled, (state, action) => {
        const { projectId, data } = action.payload
        state.burndownData[projectId] = data.data
      })
      // Productivity data
      .addCase(fetchProductivityData.pending, (state) => {
        state.isLoading = true
        state.error = null
      })
      .addCase(fetchProductivityData.fulfilled, (state, action) => {
        state.isLoading = false
        state.productivityData = action.payload.data
      })
      .addCase(fetchProductivityData.rejected, (state, action) => {
        state.isLoading = false
        state.error = action.payload as string
      })
      // Time tracking data
      .addCase(fetchTimeTrackingData.pending, (state) => {
        state.isLoading = true
        state.error = null
      })
      .addCase(fetchTimeTrackingData.fulfilled, (state, action) => {
        state.isLoading = false
        state.timeTracking = action.payload.data
      })
      .addCase(fetchTimeTrackingData.rejected, (state, action) => {
        state.isLoading = false
        state.error = action.payload as string
      })
  },
})

export const { clearError, clearProjectAnalytics } = analyticsSlice.actions
export default analyticsSlice.reducer