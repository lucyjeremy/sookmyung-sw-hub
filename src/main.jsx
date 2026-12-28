import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import UserProvider from './context/UserProvider.jsx'

// 서버로 옮기기 전에는 비밀번호를 브라우저에 그대로 저장했음. 아직 남아 있으면 지움
localStorage.removeItem('registered_users')
localStorage.removeItem('current_user')

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <UserProvider>
      <App />
    </UserProvider>
  </StrictMode>,
)
