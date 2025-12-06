import React from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Form, Input, Button, Card, Typography, Alert, Divider } from 'antd'
import { MailOutlined, LockOutlined, UserOutlined, ProjectOutlined } from '@ant-design/icons'
import { useAppDispatch, useAppSelector } from '../hooks/redux'
import { registerUser, clearError } from '../store/slices/authSlice'

const { Title, Text, Paragraph } = Typography

interface RegisterFormValues {
  firstName: string
  lastName: string
  email: string
  password: string
  confirmPassword: string
}

const RegisterPage: React.FC = () => {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const { isLoading, error } = useAppSelector((state) => state.auth)
  const [form] = Form.useForm()

  const handleSubmit = async (values: RegisterFormValues) => {
    try {
      await dispatch(registerUser({
        firstName: values.firstName,
        lastName: values.lastName,
        email: values.email,
        password: values.password,
      })).unwrap()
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
            Create your account
          </Title>
          <Paragraph className="text-gray-600">
            Start managing your projects today
          </Paragraph>
        </div>

        {/* Register Form */}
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
            name="register"
            onFinish={handleSubmit}
            layout="vertical"
            size="large"
            requiredMark={false}
          >
            <div className="grid grid-cols-2 gap-4">
              <Form.Item
                name="firstName"
                label="First Name"
                rules={[
                  { required: true, message: 'Required' },
                  { min: 2, message: 'Min 2 characters' },
                ]}
              >
                <Input
                  prefix={<UserOutlined className="text-gray-400" />}
                  placeholder="John"
                  onChange={handleInputChange}
                />
              </Form.Item>

              <Form.Item
                name="lastName"
                label="Last Name"
                rules={[
                  { required: true, message: 'Required' },
                  { min: 2, message: 'Min 2 characters' },
                ]}
              >
                <Input
                  placeholder="Doe"
                  onChange={handleInputChange}
                />
              </Form.Item>
            </div>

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
                { required: true, message: 'Please enter a password' },
                { min: 8, message: 'Password must be at least 8 characters' },
                {
                  pattern: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/,
                  message: 'Must include uppercase, lowercase, number, and special character',
                },
              ]}
            >
              <Input.Password
                prefix={<LockOutlined className="text-gray-400" />}
                placeholder="Create a strong password"
                onChange={handleInputChange}
              />
            </Form.Item>

            <Form.Item
              name="confirmPassword"
              label="Confirm Password"
              dependencies={['password']}
              rules={[
                { required: true, message: 'Please confirm your password' },
                ({ getFieldValue }) => ({
                  validator(_, value) {
                    if (!value || getFieldValue('password') === value) {
                      return Promise.resolve()
                    }
                    return Promise.reject(new Error('Passwords do not match'))
                  },
                }),
              ]}
            >
              <Input.Password
                prefix={<LockOutlined className="text-gray-400" />}
                placeholder="Confirm your password"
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
                {isLoading ? 'Creating account...' : 'Create account'}
              </Button>
            </Form.Item>
          </Form>

          <Divider plain>
            <Text className="text-gray-400 text-sm">Already have an account?</Text>
          </Divider>

          <div className="text-center">
            <Link to="/login">
              <Button type="link" className="text-blue-600">
                Sign in instead
              </Button>
            </Link>
          </div>
        </Card>
      </div>
    </div>
  )
}

export default RegisterPage
