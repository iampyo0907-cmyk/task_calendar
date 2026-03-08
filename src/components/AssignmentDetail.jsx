import { useEffect, useState } from 'react'
import './Login.css'
import { getClassroomMembers, listSubmissionsForAssignment, markSubmissionChecked } from '../firebase'

export default function AssignmentDetail({ classId, assignmentId, assignmentTitle, onClose }) {
  const [members, setMembers] = useState([])
  const [submissions, setSubmissions] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!classId || !assignmentId) return
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [classId, assignmentId])

  async function load() {
    setLoading(true)
    try {
      const m = await getClassroomMembers(classId)
      const subs = await listSubmissionsForAssignment(classId, assignmentId)
      setMembers(m)
      setSubmissions(subs)
    } catch (err) {
      console.error('AssignmentDetail load', err)
    } finally {
      setLoading(false)
    }
  }

  function findSubmissionForStudent(uid) {
    return submissions.find((s) => s.studentId === uid) || null
  }

  async function toggleChecked(studentUid, current) {
    try {
      const updated = await markSubmissionChecked(classId, assignmentId, studentUid, !current)
      setSubmissions((prev) => {
        const idx = prev.findIndex((p) => p.studentId === studentUid)
        if (idx === -1) return [...prev, updated]
        const copy = [...prev]
        copy[idx] = updated
        return copy
      })
    } catch (err) {
      alert('체크 업데이트 실패')
    }
  }

  if (!classId || !assignmentId) return null

  return (
    <div>
      <div className="assignment-detail-header">
        <h4>{assignmentTitle || '과제 상세'}</h4>
        <button className="btn btn-secondary btn-sm" onClick={onClose}>닫기</button>
      </div>

      <div className="assignment-detail">
        <div>
          <div className="sidebar-section-title" style={{ marginBottom: 12 }}>
            학생별 현황 ({members.length}명)
          </div>
          {loading ? (
            <div className="empty-state"><span className="loading-spinner" /></div>
          ) : (
            <ul>
              {members.map((s) => {
                const sub = findSubmissionForStudent(s.id)
                return (
                  <li key={s.id}>
                    <div>
                      <strong>{s.name || s.email || s.id}</strong>
                      <div className="meta-text">{s.email || ''}{s.grade ? ` · ${s.grade}학년` : ''}</div>
                    </div>
                    <div className="check-group">
                      <label className="check-label">
                        <input type="checkbox" checked={!!sub} readOnly />
                        <span>제출</span>
                      </label>
                      <label className="check-label">
                        <input type="checkbox" checked={!!sub?.checked} onChange={() => toggleChecked(s.id, !!sub?.checked)} disabled={!sub} />
                        <span>검토</span>
                      </label>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </div>

        <div>
          <div className="sidebar-section-title" style={{ marginBottom: 12 }}>
            제출 목록
          </div>
          {loading ? (
            <div className="empty-state"><span className="loading-spinner" /></div>
          ) : (
            <div className="submission-list">
              {submissions.length === 0 && (
                <div className="empty-state">
                  <p>아직 제출이 없습니다</p>
                </div>
              )}
              {submissions.map((s) => {
                const member = members.find((m) => m.id === s.studentId)
                return (
                  <div key={s.id} className="submission-card">
                    <strong>{member?.name || s.studentId}</strong>
                    <div className="submission-meta">
                      {s.fileName ? (
                        <a href={s.link} target="_blank" rel="noreferrer">{s.fileName}</a>
                      ) : s.link ? (
                        <a href={s.link} target="_blank" rel="noreferrer">제출 링크</a>
                      ) : (
                        <span>첨부 없음</span>
                      )}
                    </div>
                    <div className="submission-meta">제출일: {s.submittedAt}</div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
