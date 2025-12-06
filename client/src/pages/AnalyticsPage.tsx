import React, { useEffect, useState } from 'react'
import { Card, Row, Col, Typography, Spin, Empty, Select, DatePicker, Statistic } from 'antd'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
} from 'recharts'
import {
  CheckCircleOutlined,
  ClockCircleOutlined,
  ProjectOutlined,
  RiseOutlined,
} from '@ant-design/icons'
import { useAppDispatch, useAppSelector } from '../hooks/redux'
import { fetchProductivityData, fetchDashboardAnalytics } from '../store/slices/analyticsSlice'

const { Title, Text } = Typography
const { RangePicker } = DatePicker

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8']

const AnalyticsPage: React.FC = () => {
  const dispatch = useAppDispatch()
  const { dashboardData, productivityData, isLoading, error } = useAppSelector((state) => state.analytics)
  const [timeframe, setTimeframe] = useState('7')

  useEffect(() => {
    dispatch(fetchDashboardAnalytics())
    dispatch(fetchProductivityData(timeframe))
  }, [dispatch, timeframe])

  if (isLoading && !dashboardData) {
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
  const dailyData = productivityData?.dailyData || []
  const topProjects = productivityData?.topProjects || []

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <Title level={2} className="!mb-1">Analytics</Title>
          <Text className="text-gray-500">Track your productivity and project progress</Text>
        </div>
        <div className="flex items-center gap-4">
          <Select
            value={timeframe}
            onChange={setTimeframe}
            className="w-40"
            options={[
              { value: '7', label: 'Last 7 days' },
              { value: '14', label: 'Last 14 days' },
              { value: '30', label: 'Last 30 days' },
              { value: '90', label: 'Last 90 days' },
            ]}
          />
        </div>
      </div>

      {/* Summary Stats */}
      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} lg={6}>
          <Card className="border-0 shadow-sm">
            <Statistic
              title="Total Projects"
              value={stats.totalProjects}
              prefix={<ProjectOutlined className="text-blue-500" />}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card className="border-0 shadow-sm">
            <Statistic
              title="Assigned Tasks"
              value={stats.assignedTasks}
              prefix={<ClockCircleOutlined className="text-yellow-500" />}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card className="border-0 shadow-sm">
            <Statistic
              title="Completed Tasks"
              value={stats.completedTasks}
              prefix={<CheckCircleOutlined className="text-green-500" />}
              valueStyle={{ color: '#52c41a' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card className="border-0 shadow-sm">
            <Statistic
              title="Hours Worked"
              value={stats.totalHoursWorked}
              precision={1}
              prefix={<RiseOutlined className="text-purple-500" />}
              suffix="hrs"
            />
          </Card>
        </Col>
      </Row>

      {/* Charts Row */}
      <Row gutter={[16, 16]}>
        {/* Productivity Chart */}
        <Col xs={24} lg={16}>
          <Card title="Daily Productivity" className="border-0 shadow-sm">
            {dailyData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={dailyData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis
                    dataKey="date"
                    tickFormatter={(value) => new Date(value).toLocaleDateString('en-US', { weekday: 'short' })}
                  />
                  <YAxis yAxisId="left" orientation="left" />
                  <YAxis yAxisId="right" orientation="right" />
                  <Tooltip
                    labelFormatter={(value) => new Date(value).toLocaleDateString()}
                  />
                  <Legend />
                  <Bar yAxisId="left" dataKey="tasksCompleted" fill="#8884d8" name="Tasks Completed" />
                  <Bar yAxisId="right" dataKey="hoursWorked" fill="#82ca9d" name="Hours Worked" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <Empty description="No productivity data available" />
            )}
          </Card>
        </Col>

        {/* Task Status Distribution */}
        <Col xs={24} lg={8}>
          <Card title="Task Distribution" className="border-0 shadow-sm">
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
                  >
                    {statusDistribution.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color || COLORS[index % COLORS.length]} />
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
      </Row>

      {/* Top Projects */}
      <Row gutter={[16, 16]}>
        <Col xs={24} lg={12}>
          <Card title="Top Projects by Tasks Completed" className="border-0 shadow-sm">
            {topProjects.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={topProjects} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" />
                  <YAxis dataKey="name" type="category" width={150} />
                  <Tooltip />
                  <Bar dataKey="tasksCompleted" fill="#8884d8" name="Tasks Completed" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <Empty description="No project data available" />
            )}
          </Card>
        </Col>

        <Col xs={24} lg={12}>
          <Card title="Top Projects by Hours" className="border-0 shadow-sm">
            {topProjects.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={topProjects} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" />
                  <YAxis dataKey="name" type="category" width={150} />
                  <Tooltip />
                  <Bar dataKey="totalHours" fill="#82ca9d" name="Hours Worked" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <Empty description="No project data available" />
            )}
          </Card>
        </Col>
      </Row>
    </div>
  )
}

export default AnalyticsPage
