import { useState } from 'react'
import './Login.css'

function StudentSetup({ onNext }) {
  const [grade, setGrade] = useState('')
  const [classNum, setClassNum] = useState('')
  const [error, setError] = useState('')

  const validate = () => {
    if (!grade || !/^\d+$/.test(grade)) { setError('학년을 숫자로 입력하세요.'); return false }
    if (!classNum || !/^\d+$/.test(classNum)) { setError('반을 숫자로 입력하세요.'); return false }
    setError('')
    return true
  }

  return (
    <div className="setup auth-shell">
      <div className="auth-brand">
        <div className="brand-logo" aria-hidden="true" />
        <div className="brand-text">
          <div className="brand-title">과제제출 관리</div>
          <div className="brand-subtitle">학생 정보를 입력하세요</div>
        </div>
      </div>
      <h2>학생 정보 선택</h2>
      {error && <div className="error">{error}</div>}
      <label className="field">
        <span>학년</span>
        <input type="number" value={grade} onChange={(e) => setGrade(e.target.value)} min="1" />
      </label>
      <label className="field">
        <span>반</span>
        <input type="number" value={classNum} onChange={(e) => setClassNum(e.target.value)} min="1" />
      </label>
      <div className="auth-links">
        <button className={`auth-link`} onClick={() => { if (!validate()) return; onNext('login', { grade, class: classNum }) }}>구글 로그인</button>
      </div>
    </div>
  )
}

export default StudentSetup
