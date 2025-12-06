import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Card,
  Table,
  Button,
  Input,
  Select,
  Tag,
  Progress,
  Typography,
  Space,
  Dropdown,
  Modal,
  Form,
  DatePicker,
  message,
  Empty,
} from 'antd'
import {
  PlusOutlined,
  SearchOutlined,
  MoreOutlined,
  EyeOutlined,
  EditOutlined,
  DeleteOutlined,
  ProjectOutlined,
} from '@ant-design/icons'
import { useAppDispatch, useAppSelector } from '../hooks/redux'
import { fetchProjects, createProject, deleteProject, setFilters } from '../store/slices/projectSlice'
import { Project, CreateProjectRequest } from '../types'
import type { ColumnsType } from 'antd/es/table'
import type { MenuProps } from 'antd'

const { Title, Text } = Typography
const { Option } = Select

const ProjectsPage: React.FC = () => {
  const dispatch = useAppDispatch()
  const { projects, isLoading, pagination, filters } = useAppSelector((state) => state.projects)
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [createForm] = Form.useForm()
  const [searchValue, setSearchValue] = useState('')

  useEffect(() => {
    dispatch(fetchProjects({ ...filters, page: 1 }))
  }, [dispatch, filters])

  const handleSearch = (value: string) => {
    setSearchValue(value)
    dispatch(setFilters({ search: value }))
  }

  const handleStatusFilter = (value: string) => {
    dispatch(setFilters({ status: value || undefined }))
  }

  const handleCreateProject = async (values: CreateProjectRequest) => {
    try {
      await dispatch(createProject(values)).unwrap()
      message.success('Project created successfully')
      setIsCreateModalOpen(false)
      createForm.resetFields()
    } catch (error: any) {
      message.error(error || 'Failed to create project')
    }
  }

  const handleDeleteProject = async (projectId: string) => {
    Modal.confirm({
      title: 'Delete Project',
      content: 'Are you sure you want to delete this project? This action cannot be undone.',
      okText: 'Delete',
      okType: 'danger',
      onOk: async () => {
        try {
          await dispatch(deleteProject(projectId)).unwrap()
          message.success('Project deleted successfully')
        } catch (error: any) {
          message.error(error || 'Failed to delete project')
        }
      },
    })
  }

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

  const getActionItems = (record: Project): MenuProps['items'] => [
    {
      key: 'view',
      label: <Link to={`/projects/${record.id}`}>View Details</Link>,
      icon: <EyeOutlined />,
    },
    {
      key: 'kanban',
      label: <Link to={`/projects/${record.id}/kanban`}>Kanban Board</Link>,
      icon: <ProjectOutlined />,
    },
    { type: 'divider' },
    {
      key: 'delete',
      label: 'Delete',
      icon: <DeleteOutlined />,
      danger: true,
      onClick: () => handleDeleteProject(record.id),
    },
  ]

  const columns: ColumnsType<Project> = [
    {
      title: 'Project Name',
      dataIndex: 'name',
      key: 'name',
      render: (name: string, record: Project) => (
        <Link to={`/projects/${record.id}`} className="font-medium text-blue-600 hover:text-blue-800">
          {name}
        </Link>
      ),
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => (
        <Tag color={getStatusColor(status)}>{status.toUpperCase()}</Tag>
      ),
    },
    {
      title: 'Priority',
      dataIndex: 'priority',
      key: 'priority',
      render: (priority: string) => (
        <Tag color={getPriorityColor(priority)}>{priority.toUpperCase()}</Tag>
      ),
    },
    {
      title: 'Progress',
      dataIndex: 'progress',
      key: 'progress',
      render: (progress: number) => (
        <Progress percent={progress} size="small" status={progress === 100 ? 'success' : 'active'} />
      ),
    },
    {
      title: 'Tasks',
      key: 'tasks',
      render: (_, record: Project) => (
        <Text>{record.completedTasks}/{record.totalTasks}</Text>
      ),
    },
    {
      title: 'Members',
      dataIndex: 'memberCount',
      key: 'memberCount',
    },
    {
      title: 'Due Date',
      dataIndex: 'dueDate',
      key: 'dueDate',
      render: (date: string) => date ? new Date(date).toLocaleDateString() : '-',
    },
    {
      title: '',
      key: 'actions',
      width: 50,
      render: (_, record: Project) => (
        <Dropdown menu={{ items: getActionItems(record) }} trigger={['click']}>
          <Button type="text" icon={<MoreOutlined />} />
        </Dropdown>
      ),
    },
  ]

  const handleTableChange = (paginationConfig: any) => {
    dispatch(fetchProjects({ ...filters, page: paginationConfig.current }))
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <Title level={2} className="!mb-1">Projects</Title>
          <Text className="text-gray-500">Manage and track all your projects</Text>
        </div>
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={() => setIsCreateModalOpen(true)}
          className="bg-blue-600"
        >
          New Project
        </Button>
      </div>

      {/* Filters */}
      <Card className="border-0 shadow-sm">
        <div className="flex flex-wrap gap-4">
          <Input
            placeholder="Search projects..."
            prefix={<SearchOutlined className="text-gray-400" />}
            value={searchValue}
            onChange={(e) => handleSearch(e.target.value)}
            className="w-64"
            allowClear
          />
          <Select
            placeholder="Filter by status"
            allowClear
            className="w-40"
            onChange={handleStatusFilter}
          >
            <Option value="active">Active</Option>
            <Option value="completed">Completed</Option>
            <Option value="paused">Paused</Option>
            <Option value="archived">Archived</Option>
          </Select>
        </div>
      </Card>

      {/* Projects Table */}
      <Card className="border-0 shadow-sm">
        <Table
          columns={columns}
          dataSource={projects}
          rowKey="id"
          loading={isLoading}
          onChange={handleTableChange}
          pagination={
            pagination
              ? {
                  current: pagination.currentPage,
                  pageSize: pagination.itemsPerPage,
                  total: pagination.totalItems,
                  showSizeChanger: false,
                  showTotal: (total) => `Total ${total} projects`,
                }
              : false
          }
          locale={{
            emptyText: <Empty description="No projects found" />,
          }}
        />
      </Card>

      {/* Create Project Modal */}
      <Modal
        title="Create New Project"
        open={isCreateModalOpen}
        onCancel={() => {
          setIsCreateModalOpen(false)
          createForm.resetFields()
        }}
        footer={null}
        width={600}
      >
        <Form
          form={createForm}
          layout="vertical"
          onFinish={handleCreateProject}
          initialValues={{ status: 'active', priority: 'medium' }}
        >
          <Form.Item
            name="name"
            label="Project Name"
            rules={[{ required: true, message: 'Please enter project name' }]}
          >
            <Input placeholder="Enter project name" />
          </Form.Item>

          <Form.Item name="description" label="Description">
            <Input.TextArea rows={3} placeholder="Enter project description" />
          </Form.Item>

          <Space className="w-full" size="large">
            <Form.Item name="status" label="Status" className="flex-1">
              <Select>
                <Option value="active">Active</Option>
                <Option value="paused">Paused</Option>
              </Select>
            </Form.Item>

            <Form.Item name="priority" label="Priority" className="flex-1">
              <Select>
                <Option value="low">Low</Option>
                <Option value="medium">Medium</Option>
                <Option value="high">High</Option>
                <Option value="urgent">Urgent</Option>
              </Select>
            </Form.Item>
          </Space>

          <Space className="w-full" size="large">
            <Form.Item name="startDate" label="Start Date" className="flex-1">
              <DatePicker className="w-full" />
            </Form.Item>

            <Form.Item name="dueDate" label="Due Date" className="flex-1">
              <DatePicker className="w-full" />
            </Form.Item>
          </Space>

          <Form.Item className="mb-0 text-right">
            <Space>
              <Button onClick={() => setIsCreateModalOpen(false)}>Cancel</Button>
              <Button type="primary" htmlType="submit" loading={isLoading}>
                Create Project
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}

export default ProjectsPage
