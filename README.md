# Project Management Dashboard

A modern, full-stack project management application built with React, Node.js, and PostgreSQL. This comprehensive dashboard provides advanced analytics, real-time collaboration, and enterprise-grade features for managing projects and teams.

## 🚀 Features

### **Project Management**
- **Multi-project Dashboard** - Overview of all projects with progress tracking
- **Kanban Boards** - Drag-and-drop task management with customizable columns
- **Task Management** - Create, assign, prioritize, and track tasks
- **Project Analytics** - Burndown charts, team performance, and productivity metrics
- **Real-time Updates** - Live collaboration with WebSocket integration

### **Team Collaboration**
- **User Management** - Role-based access control (Admin, Manager, Member, Viewer)
- **Team Members** - Invite, assign roles, and manage project memberships
- **Comments & Discussions** - Task-level comments and team communication
- **Activity Feed** - Real-time activity tracking and notifications
- **File Attachments** - Upload and manage task-related files

### **Advanced Analytics**
- **Dashboard Analytics** - Overall project and team performance
- **Project-specific Analytics** - Detailed project metrics and progress
- **Burndown Charts** - Sprint progress and velocity tracking
- **Productivity Reports** - Individual and team productivity insights
- **Time Tracking** - Built-in time tracking with detailed reports

### **Enterprise Features**
- **Organizations/Workspaces** - Multi-tenant organization management
- **Notifications** - Real-time in-app notifications
- **Search & Filtering** - Advanced search across projects, tasks, and users
- **Responsive Design** - Works seamlessly on desktop, tablet, and mobile
- **Dark/Light Theme** - Modern UI with theme switching

## 🛠 Technology Stack

### **Frontend**
- **React 18** with TypeScript
- **Redux Toolkit** for state management
- **Ant Design** for UI components
- **Recharts** for data visualization
- **Socket.io Client** for real-time features
- **React Router** for navigation
- **React Beautiful DnD** for drag-and-drop
- **Tailwind CSS** for styling
- **Vite** for build tooling

### **Backend**
- **Node.js** with Express.js
- **PostgreSQL** database
- **Socket.io** for real-time communication
- **JWT** authentication
- **bcrypt** for password hashing
- **Multer** for file uploads
- **Joi** for validation
- **Rate limiting** and security middleware

### **Database**
- **PostgreSQL** with optimized schema
- **UUID** primary keys
- **Indexed queries** for performance
- **Cascade relationships** for data integrity

## 📋 Prerequisites

- **Node.js** 16+ and npm
- **PostgreSQL** 12+
- **Git** for version control

## 🚀 Quick Start

### 1. Clone the Repository
```bash
git clone <repository-url>
cd project-management-dashboard
```

### 2. Install Dependencies
```bash
# Install root dependencies
npm install

# Install all dependencies (including client)
npm run setup
```

### 3. Database Setup
```bash
# Create PostgreSQL database
createdb project_management

# Run database schema
psql -d project_management -f database/schema.sql
```

### 4. Environment Configuration
```bash
# Copy environment template
cp .env.example .env

# Edit .env with your configuration
```

**Required Environment Variables:**
```env
# Database
DB_HOST=localhost
DB_PORT=5432
DB_NAME=project_management
DB_USER=your_db_user
DB_PASSWORD=your_db_password

# JWT
JWT_SECRET=your-super-secret-jwt-key
JWT_EXPIRES_IN=7d

# Server
PORT=5000
NODE_ENV=development

# Frontend URL (for CORS)
FRONTEND_URL=http://localhost:3000
```

### 5. Start Development Servers
```bash
# Start both backend and frontend
npm run dev

# Or start individually
npm run server:dev  # Backend only
npm run client:dev  # Frontend only
```

The application will be available at:
- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:5000
- **API Documentation**: http://localhost:5000/api-docs (if Swagger is configured)

## 📖 API Documentation

### **Authentication**
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - User login
- `GET /api/auth/me` - Get current user
- `POST /api/auth/refresh` - Refresh JWT token

### **Projects**
- `GET /api/projects` - List user projects
- `GET /api/projects/:id` - Get project details
- `POST /api/projects` - Create new project
- `PUT /api/projects/:id` - Update project
- `DELETE /api/projects/:id` - Delete project

### **Tasks**
- `GET /api/tasks/project/:projectId` - Get project tasks
- `POST /api/tasks` - Create new task
- `PUT /api/tasks/:id` - Update task
- `PUT /api/tasks/:id/move` - Move task (drag & drop)
- `DELETE /api/tasks/:id` - Delete task

### **Analytics**
- `GET /api/analytics/dashboard` - Dashboard overview
- `GET /api/analytics/project/:id` - Project analytics
- `GET /api/analytics/burndown/:id` - Burndown chart data
- `GET /api/analytics/productivity` - Productivity metrics

### **Users & Organizations**
- `GET /api/users` - List users (admin only)
- `POST /api/users/search` - Search users
- `GET /api/organizations` - User organizations
- `POST /api/organizations` - Create organization

## 🎯 Key Features Walkthrough

### **Dashboard**
The main dashboard provides:
- **Project Overview** - Recent projects with progress indicators
- **Task Statistics** - Assigned, completed, and overdue tasks
- **Activity Feed** - Real-time team activity
- **Status Distribution** - Visual breakdown of task statuses

### **Kanban Board**
Interactive Kanban board with:
- **Drag & Drop** - Intuitive task movement between columns
- **Real-time Updates** - See changes from team members instantly
- **Task Details** - Modal with full task information
- **Filtering** - Filter by assignee, priority, or status

### **Project Analytics**
Comprehensive analytics including:
- **Progress Tracking** - Completion percentages and timelines
- **Team Performance** - Individual and team metrics
- **Burndown Charts** - Sprint progress visualization
- **Time Tracking** - Hours worked and productivity insights

## 🔧 Development

### **Project Structure**
```
project-management-dashboard/
├── client/                 # React frontend
│   ├── src/
│   │   ├── components/     # Reusable components
│   │   ├── pages/         # Page components
│   │   ├── store/         # Redux store & slices
│   │   ├── services/      # API & socket services
│   │   ├── hooks/         # Custom hooks
│   │   ├── types/         # TypeScript definitions
│   │   └── utils/         # Utility functions
│   ├── public/            # Static assets
│   └── package.json
├── server/                # Express backend
│   ├── routes/           # API routes
│   ├── middleware/       # Express middleware
│   ├── config/           # Configuration files
│   └── index.js          # Server entry point
├── database/             # Database schema & migrations
├── shared/              # Shared utilities
└── package.json         # Root package config
```

### **Available Scripts**
```bash
# Development
npm run dev              # Start both servers
npm run server:dev       # Backend only
npm run client:dev       # Frontend only

# Building
npm run build            # Build frontend
npm run start            # Start production server

# Database
npm run db:reset         # Reset database
npm run db:migrate       # Run migrations

# Code Quality
npm run lint             # Run ESLint
npm run type-check       # TypeScript checking
```

### **Adding New Features**
1. **Backend**: Add route handlers in `server/routes/`
2. **Frontend**: Create components in `client/src/components/`
3. **State Management**: Add Redux slices in `client/src/store/slices/`
4. **Types**: Define TypeScript interfaces in `client/src/types/`
5. **API**: Update service layer in `client/src/services/api.ts`

## 🔒 Security

- **JWT Authentication** with secure token handling
- **Password Hashing** using bcrypt with salt rounds
- **Rate Limiting** to prevent API abuse
- **Input Validation** with Joi schema validation
- **CORS Configuration** for cross-origin requests
- **SQL Injection Protection** with parameterized queries
- **XSS Protection** with proper input sanitization

## 📊 Performance

- **Database Indexing** for optimized queries
- **Redis Caching** support (optional)
- **Code Splitting** in React for reduced bundle size
- **Lazy Loading** for improved page load times
- **WebSocket Connection** pooling for real-time features
- **Pagination** for large data sets

## 🚀 Deployment

### **Environment Setup**
```env
NODE_ENV=production
PORT=5000
DB_HOST=your_production_db_host
DB_NAME=your_production_db_name
JWT_SECRET=your_production_jwt_secret
```

### **Production Build**
```bash
# Build frontend
npm run build

# Start production server
npm start
```

### **Docker Deployment** (Optional)
```dockerfile
# Dockerfile example
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
RUN npm run build
EXPOSE 5000
CMD ["npm", "start"]
```

## 🧪 Testing

```bash
# Run backend tests
npm run test:server

# Run frontend tests  
npm run test:client

# Run all tests
npm test
```

## 📈 Monitoring

- **Health Check**: `GET /health`
- **API Metrics**: Built-in request logging
- **Database Monitoring**: Connection pool stats
- **Real-time Monitoring**: WebSocket connection status

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support

For support, email support@projectdashboard.com or create an issue in the repository.

## 🎉 Acknowledgments

- **Ant Design** for the excellent UI component library
- **React Beautiful DnD** for smooth drag-and-drop functionality
- **Recharts** for beautiful data visualization
- **Socket.io** for real-time communication capabilities
- **Express.js** for the robust backend framework

---

**Built with ❤️ by Matrix Agent**

*Empowering teams to manage projects more effectively with modern web technologies.*