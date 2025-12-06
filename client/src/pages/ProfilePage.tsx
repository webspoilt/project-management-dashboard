import React, { useState } from 'react'
import {
  Card,
  Row,
  Col,
  Typography,
  Form,
  Input,
  Button,
  Avatar,
  Divider,
  message,
  Select,
  Tabs,
} from 'antd'
import { UserOutlined, LockOutlined, SettingOutlined } from '@ant-design/icons'
import { useAppDispatch, useAppSelector } from '../hooks/redux'
import { userApi } from '../services/api'

const { Title, Text } = Typography
const { Option } = Select

const ProfilePage: React.FC = () => {
  const { user } = useAppSelector((state) => state.auth)
  const [isUpdating, setIsUpdating] = useState(false)
  const [isChangingPassword, setIsChangingPassword] = useState(false)
  const [profileForm] = Form.useForm()
  const [passwordForm] = Form.useForm()

  const handleUpdateProfile = async (values: any) => {
    if (!user) return

    setIsUpdating(true)
    try {
      await userApi.updateUser(user.id, values)
      message.success('Profile updated successfully')
    } catch (error: any) {
      message.error(error.response?.data?.error || 'Failed to update profile')
    } finally {
      setIsUpdating(false)
    }
  }

  const handleChangePassword = async (values: any) => {
    if (!user) return

    setIsChangingPassword(true)
    try {
      await userApi.changePassword(user.id, {
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      })
      message.success('Password changed successfully')
      passwordForm.resetFields()
    } catch (error: any) {
      message.error(error.response?.data?.error || 'Failed to change password')
    } finally {
      setIsChangingPassword(false)
    }
  }

  if (!user) {
    return null
  }

  const items = [
    {
      key: 'profile',
      label: (
        <span>
          <UserOutlined />
          Profile
        </span>
      ),
      children: (
        <div className="max-w-lg">
          <Form
            form={profileForm}
            layout="vertical"
            onFinish={handleUpdateProfile}
            initialValues={{
              firstName: user.firstName,
              lastName: user.lastName,
              timezone: user.timezone || 'UTC',
            }}
          >
            <Form.Item
              name="firstName"
              label="First Name"
              rules={[{ required: true, message: 'Please enter your first name' }]}
            >
              <Input placeholder="Enter first name" />
            </Form.Item>

            <Form.Item
              name="lastName"
              label="Last Name"
              rules={[{ required: true, message: 'Please enter your last name' }]}
            >
              <Input placeholder="Enter last name" />
            </Form.Item>

            <Form.Item name="timezone" label="Timezone">
              <Select showSearch placeholder="Select timezone">
                <Option value="UTC">UTC</Option>
                <Option value="America/New_York">Eastern Time (US)</Option>
                <Option value="America/Chicago">Central Time (US)</Option>
                <Option value="America/Denver">Mountain Time (US)</Option>
                <Option value="America/Los_Angeles">Pacific Time (US)</Option>
                <Option value="Europe/London">London (GMT)</Option>
                <Option value="Europe/Paris">Paris (CET)</Option>
                <Option value="Asia/Tokyo">Tokyo (JST)</Option>
                <Option value="Asia/Shanghai">Shanghai (CST)</Option>
                <Option value="Asia/Singapore">Singapore (SGT)</Option>
              </Select>
            </Form.Item>

            <Form.Item>
              <Button type="primary" htmlType="submit" loading={isUpdating}>
                Update Profile
              </Button>
            </Form.Item>
          </Form>
        </div>
      ),
    },
    {
      key: 'security',
      label: (
        <span>
          <LockOutlined />
          Security
        </span>
      ),
      children: (
        <div className="max-w-lg">
          <Title level={5}>Change Password</Title>
          <Text className="text-gray-500 block mb-6">
            Update your password to keep your account secure
          </Text>

          <Form
            form={passwordForm}
            layout="vertical"
            onFinish={handleChangePassword}
          >
            <Form.Item
              name="currentPassword"
              label="Current Password"
              rules={[{ required: true, message: 'Please enter your current password' }]}
            >
              <Input.Password placeholder="Enter current password" />
            </Form.Item>

            <Form.Item
              name="newPassword"
              label="New Password"
              rules={[
                { required: true, message: 'Please enter a new password' },
                { min: 8, message: 'Password must be at least 8 characters' },
                {
                  pattern: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/,
                  message: 'Must include uppercase, lowercase, number, and special character',
                },
              ]}
            >
              <Input.Password placeholder="Enter new password" />
            </Form.Item>

            <Form.Item
              name="confirmPassword"
              label="Confirm New Password"
              dependencies={['newPassword']}
              rules={[
                { required: true, message: 'Please confirm your new password' },
                ({ getFieldValue }) => ({
                  validator(_, value) {
                    if (!value || getFieldValue('newPassword') === value) {
                      return Promise.resolve()
                    }
                    return Promise.reject(new Error('Passwords do not match'))
                  },
                }),
              ]}
            >
              <Input.Password placeholder="Confirm new password" />
            </Form.Item>

            <Form.Item>
              <Button type="primary" htmlType="submit" loading={isChangingPassword}>
                Change Password
              </Button>
            </Form.Item>
          </Form>
        </div>
      ),
    },
    {
      key: 'preferences',
      label: (
        <span>
          <SettingOutlined />
          Preferences
        </span>
      ),
      children: (
        <div className="max-w-lg">
          <Title level={5}>Notification Preferences</Title>
          <Text className="text-gray-500 block mb-6">
            Manage how you receive notifications
          </Text>

          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
              <div>
                <Text strong>Email Notifications</Text>
                <Text className="text-gray-500 block text-sm">
                  Receive email updates about your tasks
                </Text>
              </div>
              <Button>Configure</Button>
            </div>

            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
              <div>
                <Text strong>In-App Notifications</Text>
                <Text className="text-gray-500 block text-sm">
                  Receive real-time notifications in the app
                </Text>
              </div>
              <Button>Configure</Button>
            </div>
          </div>
        </div>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <Title level={2} className="!mb-1">Profile</Title>
        <Text className="text-gray-500">Manage your account settings</Text>
      </div>

      {/* Profile Card */}
      <Card className="border-0 shadow-sm">
        <div className="flex items-center gap-6 mb-6">
          <Avatar
            size={80}
            src={user.avatarUrl}
            icon={<UserOutlined />}
            className="bg-blue-500"
          />
          <div>
            <Title level={4} className="!mb-1">
              {user.firstName} {user.lastName}
            </Title>
            <Text className="text-gray-500">{user.email}</Text>
            <div className="mt-2">
              <Text className="text-gray-400 text-sm">
                Role: <Text strong>{user.role}</Text>
              </Text>
            </div>
          </div>
        </div>

        <Divider />

        <Tabs items={items} />
      </Card>
    </div>
  )
}

export default ProfilePage
