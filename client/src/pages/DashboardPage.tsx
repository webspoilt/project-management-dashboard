import React, { useEffect } from 'react'
import { Card, Row, Col, Statistic, Typography, List, Tag, Progress, Spin, Empty } from 'antd'
import {
  ProjectOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  ExclamationCircleOutlined,
  RiseOutlined,
} from '@ant-design/icons'
import { useAppDispatch, useAppSelector } from '../hooks/redux'
import { fetchDashboardAnalytics } from '../store/slices/analyticsSlice'
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts'

const { Title, Text } = Typography

const DashboardPage: React.FC = () => {
  const dispatch = useAppDispatch()
  const { dashboardData, isLoading, error } = useAppSelector((state) => state.analytics)
  const { user } = useAppSelector((state) => state.auth)

  useEffect(() => {
    dispatch(fetchDashboardAnalytics())
  }, [dispatch])

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Spin size="large" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Empty description={error} />
      </div>
    )
  }

  const stats = dashboardData?.stats || {
    totalProjects: 0,
    assignedTasks: 0,
    completedTasks: 0,
    overdueTasks: 0,
    totalHoursWorked: 0,
  }

  const statusDistribution = dashboardData?.statusDistribution || []
  const recentActivity = dashboardData?.recentActivity || []
  const recentProjects = dashboardData?.recentProjects || []

  const statCards = [
    {
      title: 'Total Projects',
      value: stats.totalProjects,
      icon: <ProjectOutlined className="text-2xl text-blue-500" />,
      color: 'bg-blue-50',
    },
    {
      title: 'Assigned Tasks',
      value: stats.assignedTasks,
      icon: <ClockCircleOutlined className="text-2xl text-yellow-500" />,
      color: 'bg-yellow-50',
    },
    {
      title: 'Completed Tasks',
      value: stats.completedTasks,
      icon: <CheckCircleOutlined className="text-2xl text-green-500" />,
      color: 'bg-green-50',
    },
    {
      title: 'Overdue Tasks',
      value: stats.overdueTasks,
      icon: <ExclamationCircleOutlined className="text-2xl text-red-500" />,
      color: 'bg-red-50',
    },
  ]

  const priorityColors: Record<string, string> = {
    low: 'green',
    medium: 'blue',
    high: 'orange',
    urgent: 'red',
  }

  const statusColors: Record<string, string> = {
    active: 'blue',
    completed: 'green',
    archived: 'default',
    paused: 'orange',
  }

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <div className="flex items-center justify-between">
        <div>
          <Title level={2} className="!mb-1">
            Welcome back, {user?.firstName || 'User'}!
          </Title>
          <Text className="text-gray-500">
            Here's what's happening with your projects today.
          </Text>
        </div>
        <div className="flex items-center gap-2 text-green-600">
          <RiseOutlined />
          <Text className="text-green-600 font-medium">
            {stats.totalHoursWorked.toFixed(1)} hours this week
          </Text>
        </div>
      </div>

      {/* Stats Cards */}
      <Row gutter={[16, 16]}>
        {statCards.map((stat, index) => (
          <Col xs={24} sm={12} lg={6} key={index}>
            <Card className="border-0 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-center gap-4">
                <div className={`p-3 rounded-lg ${stat.color}`}>
                  {stat.icon}
                </div>
                <Statistic
                  title={<span className="text-gray-500">{stat.title}</span>}
                  value={stat.value}
                  className="!mb-0"
                />
              </div>
            </Card>
          </Col>
        ))}
      </Row>

      {/* Charts and Recent Activity */}
      <Row gutter={[16, 16]}>
        {/* Task Status Distribution */}
        <Col xs={24} lg={12}>
          <Card
            title="Task Status Distribution"
            className="border-0 shadow-sm h-full"
          >
            {statusDistribution.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={statusDistribution}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={100}
                    paddingAngle={5}
                    dataKey="count"
                    nameKey="status"
                    label={({ status, count }) => `${status}: ${count}`}
                  >
                    {statusDistribution.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <Empty description="No task data available" />
            )}
          </Card>
        </Col>

        {/* Recent Activity */}
        <Col xs={24} lg={12}>
          <Card
            title="Recent Activity"
            className="border-0 shadow-sm h-full"
          >
            {recentActivity.length > 0 ? (
              <List
                size="small"
                dataSource={recentActivity.slice(0, 5)}
                renderItem={(item) => (
                  <List.Item className="border-b last:border-b-0">
                    <div className="flex flex-col w-full">
                      <div className="flex items-center justify-between">
                        <Text strong>{item.userName}</Text>
                        <Text className="text-gray-400 text-xs">
                          {new Date(item.createdAt).toLocaleDateString()}
                        </Text>
                      </div>
                      <Text className="text-gray-600 text-sm">
                        {item.description}
                      </Text>
                      <Tag color="blue" className="mt-1 w-fit">
                        {item.projectName}
                      </Tag>
                    </div>
                  </List.Item>
                )}
              />
            ) : (
              <Empty description="No recent activity" />
            )}
          </Card>
        </Col>
      </Row>

      {/* Recent Projects */}
      <Card
        title="Recent Projects"
        className="border-0 shadow-sm"
      >
        {recentProjects.length > 0 ? (
          <List
            grid={{ gutter: 16, xs: 1, sm: 2, lg: 3 }}
            dataSource={recentProjects.slice(0, 6)}
            renderItem={(project) => (
              <List.Item>
                <Card size="small" className="hover:shadow-md transition-shadow">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <Text strong className="text-base truncate flex-1">
                        {project.name}
                      </Text>
                      <Tag color={statusColors[project.status] || 'default'}>
                        {project.status}
                      </Tag>
                    </div>
                    <Progress
                      percent={project.progress}
                      size="small"
                      status={project.progress === 100 ? 'success' : 'active'}
                    />
                    <div className="flex items-center justify-between text-gray-500 text-xs">
                      <span>{project.completedTasks}/{project.totalTasks} tasks</span>
                      <Tag color={priorityColors[project.priority] || 'default'} className="m-0">
                        {project.priority}
                      </Tag>
                    </div>
                  </div>
                </Card>
              </List.Item>
            )}
          />
        ) : (
          <Empty description="No projects yet" />
        )}
      </Card>
    </div>
  )
}

export default DashboardPage
