export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  fullName: string;
  avatarUrl?: string;
  role: 'admin' | 'manager' | 'member';
  status: 'active' | 'inactive';
  timezone?: string;
  createdAt: string;
  lastLoginAt?: string;
}

export interface Organization {
  id: string;
  name: string;
  description?: string;
  logoUrl?: string;
  userRole: 'owner' | 'admin' | 'member';
  membershipStatus: 'active' | 'invited' | 'inactive';
  projectCount: number;
  memberCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface Project {
  id: string;
  name: string;
  description?: string;
  status: 'active' | 'completed' | 'archived' | 'paused';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  startDate?: string;
  dueDate?: string;
  budget?: number;
  createdByName: string;
  userRole: 'owner' | 'manager' | 'member' | 'viewer';
  progress: number;
  totalTasks: number;
  completedTasks: number;
  memberCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface Task {
  id: string;
  title: string;
  description?: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  dueDate?: string;
  estimatedHours?: number;
  actualHours?: number;
  position: number;
  createdAt: string;
  updatedAt: string;
  status: {
    id: string;
    name: string;
    color: string;
  };
  project: {
    id: string;
    name: string;
  };
  assignee?: {
    id: string;
    name: string;
    email: string;
    avatarUrl?: string;
  };
  creator: {
    id: string;
    name: string;
  };
  comments: TaskComment[];
  attachments: TaskAttachment[];
  commentCount: number;
  attachmentCount: number;
}

export interface TaskComment {
  id: string;
  content: string;
  createdAt: string;
  updatedAt: string;
  author: {
    name: string;
    avatarUrl?: string;
  };
}

export interface TaskAttachment {
  id: string;
  fileName: string;
  filePath: string;
  fileSize: number;
  fileType: string;
  createdAt: string;
}

export interface TaskStatus {
  id: string;
  name: string;
  color: string;
  orderPosition: number;
  tasks: Task[];
}

export interface ProjectMember {
  id: string;
  firstName: string;
  lastName: string;
  fullName: string;
  email?: string;
  avatarUrl?: string;
  role: 'owner' | 'manager' | 'member' | 'viewer';
  status?: string;
  joinedAt?: string;
  invitedAt?: string;
}

export interface TaskStatusColumn {
  statusId: string;
  statusName: string;
  statusColor: string;
  orderPosition: number;
  tasks: Task[];
}

export interface Analytics {
  stats: {
    totalProjects: number;
    assignedTasks: number;
    completedTasks: number;
    overdueTasks: number;
    totalHoursWorked: number;
  };
  recentProjects: Project[];
  statusDistribution: Array<{
    status: string;
    color: string;
    count: number;
  }>;
  recentActivity: Array<{
    id: string;
    action: string;
    description: string;
    projectName: string;
    userName: string;
    createdAt: string;
  }>;
}

export interface ProjectAnalytics {
  overview: {
    id: string;
    name: string;
    status: string;
    priority: string;
    startDate?: string;
    dueDate?: string;
    createdAt: string;
    updatedAt: string;
    progress: number;
    totalTasks: number;
    completedTasks: number;
    teamSize: number;
    totalHours: number;
    daysRemaining?: number;
  };
  statusBreakdown: Array<{
    id: string;
    name: string;
    color: string;
    orderPosition: number;
    count: number;
    percentage: number;
  }>;
  teamPerformance: Array<{
    id: string;
    firstName: string;
    lastName: string;
    fullName: string;
    avatarUrl?: string;
    assignedTasks: number;
    completedTasks: number;
    totalHours: number;
  }>;
  priorityDistribution: Array<{
    priority: string;
    count: number;
  }>;
  weeklyActivity: Array<{
    date: string;
    activities: number;
  }>;
}

export interface BurndownData {
  projectId: string;
  startDate: string;
  endDate: string;
  totalTasks: number;
  burndownData: Array<{
    date: string;
    remainingTasks: number;
    idealRemaining: number;
  }>;
}

export interface ProductivityData {
  timeframe: number;
  dailyData: Array<{
    date: string;
    tasksCompleted: number;
    hoursWorked: number;
  }>;
  currentWeek: {
    tasksCompleted: number;
    hoursWorked: number;
  };
  topProjects: Array<{
    id: string;
    name: string;
    tasksCompleted: number;
    totalHours: number;
  }>;
}

export interface TimeTrackingData {
  dateRange: {
    startDate: string;
    endDate: string;
  };
  summary: {
    totalEntries: number;
    totalMinutes: number;
    totalHours: number;
    averageSessionLength: number;
  };
  timeEntries: Array<{
    id: string;
    description?: string;
    startTime: string;
    endTime: string;
    durationMinutes: number;
    taskTitle: string;
    projectName: string;
  }>;
  timeByProject: Array<{
    id: string;
    name: string;
    totalMinutes: number;
    totalHours: number;
    entryCount: number;
  }>;
}

export interface Notification {
  id: string;
  title: string;
  message: string;
  type: string;
  isRead: boolean;
  actionUrl?: string;
  createdAt: string;
}

export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

export interface PaginatedResponse<T> {
  success: boolean;
  data: {
    items: T[];
    pagination: {
      currentPage: number;
      totalPages: number;
      totalItems: number;
      itemsPerPage: number;
    };
  };
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
}

export interface CreateProjectRequest {
  name: string;
  description?: string;
  status?: 'active' | 'completed' | 'archived' | 'paused';
  priority?: 'low' | 'medium' | 'high' | 'urgent';
  startDate?: string;
  dueDate?: string;
  budget?: number;
  organizationId?: string;
}

export interface CreateTaskRequest {
  projectId: string;
  title: string;
  description?: string;
  priority?: 'low' | 'medium' | 'high' | 'urgent';
  assignedTo?: string;
  statusId?: string;
  dueDate?: string;
  estimatedHours?: number;
}

export interface UpdateTaskRequest {
  title?: string;
  description?: string;
  priority?: 'low' | 'medium' | 'high' | 'urgent';
  assignedTo?: string;
  dueDate?: string;
  estimatedHours?: number;
}

export interface MoveTaskRequest {
  newStatusId: string;
  newPosition: number;
}

export interface AddCommentRequest {
  content: string;
}

export interface SearchUsersRequest {
  query: string;
  limit?: number;
}