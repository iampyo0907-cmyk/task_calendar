import { useEffect, useState, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import './Login.css'
import Layout from './Layout'
import { getDoc, doc } from 'firebase/firestore'
import { db, listAssignmentsForClass, getSubmission, uploadSubmissionFile } from '../firebase'

function StudentClassDetail({ student, currentUser, onSignOut }) {
  const { classId } = useParams()
  const navigate = useNavigate()
  const [classData, setClassData] = useState(null)
  const [assignments, setAssignments] = useState([])
  const [loading, setLoading] = useState(false)
  const [uploadTarget, setUploadTarget] = useState(null)
  const fileInputRef = useRef(null)
  const studentId = currentUser?.uid || student?.id || null

  useEffect(() => {
    if (!classId || !studentId) return
    fetchClassData()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [classId, studentId])

  async function fetchClassData() {
    try {
      setLoading(true)
      const classDocRef = doc(db, 'classrooms', classId)
      const classSnap = await getDoc(classDocRef)
      if (classSnap.exists()) {
        setClassData(classSnap.data())
      }

      const assignments = await listAssignmentsForClass(classId)
      const enriched = []
      for (const a of assignments) {
        const sub = await getSubmission(classId, a.id, studentId)
        enriched.push({ ...a, classId, submitted: !!sub, submission: sub || null })
      }
      setAssignments(enriched)
    } catch (err) {
      console.error('fetch class data error', err)
      alert('클래스 정보를 불러올 수 없습니다.')
      navigate('/student/dashboard')
    } finally {
      setLoading(false)
    }
  }

  if (!student) return <div style={{ textAlign: 'center', padding: 40 }}><span className="loading-spinner" /></div>

  return (
    <Layout
      title={classData?.title || '클래스 상세'}
      right={
        <div className="header-actions">
          <button className="btn btn-ghost btn-sm" onClick={() => navigate('/student/dashboard')}>
            ← 대시보드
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
                  <span>학년: {classData?.grade || '-'}</span>
                </div>
              </div>
            </div>
          </aside>

          <div className="main-panel">
            <div className="panel-card">
              <div className="panel-card-header">
                <h3>과제 목록</h3>
                <span className="badge">{assignments.length}개</span>
              </div>

              {loading ? (
                <div className="empty-state"><span className="loading-spinner" /></div>
              ) : assignments.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-state-icon">📝</div>
                  <p>현재 등록된 과제가 없습니다</p>
                </div>
              ) : (
                <div className="student-assignment-list">
                  {assignments.map((a) => (
                    <div key={a.id} className="student-assignment-card">
                      <div className="student-assignment-card-title">{a.title}</div>
                      {a.dueAt && (
                        <div className="student-assignment-card-meta">마감: {a.dueAt}</div>
                      )}
                      {a.description && (
                        <div className="student-assignment-card-desc">{a.description}</div>
                      )}
                      <div className="student-assignment-card-actions">
                        {a.submitted ? (
                          <>
                            <span className="status-badge submitted">✓ 제출 완료</span>
                            {a.submission?.link && (
                              <a href={a.submission.link} target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm">
                                {a.submission.fileName || '첨부파일 보기'}
                              </a>
                            )}
                          </>
                        ) : (
                          <button
                            className="btn btn-sm"
                            onClick={() => {
                              if (!studentId) return alert('로그인이 필요합니다.')
                              setUploadTarget({ classId, assignmentId: a.id })
                              fileInputRef.current?.click()
                            }}
                          >
                            📎 파일로 제출
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          style={{ display: 'none' }}
          onChange={async (e) => {
            const file = e.target.files?.[0]
            if (!file) return
            if (!uploadTarget) return alert('업로드 대상이 지정되지 않았습니다.')
            const { classId: cid, assignmentId } = uploadTarget
            try {
              setLoading(true)
              const submission = await uploadSubmissionFile(cid, assignmentId, studentId, file)
              setAssignments((prev) => prev.map(x => x.id === assignmentId ? { ...x, submitted: true, submission } : x))
              alert('파일 업로드 및 제출이 완료되었습니다.')
            } catch (err) {
              console.error('upload error', err)
              alert('파일 업로드 중 오류가 발생했습니다.')
            } finally {
              setLoading(false)
              setUploadTarget(null)
              e.target.value = null
            }
          }}
        />
      </div>
    </Layout>
  )
}

export default StudentClassDetail
