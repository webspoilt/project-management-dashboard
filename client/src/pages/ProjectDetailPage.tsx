import React, { useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import {
  Card,
  Row,
  Col,
  Typography,
  Tag,
  Progress,
  Spin,
  Empty,
  Button,
  Avatar,
  Descriptions,
  List,
  Statistic,
} from 'antd'
import {
  ArrowLeftOutlined,
  ProjectOutlined,
  TeamOutlined,
  CalendarOutlined,
  ClockCircleOutlined,
} from '@ant-design/icons'
import { useAppDispatch, useAppSelector } from '../hooks/redux'
import { fetchProject, clearCurrentProject } from '../store/slices/projectSlice'

const { Title, Text, Paragraph } = Typography

const ProjectDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>()
  const dispatch = useAppDispatch()
  const { currentProject, isLoading, error } = useAppSelector((state) => state.projects)

  useEffect(() => {
    if (id) {
      dispatch(fetchProject(id))
    }

    return () => {
      dispatch(clearCurrentProject())
    }
  }, [dispatch, id])

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Spin size="large" />
      </div>
    )
  }

  if (error || !currentProject) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Empty description={error || 'Project not found'} />
      </div>
    )
  }

  const project = currentProject

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      active: 'blue',
      completed: 'green',
      archived: 'default',
      paused: 'orange',
    }
    return colors[status] || 'default'
  }

  const getPriorityColor = (priority: string) => {
    const colors: Record<string, string> = {
      low: 'green',
      medium: 'blue',
      high: 'orange',
      urgent: 'red',
    }
    return colors[priority] || 'default'
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link to="/projects">
          <Button type="text" icon={<ArrowLeftOutlined />}>
            Back to Projects
          </Button>
        </Link>
      </div>

      {/* Project Header */}
      <Card className="border-0 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="bg-blue-100 p-4 rounded-lg">
              <ProjectOutlined className="text-2xl text-blue-600" />
            </div>
            <div>
              <Title level={2} className="!mb-1">{project.name}</Title>
              <div className="flex items-center gap-2">
                <Tag color={getStatusColor(project.status)}>{project.status.toUpperCase()}</Tag>
                <Tag color={getPriorityColor(project.priority)}>{project.priority.toUpperCase()}</Tag>
              </div>
            </div>
          </div>
          <div className="flex gap-2">
            <Link to={`/projects/${id}/kanban`}>
              <Button type="primary" className="bg-blue-600">
                Open Kanban Board
              </Button>
            </Link>
          </div>
        </div>

        {project.description && (
          <Paragraph className="mt-4 text-gray-600">{project.description}</Paragraph>
        )}
      </Card>

      {/* Stats Cards */}
      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} lg={6}>
          <Card className="border-0 shadow-sm text-center">
            <Statistic
              title="Progress"
              value={project.progress}
              suffix="%"
              valueStyle={{ color: project.progress === 100 ? '#52c41a' : '#1890ff' }}
            />
            <Progress
              percent={project.progress}
              size="small"
              showInfo={false}
              status={project.progress === 100 ? 'success' : 'active'}
              className="mt-2"
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card className="border-0 shadow-sm text-center">
            <Statistic
              title="Total Tasks"
              value={project.totalTasks}
              prefix={<ClockCircleOutlined />}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card className="border-0 shadow-sm text-center">
            <Statistic
              title="Completed"
              value={project.completedTasks}
              valueStyle={{ color: '#52c41a' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card className="border-0 shadow-sm text-center">
            <Statistic
              title="Team Members"
              value={project.memberCount}
              prefix={<TeamOutlined />}
            />
          </Card>
        </Col>
      </Row>

      {/* Project Details and Team */}
      <Row gutter={[16, 16]}>
        <Col xs={24} lg={12}>
          <Card title="Project Details" className="border-0 shadow-sm h-full">
            <Descriptions column={1} size="small">
              <Descriptions.Item label="Created By">
                {project.createdByName}
              </Descriptions.Item>
              <Descriptions.Item label="Your Role">
                <Tag color="blue">{project.userRole}</Tag>
              </Descriptions.Item>
              <Descriptions.Item label="Start Date">
                {project.startDate ? new Date(project.startDate).toLocaleDateString() : 'Not set'}
              </Descriptions.Item>
              <Descriptions.Item label="Due Date">
                {project.dueDate ? new Date(project.dueDate).toLocaleDateString() : 'Not set'}
              </Descriptions.Item>
              <Descriptions.Item label="Created">
                {new Date(project.createdAt).toLocaleDateString()}
              </Descriptions.Item>
              <Descriptions.Item label="Last Updated">
                {new Date(project.updatedAt).toLocaleDateString()}
              </Descriptions.Item>
              {project.budget && (
                <Descriptions.Item label="Budget">
                  ${project.budget.toLocaleString()}
                </Descriptions.Item>
              )}
            </Descriptions>
          </Card>
        </Col>

        <Col xs={24} lg={12}>
          <Card title="Quick Actions" className="border-0 shadow-sm h-full">
            <div className="grid grid-cols-2 gap-4">
              <Link to={`/projects/${id}/kanban`}>
                <Button block size="large" className="h-auto py-4">
                  <div className="flex flex-col items-center">
                    <ProjectOutlined className="text-2xl mb-1" />
                    <span>Kanban Board</span>
                  </div>
                </Button>
              </Link>
              <Link to="/analytics">
                <Button block size="large" className="h-auto py-4">
                  <div className="flex flex-col items-center">
                    <CalendarOutlined className="text-2xl mb-1" />
                    <span>Analytics</span>
                  </div>
                </Button>
              </Link>
            </div>
          </Card>
        </Col>
      </Row>
    </div>
  )
}

export default ProjectDetailPage
