import React, { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import {
  Card,
  Typography,
  Button,
  Spin,
  Empty,
  Tag,
  Avatar,
  Modal,
  Form,
  Input,
  Select,
  DatePicker,
  message,
  Tooltip,
} from 'antd'
import {
  ArrowLeftOutlined,
  PlusOutlined,
  UserOutlined,
  ClockCircleOutlined,
  MessageOutlined,
  PaperClipOutlined,
} from '@ant-design/icons'
import { DragDropContext, Droppable, Draggable, DropResult } from 'react-beautiful-dnd'
import { useAppDispatch, useAppSelector } from '../hooks/redux'
import { fetchTasks, createTask, moveTask, clearTasks } from '../store/slices/taskSlice'
import { fetchProject } from '../store/slices/projectSlice'
import { Task, TaskStatusColumn } from '../types'

const { Title, Text } = Typography
const { Option } = Select

const KanbanPage: React.FC = () => {
  const { id: projectId } = useParams<{ id: string }>()
  const dispatch = useAppDispatch()
  const { taskColumns, isLoading } = useAppSelector((state) => state.tasks)
  const { currentProject } = useAppSelector((state) => state.projects)
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [createForm] = Form.useForm()

  useEffect(() => {
    if (projectId) {
      dispatch(fetchProject(projectId))
      dispatch(fetchTasks({ projectId }))
    }

    return () => {
      dispatch(clearTasks())
    }
  }, [dispatch, projectId])

  const handleDragEnd = async (result: DropResult) => {
    const { destination, source, draggableId } = result

    if (!destination) return
    if (destination.droppableId === source.droppableId && destination.index === source.index) return

    try {
      await dispatch(moveTask({
        taskId: draggableId,
        newStatusId: destination.droppableId,
        newPosition: destination.index + 1,
      })).unwrap()
    } catch (error: any) {
      message.error(error || 'Failed to move task')
    }
  }

  const handleCreateTask = async (values: any) => {
    if (!projectId) return

    try {
      await dispatch(createTask({
        projectId,
        ...values,
        dueDate: values.dueDate?.format('YYYY-MM-DD'),
      })).unwrap()
      message.success('Task created successfully')
      setIsCreateModalOpen(false)
      createForm.resetFields()
      dispatch(fetchTasks({ projectId }))
    } catch (error: any) {
      message.error(error || 'Failed to create task')
    }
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

  if (isLoading && taskColumns.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Spin size="large" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link to={`/projects/${projectId}`}>
            <Button type="text" icon={<ArrowLeftOutlined />}>
              Back to Project
            </Button>
          </Link>
          <div>
            <Title level={2} className="!mb-0">
              {currentProject?.name || 'Project'} - Kanban Board
            </Title>
          </div>
        </div>
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={() => setIsCreateModalOpen(true)}
          className="bg-blue-600"
        >
          Add Task
        </Button>
      </div>

      {/* Kanban Board */}
      <DragDropContext onDragEnd={handleDragEnd}>
        <div className="flex gap-4 overflow-x-auto pb-4">
          {taskColumns.length > 0 ? (
            taskColumns.map((column: TaskStatusColumn) => (
              <div
                key={column.statusId}
                className="flex-shrink-0 w-80"
              >
                <div
                  className="rounded-lg p-3 mb-3"
                  style={{ backgroundColor: column.statusColor + '20' }}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: column.statusColor }}
                      />
                      <Text strong>{column.statusName}</Text>
                    </div>
                    <Tag>{column.tasks.length}</Tag>
                  </div>
                </div>

                <Droppable droppableId={column.statusId}>
                  {(provided, snapshot) => (
                    <div
                      ref={provided.innerRef}
                      {...provided.droppableProps}
                      className={`space-y-3 min-h-[500px] p-2 rounded-lg transition-colors ${
                        snapshot.isDraggingOver ? 'bg-blue-50' : 'bg-gray-50'
                      }`}
                    >
                      {column.tasks.map((task: Task, index: number) => (
                        <Draggable
                          key={task.id}
                          draggableId={task.id}
                          index={index}
                        >
                          {(provided, snapshot) => (
                            <Card
                              ref={provided.innerRef}
                              {...provided.draggableProps}
                              {...provided.dragHandleProps}
                              size="small"
                              className={`cursor-grab hover:shadow-md transition-shadow ${
                                snapshot.isDragging ? 'shadow-lg' : ''
                              }`}
                            >
                              <div className="space-y-3">
                                <div className="flex items-start justify-between gap-2">
                                  <Text strong className="flex-1">
                                    {task.title}
                                  </Text>
                                  <Tag
                                    color={getPriorityColor(task.priority)}
                                    className="m-0"
                                  >
                                    {task.priority}
                                  </Tag>
                                </div>

                                {task.description && (
                                  <Text className="text-gray-500 text-sm line-clamp-2">
                                    {task.description}
                                  </Text>
                                )}

                                <div className="flex items-center justify-between">
                                  <div className="flex items-center gap-2">
                                    {task.dueDate && (
                                      <Tooltip title="Due date">
                                        <div className="flex items-center gap-1 text-gray-500 text-xs">
                                          <ClockCircleOutlined />
                                          {new Date(task.dueDate).toLocaleDateString()}
                                        </div>
                                      </Tooltip>
                                    )}
                                    {task.commentCount > 0 && (
                                      <Tooltip title="Comments">
                                        <div className="flex items-center gap-1 text-gray-500 text-xs">
                                          <MessageOutlined />
                                          {task.commentCount}
                                        </div>
                                      </Tooltip>
                                    )}
                                    {task.attachmentCount > 0 && (
                                      <Tooltip title="Attachments">
                                        <div className="flex items-center gap-1 text-gray-500 text-xs">
                                          <PaperClipOutlined />
                                          {task.attachmentCount}
                                        </div>
                                      </Tooltip>
                                    )}
                                  </div>

                                  {task.assignee ? (
                                    <Tooltip title={task.assignee.name}>
                                      <Avatar
                                        size="small"
                                        src={task.assignee.avatarUrl}
                                        icon={<UserOutlined />}
                                      />
                                    </Tooltip>
                                  ) : (
                                    <Avatar size="small" icon={<UserOutlined />} />
                                  )}
                                </div>
                              </div>
                            </Card>
                          )}
                        </Draggable>
                      ))}
                      {provided.placeholder}
                    </div>
                  )}
                </Droppable>
              </div>
            ))
          ) : (
            <Empty description="No tasks yet. Create your first task!" className="w-full py-20" />
          )}
        </div>
      </DragDropContext>

      {/* Create Task Modal */}
      <Modal
        title="Create New Task"
        open={isCreateModalOpen}
        onCancel={() => {
          setIsCreateModalOpen(false)
          createForm.resetFields()
        }}
        footer={null}
        width={500}
      >
        <Form
          form={createForm}
          layout="vertical"
          onFinish={handleCreateTask}
          initialValues={{ priority: 'medium' }}
        >
          <Form.Item
            name="title"
            label="Task Title"
            rules={[{ required: true, message: 'Please enter task title' }]}
          >
            <Input placeholder="Enter task title" />
          </Form.Item>

          <Form.Item name="description" label="Description">
            <Input.TextArea rows={3} placeholder="Enter task description" />
          </Form.Item>

          <Form.Item name="priority" label="Priority">
            <Select>
              <Option value="low">Low</Option>
              <Option value="medium">Medium</Option>
              <Option value="high">High</Option>
              <Option value="urgent">Urgent</Option>
            </Select>
          </Form.Item>

          <Form.Item name="dueDate" label="Due Date">
            <DatePicker className="w-full" />
          </Form.Item>

          <Form.Item name="estimatedHours" label="Estimated Hours">
            <Input type="number" placeholder="e.g., 4" min={0} max={1000} />
          </Form.Item>

          <Form.Item className="mb-0 text-right">
            <Button onClick={() => setIsCreateModalOpen(false)} className="mr-2">
              Cancel
            </Button>
            <Button type="primary" htmlType="submit">
              Create Task
            </Button>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}

export default KanbanPage
