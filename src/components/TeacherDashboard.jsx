import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import './Login.css'
import Layout from './Layout'
import { addClassroom, getClassroomsByTeacher, deleteClassroom } from '../firebase'

function TeacherDashboard({ teacher, currentUser, onSignOut }) {
  const [title, setTitle] = useState('')
  const [code, setCode] = useState('')
  const [loading, setLoading] = useState(false)
  const [classrooms, setClassrooms] = useState([])
  const navigate = useNavigate()
  const teacherId = currentUser?.uid || teacher?.id || null

  useEffect(() => {
    if (!teacherId) return
    fetchClassrooms()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [teacherId])

  async function fetchClassrooms() {
    try {
      const items = await getClassroomsByTeacher(teacherId)
      setClassrooms(items)
    } catch (err) {
      console.error('fetchClassrooms', err)
    }
  }

  const handleCreate = async () => {
    if (!title) return
    setLoading(true)
    try {
      const data = { title, code: code || null, subject: teacher?.subject || '' }
      const created = await addClassroom(teacherId, data)
      setClassrooms((s) => [created, ...s])
      setTitle('')
      setCode('')
    } catch (err) {
      console.error('create classroom', err)
      alert('클래스 개설 중 오류가 발생했습니다.')
    } finally {
      setLoading(false)
    }
  }

  const handleSelectClass = (classId) => {
    navigate(`/teacher/class/${classId}`)
  }

  const handleDeleteClass = async (classId) => {
    if (!window.confirm('정말 이 클래스를 삭제하시겠습니까? 관련 과제와 제출도 모두 삭제됩니다.')) return
    setLoading(true)
    try {
      await deleteClassroom(classId)
      setClassrooms((prev) => prev.filter((c) => c.id !== classId))
    } catch (err) {
      console.error('delete classroom', err)
      alert('클래스 삭제에 실패했습니다.')
    } finally {
      setLoading(false)
    }
  }

  if (!teacher) return <div style={{ textAlign: 'center', padding: 40 }}><span className="loading-spinner" /></div>

  const initials = (teacher.name || 'T').charAt(0).toUpperCase()

  return (
    <Layout
      title="선생님 대시보드"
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
                <div className="profile-avatar teacher">{initials}</div>
                <div className="profile-name">{teacher.name || '선생님'}</div>
                <div className="profile-meta">
                  <span>{teacher.email || '-'}</span>
                  <span>{teacher.subject ? `${teacher.subject} 담당` : '-'}</span>
                </div>
              </div>
            </div>

            <div className="sidebar-card">
              <div className="sidebar-section-title">클래스 개설</div>
              <label className="field">
                <span>클래스 이름</span>
                <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="예: 2학년 영어A" />
              </label>
              <label className="field">
                <span>클래스 코드 (선택)</span>
                <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="예: ENG2A" />
              </label>
              <button className="btn btn-full" onClick={handleCreate} disabled={loading}>
                {loading ? <><span className="loading-spinner" /> 처리중...</> : '클래스 개설'}
              </button>
            </div>

            <div className="sidebar-card">
              <div className="sidebar-section-title">내 클래스</div>
              {classrooms.length === 0 ? (
                <div className="empty-state">
                  <p>개설한 클래스가 없습니다</p>
                </div>
              ) : (
                <div className="class-grid">
                  {classrooms.map((c) => (
                    <div key={c.id} className="class-card" onClick={() => handleSelectClass(c.id)}>
                      <button
                        className="leave-btn"
                        onClick={(e) => {
                          e.stopPropagation()
                          handleDeleteClass(c.id)
                        }}
                        title="클래스 삭제"
                      >🗑️</button>
                      <div className="class-card-title">{c.title || `코드: ${c.code || '-'}`}</div>
                      <div className="meta">
                        {c.code ? `${c.code}` : ''}{c.members ? ` · 학생 ${c.members.length}명` : ''}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </aside>

          <div className="main-panel">
            <div className="panel-card welcome-card">
              <h3>환영합니다, {teacher.name || '선생님'}! 👋</h3>
              <p>왼쪽에서 클래스를 선택하면 과제 및 학생 관리를 할 수 있습니다.</p>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  )
}

export default TeacherDashboard
