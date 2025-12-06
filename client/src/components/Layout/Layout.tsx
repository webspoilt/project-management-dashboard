import React, { useEffect } from 'react'
import { Layout as AntLayout } from 'antd'
import { useAppDispatch, useAppSelector } from '../../hooks/redux'
import { setIsMobile, setSidebarCollapsed } from '../../store/slices/uiSlice'
import Sidebar from './Sidebar'
import Header from './Header'

const { Content } = AntLayout

interface LayoutProps {
  children: React.ReactNode
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  const dispatch = useAppDispatch()
  const { isMobile, sidebarCollapsed } = useAppSelector((state) => state.ui)

  useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth < 768
      dispatch(setIsMobile(mobile))
      
      // Auto-collapse sidebar on mobile
      if (mobile && !sidebarCollapsed) {
        dispatch(setSidebarCollapsed(true))
      }
    }

    // Initial check
    handleResize()

    // Add event listener
    window.addEventListener('resize', handleResize)
    
    // Cleanup
    return () => {
      window.removeEventListener('resize', handleResize)
    }
  }, [dispatch, sidebarCollapsed])

  return (
    <AntLayout className="min-h-screen">
      <Sidebar />
      <AntLayout
        style={{
          marginLeft: isMobile ? 0 : (sidebarCollapsed ? 80 : 280),
          transition: 'margin-left 0.2s ease',
          minHeight: '100vh',
        }}
      >
        <Header />
        <Content
          className="p-6 bg-neutral-50 min-h-[calc(100vh-64px)]"
          style={{
            padding: isMobile ? 16 : 24,
            background: '#F8F9FA',
          }}
        >
          <div className="max-w-7xl mx-auto">
            {children}
          </div>
        </Content>
      </AntLayout>
    </AntLayout>
  )
}

export default Layout