import { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import './Login.css'
import {
  signInWithGoogle,
  getUserProfile,
  getStudentByUid,
  getTeacherByUid,
  findStudentByEmailGradeClass,
  addStudentRecord,
  addTeacherRecord,
} from '../firebase'

function Login({ onLogin, fixedRole, initialData }) {
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()

  // determine role from props or query string
  const params = new URLSearchParams(location.search)
  const role = fixedRole || params.get('role') || 'student'

  useEffect(() => {
    setError('')
  }, [])

  const handleGoogleLogin = async () => {
    setLoading(true)
    try {
      const { user, accessToken } = await signInWithGoogle()
      if (!accessToken) {
        console.warn('Google login did not return access token; calendar sync will be disabled')
      }
      const baseProfile = (await getUserProfile(user.uid)) || {}

      let roleProfile = { ...baseProfile, role }
      if (role === 'student') {
        let student = await getStudentByUid(user.uid)
        if (!student && initialData && baseProfile.email) {
          const { grade, class: classNum } = initialData
          student = await findStudentByEmailGradeClass(baseProfile.email, grade, classNum)
          if (!student) {
            // create a new student record with the setup info
            const { addStudentRecord } = await import('../firebase')
            student = await addStudentRecord(user.uid, {
              name: baseProfile.name || '',
              email: baseProfile.email || '',
              grade,
              class: classNum,
            })
          }
        }
        roleProfile = { ...roleProfile, ...(student || {}), role: 'student' }
      } else if (role === 'teacher') {
        let teacher = await getTeacherByUid(user.uid)
        if (!teacher && initialData) {
          teacher = await addTeacherRecord(user.uid, {
            name: baseProfile.name || '',
            email: baseProfile.email || '',
            subject: initialData.subject,
          })
        }
        roleProfile = { ...roleProfile, ...(teacher || {}), role: 'teacher' }
      }

      onLogin({ user, profile: roleProfile, token: accessToken })
    } catch (err) {
      console.error('google login error', err)
      setError('구글 로그인에 실패했습니다.')
    } finally {
      setLoading(false)
    }
  }

  // signup path no longer used
  const goToSignup = () => {}

  return (
    <div className="auth-shell">
      <div className="auth-brand">
        <div className="brand-logo" aria-hidden="true" />
        <div className="brand-text">
          <div className="brand-title">과제제출 관리</div>
          <div className="brand-subtitle">로그인</div>
        </div>
      </div>

      <div style={{ maxWidth: 360, margin: '0 auto' }}>
        {error && <div className="error">{error}</div>}
        <button
          className="btn btn-google"
          onClick={handleGoogleLogin}
          disabled={loading}
        >
          {loading ? <span className="loading-spinner" /> : (
            <>
              <svg width="18" height="18" viewBox="0 0 533.5 544.3" aria-hidden="true">
                <path fill="#4285F4" d="M533.5 278.4c0-18.9-1.5-37.1-4.3-54.8H272v103.8h146.9c-6.3 34-25.3 62.9-54 82v68.1h87.4c51.1-47 80.2-116.2 80.2-199.1z"/>
                <path fill="#34A853" d="M272 544.3c73.7 0 135.6-24.4 180.8-66.1l-87.4-68.1c-24.3 16.3-55.4 25.9-93.4 25.9-71.8 0-132.6-48.4-154.4-113.2H28.4v70.9c45.2 89 137.7 151.8 243.6 151.8z"/>
                <path fill="#FBBC05" d="M117.6 323.8c-10.4-30.8-10.4-64 0-94.8v-70.9H28.4c-37.1 73.5-37.1 160.8 0 234.3l89.2-68.6z"/>
                <path fill="#EA4335" d="M272 107.7c39.8-.6 78.1 14.5 107.3 41.5l80.3-80.3C411.6 24.3 343.4-0.6 272 0 166.1 0 73.6 62.8 28.4 151.8l89.2 70.9C139.4 156.1 200.2 107.7 272 107.7z"/>
              </svg>
              구글로 로그인
            </>
          )}
        </button>
      </div>
    </div>
  )
}

export default Login
