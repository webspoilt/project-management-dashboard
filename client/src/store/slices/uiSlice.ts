import { createSlice, PayloadAction } from '@reduxjs/toolkit'

interface UIState {
  theme: 'light' | 'dark'
  sidebarCollapsed: boolean
  isMobile: boolean
  activeModal: string | null
  modalData: any
  isLoading: boolean
  globalLoading: boolean
  notifications: {
    id: string
    type: 'success' | 'error' | 'warning' | 'info'
    title: string
    message: string
    duration?: number
  }[]
  kanban: {
    draggedTaskId: string | null
    isDragging: boolean
  }
  search: {
    isOpen: boolean
    query: string
    results: any[]
    isLoading: boolean
  }
  userMenu: {
    isOpen: boolean
  }
  taskFilters: {
    assignee: string | null
    priority: string | null
    status: string | null
  }
}

const initialState: UIState = {
  theme: 'light',
  sidebarCollapsed: false,
  isMobile: window.innerWidth < 768,
  activeModal: null,
  modalData: null,
  isLoading: false,
  globalLoading: false,
  notifications: [],
  kanban: {
    draggedTaskId: null,
    isDragging: false,
  },
  search: {
    isOpen: false,
    query: '',
    results: [],
    isLoading: false,
  },
  userMenu: {
    isOpen: false,
  },
  taskFilters: {
    assignee: null,
    priority: null,
    status: null,
  },
}

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    setTheme: (state, action: PayloadAction<'light' | 'dark'>) => {
      state.theme = action.payload
    },
    toggleSidebar: (state) => {
      state.sidebarCollapsed = !state.sidebarCollapsed
    },
    setSidebarCollapsed: (state, action: PayloadAction<boolean>) => {
      state.sidebarCollapsed = action.payload
    },
    setIsMobile: (state, action: PayloadAction<boolean>) => {
      state.isMobile = action.payload
    },
    openModal: (state, action: PayloadAction<{ modal: string; data?: any }>) => {
      state.activeModal = action.payload.modal
      state.modalData = action.payload.data || null
    },
    closeModal: (state) => {
      state.activeModal = null
      state.modalData = null
    },
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.isLoading = action.payload
    },
    setGlobalLoading: (state, action: PayloadAction<boolean>) => {
      state.globalLoading = action.payload
    },
    addNotification: (state, action: PayloadAction<{
      type: 'success' | 'error' | 'warning' | 'info'
      title: string
      message: string
      duration?: number
    }>) => {
      const id = Date.now().toString()
      state.notifications.push({
        id,
        ...action.payload,
      })
    },
    removeNotification: (state, action: PayloadAction<string>) => {
      state.notifications = state.notifications.filter(n => n.id !== action.payload)
    },
    clearNotifications: (state) => {
      state.notifications = []
    },
    // Kanban specific
    setDraggedTask: (state, action: PayloadAction<string | null>) => {
      state.kanban.draggedTaskId = action.payload
      state.kanban.isDragging = !!action.payload
    },
    setIsDragging: (state, action: PayloadAction<boolean>) => {
      state.kanban.isDragging = action.payload
    },
    // Search
    setSearchOpen: (state, action: PayloadAction<boolean>) => {
      state.search.isOpen = action.payload
      if (!action.payload) {
        state.search.query = ''
        state.search.results = []
      }
    },
    setSearchQuery: (state, action: PayloadAction<string>) => {
      state.search.query = action.payload
    },
    setSearchResults: (state, action: PayloadAction<any[]>) => {
      state.search.results = action.payload
    },
    setSearchLoading: (state, action: PayloadAction<boolean>) => {
      state.search.isLoading = action.payload
    },
    clearSearch: (state) => {
      state.search.query = ''
      state.search.results = []
      state.search.isLoading = false
    },
    // User menu
    setUserMenuOpen: (state, action: PayloadAction<boolean>) => {
      state.userMenu.isOpen = action.payload
    },
    toggleUserMenu: (state) => {
      state.userMenu.isOpen = !state.userMenu.isOpen
    },
    // Task filters
    setTaskFilter: (state, action: PayloadAction<{
      key: 'assignee' | 'priority' | 'status'
      value: string | null
    }>) => {
      const { key, value } = action.payload
      state.taskFilters[key] = value
    },
    clearTaskFilters: (state) => {
      state.taskFilters = {
        assignee: null,
        priority: null,
        status: null,
      }
    },
    resetUIState: (state) => {
      // Reset only UI-specific state, not persisted settings
      state.activeModal = null
      state.modalData = null
      state.notifications = []
      state.search = {
        isOpen: false,
        query: '',
        results: [],
        isLoading: false,
      }
      state.userMenu = {
        isOpen: false,
      }
      state.kanban = {
        draggedTaskId: null,
        isDragging: false,
      }
    },
  },
})

export const {
  setTheme,
  toggleSidebar,
  setSidebarCollapsed,
  setIsMobile,
  openModal,
  closeModal,
  setLoading,
  setGlobalLoading,
  addNotification,
  removeNotification,
  clearNotifications,
  setDraggedTask,
  setIsDragging,
  setSearchOpen,
  setSearchQuery,
  setSearchResults,
  setSearchLoading,
  clearSearch,
  setUserMenuOpen,
  toggleUserMenu,
  setTaskFilter,
  clearTaskFilters,
  resetUIState,
} = uiSlice.actions

export default uiSlice.reducer