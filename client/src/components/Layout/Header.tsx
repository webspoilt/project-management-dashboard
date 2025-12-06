import React, { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Layout,
  Avatar,
  Dropdown,
  Badge,
  Button,
  Typography,
  Space,
} from 'antd'
import {
  BellOutlined,
  UserOutlined,
  LogoutOutlined,
  SettingOutlined,
  MenuOutlined,
} from '@ant-design/icons'
import { useAppDispatch, useAppSelector } from '../../hooks/redux'
import { logout } from '../../store/slices/authSlice'
import { fetchNotifications } from '../../store/slices/notificationSlice'
import { setSidebarCollapsed } from '../../store/slices/uiSlice'
import type { MenuProps } from 'antd'

const { Header: AntHeader } = Layout
const { Text } = Typography

const Header: React.FC = () => {
  const navigate = useNavigate()
  const dispatch = useAppDispatch()
  const { user } = useAppSelector((state) => state.auth)
  const { unreadCount } = useAppSelector((state) => state.notifications)
  const { isMobile, sidebarCollapsed } = useAppSelector((state) => state.ui)

  useEffect(() => {
    dispatch(fetchNotifications({ unreadOnly: true }))
  }, [dispatch])

  const handleLogout = () => {
    dispatch(logout())
    navigate('/login')
  }

  const userMenuItems: MenuProps['items'] = [
    {
      key: 'profile',
      icon: <UserOutlined />,
      label: 'Profile',
      onClick: () => navigate('/profile'),
    },
    {
      key: 'settings',
      icon: <SettingOutlined />,
      label: 'Settings',
      onClick: () => navigate('/profile'),
    },
    { type: 'divider' },
    {
      key: 'logout',
      icon: <LogoutOutlined />,
      label: 'Logout',
      danger: true,
      onClick: handleLogout,
    },
  ]

  const notificationMenuItems: MenuProps['items'] = unreadCount > 0
    ? [
        {
          key: 'header',
          label: <Text strong>Notifications ({unreadCount} new)</Text>,
          disabled: true,
        },
        { type: 'divider' },
        {
          key: 'view-all',
          label: 'View All Notifications',
          onClick: () => navigate('/notifications'),
        },
      ]
    : [
        {
          key: 'empty',
          label: <Text className="text-gray-500">No new notifications</Text>,
          disabled: true,
        },
      ]

  return (
    <AntHeader
      style={{
        position: 'sticky',
        top: 0,
        zIndex: 99,
        background: '#fff',
        padding: '0 24px',
        boxShadow: '0 1px 4px rgba(0, 0, 0, 0.08)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}
    >
      {/* Left side */}
      <div className="flex items-center gap-4">
        {isMobile && (
          <Button
            type="text"
            icon={<MenuOutlined />}
            onClick={() => dispatch(setSidebarCollapsed(!sidebarCollapsed))}
          />
        )}
      </div>

      {/* Right side */}
      <Space size="middle">
        {/* Notifications */}
        <Dropdown menu={{ items: notificationMenuItems }} trigger={['click']} placement="bottomRight">
          <Badge count={unreadCount} size="small">
            <Button type="text" shape="circle" icon={<BellOutlined />} />
          </Badge>
        </Dropdown>

        {/* User Menu */}
        <Dropdown menu={{ items: userMenuItems }} trigger={['click']} placement="bottomRight">
          <div className="flex items-center gap-3 cursor-pointer hover:bg-gray-50 px-3 py-2 rounded-lg transition-colors">
            <Avatar
              src={user?.avatarUrl}
              icon={<UserOutlined />}
              size="small"
              className="bg-blue-500"
            />
            {!isMobile && (
              <div className="flex flex-col">
                <Text strong className="text-sm leading-tight">
                  {user?.firstName} {user?.lastName}
                </Text>
                <Text className="text-xs text-gray-500 leading-tight">
                  {user?.role}
                </Text>
              </div>
            )}
          </div>
        </Dropdown>
      </Space>
    </AntHeader>
  )
}

export default Header
