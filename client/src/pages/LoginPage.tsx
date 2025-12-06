import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Form, Input, Button, Card, Typography, Alert, Divider } from 'antd'
import { MailOutlined, LockOutlined, ProjectOutlined } from '@ant-design/icons'
import { useAppDispatch, useAppSelector } from '../hooks/redux'
import { loginUser, clearError } from '../store/slices/authSlice'

const { Title, Text, Paragraph } = Typography

interface LoginFormValues {
  email: string
  password: string
}

const LoginPage: React.FC = () => {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const { isLoading, error } = useAppSelector((state) => state.auth)
  const [form] = Form.useForm()

  const handleSubmit = async (values: LoginFormValues) => {
    try {
      await dispatch(loginUser(values)).unwrap()
      navigate('/dashboard')
    } catch (err) {
      // Error is handled by the slice
    }
  }

  const handleInputChange = () => {
    if (error) {
      dispatch(clearError())
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        {/* Logo and Title */}
        <div className="text-center">
          <div className="flex justify-center">
            <div className="bg-blue-600 p-3 rounded-xl">
              <ProjectOutlined className="text-3xl text-white" />
            </div>
          </div>
          <Title level={2} className="mt-6 !mb-2">
            Welcome back
          </Title>
          <Paragraph className="text-gray-600">
            Sign in to your account to continue
          </Paragraph>
        </div>

        {/* Login Form */}
        <Card className="shadow-lg border-0">
          {error && (
            <Alert
              message={error}
              type="error"
              showIcon
              className="mb-6"
              closable
              onClose={() => dispatch(clearError())}
            />
          )}

          <Form
            form={form}
            name="login"
            onFinish={handleSubmit}
            layout="vertical"
            size="large"
            requiredMark={false}
          >
            <Form.Item
              name="email"
              label="Email Address"
              rules={[
                { required: true, message: 'Please enter your email' },
                { type: 'email', message: 'Please enter a valid email' },
              ]}
            >
              <Input
                prefix={<MailOutlined className="text-gray-400" />}
                placeholder="you@example.com"
                onChange={handleInputChange}
              />
            </Form.Item>

            <Form.Item
              name="password"
              label="Password"
              rules={[
                { required: true, message: 'Please enter your password' },
              ]}
            >
              <Input.Password
                prefix={<LockOutlined className="text-gray-400" />}
                placeholder="Enter your password"
                onChange={handleInputChange}
              />
            </Form.Item>

            <Form.Item className="mb-4">
              <Button
                type="primary"
                htmlType="submit"
                loading={isLoading}
                block
                className="h-11 bg-blue-600 hover:bg-blue-700"
              >
                {isLoading ? 'Signing in...' : 'Sign in'}
              </Button>
            </Form.Item>
          </Form>

          <Divider plain>
            <Text className="text-gray-400 text-sm">New to the platform?</Text>
          </Divider>

          <div className="text-center">
            <Link to="/register">
              <Button type="link" className="text-blue-600">
                Create an account
              </Button>
            </Link>
          </div>
        </Card>

        {/* Footer */}
        <div className="text-center">
          <Text className="text-gray-500 text-sm">
            Project Management Dashboard
          </Text>
        </div>
      </div>
    </div>
  )
}

export default LoginPage
