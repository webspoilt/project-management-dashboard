import React from 'react'
import ReactDOM from 'react-dom/client'
import { Provider } from 'react-redux'
import { ConfigProvider } from 'antd'
import { BrowserRouter } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import App from './App.tsx'
import { store } from './store/index.ts'
import './index.css'

// Ant Design theme configuration
const theme = {
  token: {
    colorPrimary: '#2563EB',
    colorBgContainer: '#FFFFFF',
    colorBgLayout: '#F8F9FA',
    borderRadius: 8,
    fontSize: 16,
    fontFamily: 'Inter, system-ui, sans-serif',
  },
  components: {
    Layout: {
      bodyBg: '#F8F9FA',
      headerBg: '#FFFFFF',
      siderBg: '#FFFFFF',
    },
    Card: {
      borderRadius: 12,
      boxShadowTertiary: '0 4px 12px rgba(29, 78, 216, 0.1)',
    },
    Button: {
      borderRadius: 8,
    },
    Modal: {
      borderRadius: 12,
    },
  },
};

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <Provider store={store}>
      <BrowserRouter>
        <ConfigProvider theme={theme}>
          <App />
          <Toaster 
            position="top-right"
            toastOptions={{
              duration: 4000,
              style: {
                background: '#FFFFFF',
                color: '#212529',
                border: '1px solid #E9ECEF',
                borderRadius: '8px',
                boxShadow: '0 4px 12px rgba(29, 78, 216, 0.1)',
              },
            }}
          />
        </ConfigProvider>
      </BrowserRouter>
    </Provider>
  </React.StrictMode>,
)