import React from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Layout, Menu, Typography } from 'antd'
import {
  DashboardOutlined,
  ProjectOutlined,
  BarChartOutlined,
  UserOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
} from '@ant-design/icons'
import { useAppDispatch, useAppSelector } from '../../hooks/redux'
import { setSidebarCollapsed } from '../../store/slices/uiSlice'
import type { MenuProps } from 'antd'

const { Sider } = Layout
const { Title } = Typography

const Sidebar: React.FC = () => {
  const location = useLocation()
  const dispatch = useAppDispatch()
  const { sidebarCollapsed, isMobile } = useAppSelector((state) => state.ui)

  const toggleSidebar = () => {
    dispatch(setSidebarCollapsed(!sidebarCollapsed))
  }

  const menuItems: MenuProps['items'] = [
    {
      key: '/dashboard',
      icon: <DashboardOutlined />,
      label: <Link to="/dashboard">Dashboard</Link>,
    },
    {
      key: '/projects',
      icon: <ProjectOutlined />,
      label: <Link to="/projects">Projects</Link>,
    },
    {
      key: '/analytics',
      icon: <BarChartOutlined />,
      label: <Link to="/analytics">Analytics</Link>,
    },
    {
      key: '/profile',
      icon: <UserOutlined />,
      label: <Link to="/profile">Profile</Link>,
    },
  ]

  // Find active menu item
  const getSelectedKey = () => {
    const path = location.pathname
    if (path.startsWith('/projects')) return '/projects'
    if (path.startsWith('/analytics')) return '/analytics'
    if (path.startsWith('/profile')) return '/profile'
    return '/dashboard'
  }

  return (
    <Sider
      width={280}
      collapsedWidth={isMobile ? 0 : 80}
      collapsed={sidebarCollapsed}
      breakpoint="lg"
      onBreakpoint={(broken) => {
        if (broken) {
          dispatch(setSidebarCollapsed(true))
        }
      }}
      style={{
        position: 'fixed',
        left: 0,
        top: 0,
        bottom: 0,
        height: '100vh',
        zIndex: 100,
        background: '#001529',
      }}
      trigger={null}
      collapsible
    >
      {/* Logo */}
      <div
        className="flex items-center justify-between px-4 py-5 border-b border-gray-700"
        style={{ height: 64 }}
      >
        {!sidebarCollapsed && (
          <div className="flex items-center gap-3">
            <div className="bg-blue-600 p-2 rounded-lg">
              <ProjectOutlined className="text-xl text-white" />
            </div>
            <Title level={5} className="!text-white !mb-0">
              PM Dashboard
            </Title>
          </div>
        )}
        <button
          onClick={toggleSidebar}
          className="text-gray-400 hover:text-white transition-colors p-2 rounded-lg hover:bg-gray-800"
        >
          {sidebarCollapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
        </button>
      </div>

      {/* Navigation Menu */}
      <Menu
        mode="inline"
        theme="dark"
        selectedKeys={[getSelectedKey()]}
        items={menuItems}
        style={{
          borderRight: 0,
          marginTop: 16,
        }}
      />

      {/* Footer */}
      {!sidebarCollapsed && (
        <div
          className="absolute bottom-0 left-0 right-0 px-4 py-4 border-t border-gray-700"
        >
          <div className="text-gray-400 text-xs text-center">
            Project Management Dashboard
            <br />
            v1.0.0
          </div>
        </div>
      )}
    </Sider>
  )
}

export default Sidebar
