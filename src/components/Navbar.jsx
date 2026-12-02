import { FiBell, FiMenu, FiMoon, FiSun } from 'react-icons/fi'
import { useLocation } from 'react-router-dom'

const titles = { '/dashboard': 'Overview', '/upload': 'Analyze video', '/map': 'Live map', '/gallery': 'Detection gallery', '/reports': 'Reports' }
export default function Navbar({ onMenu, dark, onTheme }) {
  const { pathname } = useLocation()
  return <header className="topbar">
    <button className="icon-btn menu-trigger" onClick={onMenu} aria-label="Open navigation"><FiMenu /></button>
    <div className="breadcrumb"><span>Workspace</span><i>/</i><b>{titles[pathname] || 'Overview'}</b></div>
    <div className="topbar-actions"><span className="live-status"><span className="online-dot" /> Live data</span><button className="icon-btn" onClick={onTheme} title="Toggle theme" aria-label="Toggle theme">{dark ? <FiSun /> : <FiMoon />}</button><button className="icon-btn notification-btn" aria-label="Notifications"><FiBell /><span /></button><div className="avatar top-avatar">JD</div></div>
  </header>
}
