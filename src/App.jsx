import { useState } from 'react'
import { BrowserRouter as Router, Routes, Route, useNavigate, Navigate, useLocation } from 'react-router-dom'
import './App.css'

import Login from './components/Login'
// signup flow has been removed; Google auth now handles both sign‑in and registration
import RoleSelect from './components/RoleSelect'
import StudentSetup from './components/StudentSetup'
import TeacherSetup from './components/TeacherSetup'
import StudentDashboard from './components/StudentDashboard'
import StudentClassDetail from './components/StudentClassDetail'
import TeacherDashboard from './components/TeacherDashboard'
import TeacherClassDetail from './components/TeacherClassDetail'

import { signOutUser } from './firebase'

function AppContent() {
  const [selectedRole, setSelectedRole] = useState(null)
  const [selectedRoleData, setSelectedRoleData] = useState(null)
  const [currentUser, setCurrentUser] = useState(null)
  const [currentUserToken, setCurrentUserToken] = useState(() => {
    try { return localStorage.getItem('google_token') } catch { return null }
  })
  const [currentProfile, setCurrentProfile] = useState(null)

  const navigate = useNavigate()
  const location = useLocation()

  const handleLogin = ({ user, profile, token }) => {
    setCurrentUser(user)
    setCurrentUserToken(token || null)
    if (token) {
      try { localStorage.setItem('google_token', token) } catch {}
    }
    setCurrentProfile(profile)
    navigate(profile.role === 'teacher' ? '/teacher/dashboard' : '/student/dashboard')
  }

  // signup is no longer separate

  const handleRoleSelect = (role) => {
    setSelectedRole(role)
    navigate(role === 'student' ? '/student/setup' : '/teacher/setup')
  }

  const handleSetupNext = (_toView, data) => {
    // only login with Google now
    setSelectedRoleData(data)
    navigate(`/login?role=${selectedRole}`)
  }

  const handleBack = () => {
    setSelectedRole(null)
    setSelectedRoleData(null)
    navigate('/')
  }

  const handleSignOut = async () => {
    await signOutUser()
    setCurrentUser(null)
    setCurrentUserToken(null)
    try { localStorage.removeItem('google_token') } catch {}
    setCurrentProfile(null)
    setSelectedRole(null)
    setSelectedRoleData(null)
    navigate('/')
  }

  const isAuthPage = ['/login', '/student/setup', '/teacher/setup'].includes(location.pathname)
  const isLoginOrSignup = ['/login'].includes(location.pathname)

  return (
    <div className="app-root">
      <header className="app-header">
        <div className="header-row">
          {isAuthPage && !isLoginOrSignup ? (
            <button className="btn back" onClick={handleBack}>뒤로</button>
          ) : <div />}

          <div />

          {isLoginOrSignup && (
            <div className="nav">
              <button
                className={`auth-link${location.pathname === '/login' ? ' active' : ''}`}
                onClick={() => navigate('/login')}
              >
                로그인
              </button>
            </div>
          )}
        </div>
      </header>

      <main>
        <Routes>
          <Route path="/" element={<RoleSelect onSelect={handleRoleSelect} />} />
          <Route path="/student/setup" element={<StudentSetup onNext={handleSetupNext} />} />
          <Route path="/teacher/setup" element={<TeacherSetup onNext={handleSetupNext} />} />

          <Route path="/login" element={
            <Login
              onLogin={handleLogin}
              fixedRole={selectedRole}
              initialData={selectedRoleData}
            />
          } />

          {/* signup route removed; Google login covers registration */}

          <Route path="/student/dashboard" element={
            currentUser && currentProfile
              ? <StudentDashboard student={currentProfile} currentUser={currentUser} onSignOut={handleSignOut} />
              : <Navigate to="/" replace />
          } />

          <Route path="/student/class/:classId" element={
            currentUser && currentProfile
              ? <StudentClassDetail student={currentProfile} currentUser={currentUser} onSignOut={handleSignOut} />
              : <Navigate to="/" replace />
          } />

          <Route path="/teacher/dashboard" element={
            currentUser && currentProfile
              ? <TeacherDashboard teacher={currentProfile} currentUser={currentUser} currentUserToken={currentUserToken} onSignOut={handleSignOut} />
              : <Navigate to="/" replace />
          } />

          <Route path="/teacher/class/:classId" element={
            currentUser && currentProfile
              ? <TeacherClassDetail teacher={currentProfile} currentUser={currentUser} currentUserToken={currentUserToken} onSignOut={handleSignOut} />
              : <Navigate to="/" replace />
          } />
        </Routes>
      </main>
    </div>
  )
}

function App() {
  return (
    <Router>
      <AppContent />
    </Router>
  )
}

export default App