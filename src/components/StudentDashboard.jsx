import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import './Login.css'
import Layout from './Layout'
import { joinClassroom, getClassroomsForStudent, leaveClassroom } from '../firebase'

function StudentDashboard({ student, currentUser, onSignOut }) {
  const [code, setCode] = useState('')
  const [loading, setLoading] = useState(false)
  const [joined, setJoined] = useState([])
  const navigate = useNavigate()
  const studentId = currentUser?.uid || student?.id || null

  useEffect(() => {
    if (!studentId) return
    fetchJoined()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [studentId])

  async function fetchJoined() {
    try {
      const items = await getClassroomsForStudent(studentId)
      setJoined(items)
    } catch (err) {
      console.error('fetchJoined', err)
    }
  }

  const handleJoin = async () => {
    if (!code) return
    setLoading(true)
    try {
      const room = await joinClassroom(studentId, code)
      if (!room) {
        alert('해당 코드의 클래스가 없습니다.')
      } else {
        setJoined((s) => [room, ...s])
        setCode('')
      }
    } catch (err) {
      console.error('join error', err)
      alert('클래스 참여 중 오류가 발생했습니다.')
    } finally {
      setLoading(false)
    }
  }

  const handleSelectClass = (classId) => {
    navigate(`/student/class/${classId}`)
  }

  const handleLeave = async (e, classId) => {
    e.stopPropagation()
    if (!studentId) return alert('로그인이 필요합니다.')
    if (!confirm('정말 이 클래스를 탈퇴하시겠습니까?')) return
    try {
      await leaveClassroom(studentId, classId)
      setJoined((s) => s.filter(x => x.id !== classId))
      alert('클래스에서 탈퇴했습니다.')
    } catch (err) {
      console.error('leave error', err)
      alert('탈퇴 중 오류가 발생했습니다.')
    }
  }

  if (!student) return <div style={{ textAlign: 'center', padding: 40 }}><span className="loading-spinner" /></div>

  const initials = (student.name || 'S').charAt(0).toUpperCase()

  return (
    <Layout
      title="학생 대시보드"
      right={
        <button className="btn btn-secondary btn-sm" onClick={onSignOut}>
          로그아웃
        </button>
      }
    >
      <div className="dashboard">
        <div className="dashboard-grid">
          <aside className="sidebar">
            <div className="sidebar-card">
              <div className="profile-section">
                <div className="profile-avatar student">{initials}</div>
                <div className="profile-name">{student.name || '학생'}</div>
                <div className="profile-meta">
                  <span>{student.email || '-'}</span>
                  <span>{student.grade ? `${student.grade}학년` : '-'}</span>
                </div>
              </div>
            </div>

            <div className="sidebar-card">
              <div className="sidebar-section-title">클래스 참여</div>
              <div className="action-input-group">
                <input
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="클래스 코드 입력"
                  onKeyDown={(e) => e.key === 'Enter' && handleJoin()}
                />
                <button className="btn btn-sm" onClick={handleJoin} disabled={loading}>
                  {loading ? <span className="loading-spinner" /> : '참여'}
                </button>
              </div>
            </div>

            <div className="sidebar-card">
              <div className="sidebar-section-title">참여 중인 클래스</div>
              {joined.length === 0 ? (
                <div className="empty-state">
                  <p>아직 참여한 클래스가 없습니다</p>
                </div>
              ) : (
                <div className="class-grid">
                  {joined.map((c) => (
                    <div key={c.id} className="class-card" onClick={() => handleSelectClass(c.id)}>
                      <div className="class-card-title">{c.title || `코드: ${c.code || '-'}`}</div>
                      <div className="meta">{c.grade ? `${c.grade}학년` : ''}{c.code ? ` · ${c.code}` : ''}</div>
                      <button className="leave-btn" onClick={(e) => handleLeave(e, c.id)}>탈퇴</button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </aside>

          <div className="main-panel">
            <div className="panel-card welcome-card">
              <h3>환영합니다, {student.name || '학생'}님! 👋</h3>
              <p>왼쪽에서 클래스를 선택하면 과제 및 제출 상태를 확인할 수 있습니다.</p>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  )
}

export default StudentDashboard
