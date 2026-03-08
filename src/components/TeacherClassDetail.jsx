import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import './Login.css'
import Layout from './Layout'
import { getDoc, doc, collection, onSnapshot } from 'firebase/firestore'
import { db, createAssignment, listAssignmentsForClass, getClassroomMembers, createCalendarEvent, updateAssignment, deleteCalendarEvent, deleteClassroom } from '../firebase'
import AssignmentDetail from './AssignmentDetail'

function TeacherClassDetail({ teacher, currentUser, currentUserToken, onSignOut }) {
  const { classId } = useParams()
  const navigate = useNavigate()
  const [classData, setClassData] = useState(null)
  const [assignments, setAssignments] = useState([])
  const [members, setMembers] = useState([])
  const [title, setTitle] = useState('')
  const [dueAt, setDueAt] = useState('')
  const [loading, setLoading] = useState(false)
  const [selectedAssignmentId, setSelectedAssignmentId] = useState('')

  // fetch static classroom data and members once
  useEffect(() => {
    if (!classId) return
    fetchClassData()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [classId])

  // listen for realtime updates to the assignments collection
  useEffect(() => {
    if (!classId) return
    const colRef = collection(db, `classrooms/${classId}/assignments`)
    const unsubscribe = onSnapshot(colRef, (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }))
      setAssignments(list)
    }, (err) => {
      console.error('assignment snapshot error', err)
    })
    return () => unsubscribe()
  }, [classId])

  // watch for new submissions in any assignment to delete calendar events
  useEffect(() => {
    if (!classId || !currentUserToken) return
    const unsubscribes = []
    assignments.forEach((a) => {
      if (a.calendarEventId) {
        const subCol = collection(db, `classrooms/${classId}/assignments/${a.id}/submissions`)
        const unsub = onSnapshot(subCol, (snap) => {
          if (!snap.empty) {
            // first submission triggers deletion
            deleteCalendarEvent(currentUserToken, a.calendarEventId).catch(console.error)
            // remove the id to avoid repeated deletes
            updateAssignment(classId, a.id, { calendarEventId: null }).catch(console.error)
          }
        })
        unsubscribes.push(unsub)
      }
    })
    return () => unsubscribes.forEach((u) => u())
  }, [classId, assignments, currentUserToken])

  async function fetchClassData() {
    try {
      setLoading(true)
      const classDocRef = doc(db, 'classrooms', classId)
      const classSnap = await getDoc(classDocRef)
      if (classSnap.exists()) {
        setClassData(classSnap.data())
      }

      // we no longer need to manually load assignments here because the
      // realtime snapshot effect will populate them
      const members = await getClassroomMembers(classId)
      setMembers(members)
    } catch (err) {
      console.error('fetch class data error', err)
      alert('클래스 정보를 불러올 수 없습니다.')
      navigate('/teacher/dashboard')
    } finally {
      setLoading(false)
    }
  }

  const handleCreateAssignment = async () => {
    if (!title) return
    if (!dueAt) {
      alert('마감일을 선택해야 캘린더에 동기화됩니다.')
      return
    }
    setLoading(true)
    try {
      const ass = await createAssignment(classId, { title, description: '', dueAt: dueAt || null })
      setAssignments((s) => [ass, ...s])
      setTitle('')
      setDueAt('')

      // calendar sync for teacher + students
      if (!currentUserToken) {
        console.warn('no Google access token, skipping calendar sync')
        alert('구글 토큰이 없어 캘린더에 일정이 추가되지 않았습니다. 다시 로그인해 주세요.')
      } else {
        try {
          // build attendees list from members email addresses
          const attendees = members
            .filter((m) => m.email)
            .map((m) => ({ email: m.email }))
          const ev = await createCalendarEvent(currentUserToken, {
            summary: ass.title,
            startDate: dueAt,
            endDate: dueAt,
            attendees,
          })
          console.log('calendar event created', ev)
          if (ev && ev.id) {
            // save both the event id and the teacher token so that students
            // can trigger deletion later if the teacher isn\'t online
            await updateAssignment(classId, ass.id, { calendarEventId: ev.id, teacherAccessToken: currentUserToken })
          }
          alert('캘린더에 일정이 추가되었습니다.')
        } catch (calErr) {
          console.error('calendar sync failed', calErr)
          let msg = '캘린더 연동에 실패했습니다.'
          if (calErr.status === 401 || calErr.status === 403) {
            msg += ' 구글 인증이 만료되었거나 권한이 없습니다. 다시 로그인해 주세요.'
          } else {
            msg += ' 콘솔을 확인하세요.'
          }
          alert(msg)
          // clear token so user will be asked next time
          if (calErr.status === 401 || calErr.status === 403) {
            // firing an event or calling a handler in App would be ideal,
            // but easiest is to just remove from localStorage and let
            // the page refresh later when they sign out
            try { localStorage.removeItem('google_token') } catch {}
          }
        }
      }
    } catch (err) {
      console.error('create assignment error', err)
      alert('과제 추가 중 오류가 발생했습니다.')
    } finally {
      setLoading(false)
    }
  }

  if (!teacher) return <div style={{ textAlign: 'center', padding: 40 }}><span className="loading-spinner" /></div>

  return (
    <Layout
      title={classData?.title || '클래스 상세'}
      right={
        <div className="header-actions">
          <button className="btn btn-ghost btn-sm" onClick={() => navigate('/teacher/dashboard')}>
            ← 대시보드
          </button>
          <button
            className="btn btn-danger btn-sm"
            onClick={async () => {
              if (!window.confirm('정말 이 클래스를 삭제하시겠습니까? 관련 과제와 제출도 모두 삭제됩니다.')) return
              setLoading(true)
              try {
                await deleteClassroom(classId)
                navigate('/teacher/dashboard')
              } catch (err) {
                console.error('delete class error', err)
                alert('클래스 삭제에 실패했습니다.')
              } finally {
                setLoading(false)
              }
            }}
          >
            클래스 삭제
          </button>
          <button className="btn btn-secondary btn-sm" onClick={onSignOut}>로그아웃</button>
        </div>
      }
    >
      <div className="dashboard">
        <div className="dashboard-grid">
          <aside className="sidebar">
            <div className="sidebar-card">
              <div className="sidebar-section-title">클래스 정보</div>
              <div className="profile-section">
                <div className="profile-name">{classData?.title || '-'}</div>
                <div className="profile-meta">
                  <span>코드: {classData?.code || '-'}</span>
                  <span>학생: {members.length}명</span>
                </div>
              </div>
            </div>
          </aside>

          <div className="main-panel">
            <div className="detail-grid">
              <div className="panel-card">
                <div className="panel-card-header">
                  <h3>학생 목록</h3>
                  <span className="badge">{members.length}명</span>
                </div>
                {members.length === 0 ? (
                  <div className="empty-state">
                    <p>등록된 학생이 없습니다</p>
                  </div>
                ) : (
                  <div className="member-list">
                    {members.map((m) => (
                      <div key={m.id} className="member-item">
                        <div className="member-avatar">
                          {(m.name || m.email || '?').charAt(0).toUpperCase()}
                        </div>
                        <div className="member-info">
                          <div className="member-name">{m.name || m.email || m.id}</div>
                          <div className="member-email">{m.email || ''}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="panel-card">
                <div className="panel-card-header">
                  <h3>과제 추가</h3>
                </div>
                <label className="field">
                  <span>과제 제목</span>
                  <input
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="예: 5주차 숙제"
                    onKeyDown={(e) => e.key === 'Enter' && handleCreateAssignment()}
                  />
                </label>
                <label className="field">
                  <span>마감일</span>
                  <input
                    type="date"
                    value={dueAt}
                    onChange={(e) => setDueAt(e.target.value)}
                  />
                </label>
                <button className="btn btn-full" onClick={handleCreateAssignment} disabled={loading}>
                  {loading ? <><span className="loading-spinner" /> 처리중...</> : '과제 추가'}
                </button>
              </div>
            </div>

            <div className="panel-card">
              <div className="panel-card-header">
                <h3>과제 목록</h3>
                <span className="badge">{assignments.length}개</span>
              </div>
              {assignments.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-state-icon">📋</div>
                  <p>등록된 과제가 없습니다</p>
                </div>
              ) : (
                <div className="assignment-list">
                  {assignments.map((a) => (
                    <div key={a.id} className="assignment-item">
                      <div className="assignment-item-left">
                        <div className="assignment-item-title">{a.title}</div>
                        <div className="assignment-item-meta">
                          {a.dueAt ? `마감: ${a.dueAt}` : '마감 없음'}
                        </div>
                      </div>
                      <button
                        className={`btn btn-sm ${selectedAssignmentId === a.id ? '' : 'btn-secondary'}`}
                        onClick={() => setSelectedAssignmentId(selectedAssignmentId === a.id ? '' : a.id)}
                      >
                        {selectedAssignmentId === a.id ? '닫기' : '상세보기'}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {selectedAssignmentId && (
              <div className="panel-card">
                <AssignmentDetail
                  classId={classId}
                  assignmentId={selectedAssignmentId}
                  assignmentTitle={(assignments.find((x) => x.id === selectedAssignmentId) || {}).title}
                  onClose={() => setSelectedAssignmentId('')}
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </Layout>
  )
}

export default TeacherClassDetail
