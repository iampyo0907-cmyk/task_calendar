import './Login.css'

export default function Layout({ title, children, right }) {
  return (
    <div className="main-layout">
      <header className="main-header">
        <div className="main-header-left">
          <h1>{title}</h1>
        </div>
        <div className="header-actions">{right}</div>
      </header>
      <div className="main-content">{children}</div>
    </div>
  )
}
