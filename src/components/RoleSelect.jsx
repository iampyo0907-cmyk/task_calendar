import './Login.css'

function RoleSelect({ onSelect }) {
  return (
    <div className="role-select">
      <div className="hero-section">
        <div className="hero-badge">
          <span className="hero-badge-dot" />
          스마트 과제 관리 플랫폼
        </div>
        <h1 className="hero-title">
          과제 관리를<br />
          <span className="gradient-text">더 스마트하게</span>
        </h1>
        <p className="hero-desc">
          학생은 과제를 쉽게 제출하고, 선생님은 한눈에 관리하세요.
          Classio가 교실의 과제 흐름을 바꿉니다.
        </p>
      </div>

      <div className="choose-grid" role="list">
        <div className="role-card" role="listitem" onClick={() => onSelect('student')}>
          <div className="role-icon student" aria-hidden="true">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
              <path d="M6 12v5c3 3 9 3 12 0v-5" />
            </svg>
          </div>
          <h3>학생</h3>
          <p className="desc">학년/반으로 과제를 제출하고 제출 상태를 실시간으로 확인합니다.</p>
          <div className="card-actions">
            <button className="btn" onClick={(e) => { e.stopPropagation(); onSelect('student') }}>학생으로 시작</button>
          </div>
        </div>

        <div className="role-card" role="listitem" onClick={() => onSelect('teacher')}>
          <div className="role-icon teacher" aria-hidden="true">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
              <circle cx="9" cy="7" r="4" />
              <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
              <path d="M16 3.13a4 4 0 0 1 0 7.75" />
            </svg>
          </div>
          <h3>선생님</h3>
          <p className="desc">과제를 출제하고 학생별 제출물을 확인·관리합니다.</p>
          <div className="card-actions">
            <button className="btn" onClick={(e) => { e.stopPropagation(); onSelect('teacher') }}>선생님으로 시작</button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default RoleSelect
