import { useEffect, useState } from 'react'
import { NavLink } from 'react-router-dom'
import { FiActivity, FiChevronLeft, FiFileText, FiGrid, FiMap, FiUpload, FiImage } from 'react-icons/fi'
import { Brand } from './Brand'
import api from '../services/api'

const links = [
  { to: '/dashboard', label: 'Overview', icon: FiGrid },
  { to: '/upload', label: 'Analyze video', icon: FiUpload },
  { to: '/map', label: 'Live map', icon: FiMap },
  { to: '/gallery', label: 'Detection gallery', icon: FiImage },
  { to: '/reports', label: 'Reports', icon: FiFileText }
]

export default function Sidebar({ open, onClose }) {
  const [apiStatus, setApiStatus] = useState('checking')
  useEffect(() => {
    let active = true
    api.get('/health').then(() => { if (active) setApiStatus('online') }).catch(() => { if (active) setApiStatus('offline') })
    return () => { active = false }
  }, [])
  return <>
    {open && <button className="sidebar-backdrop" onClick={onClose} aria-label="Close navigation" />}
    <aside className={`sidebar ${open ? 'sidebar-open' : ''}`}>
      <div className="sidebar-top"><Brand /><button className="icon-btn sidebar-close" onClick={onClose} aria-label="Close menu"><FiChevronLeft /></button></div>
      <div className="workspace-label">WORKSPACE</div>
      <nav className="side-nav">{links.map(({ to, label, icon: Icon }) => <NavLink key={to} to={to} onClick={onClose} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}><Icon /><span>{label}</span>{label === 'Analyze video' && <span className="nav-indicator" />}</NavLink>)}</nav>
      <div className="sidebar-bottom">
        <div className="online-card"><span className={`online-dot ${apiStatus === 'offline' ? 'offline' : apiStatus === 'checking' ? 'checking' : ''}`} /><div><b>{apiStatus === 'online' ? 'Systems operational' : apiStatus === 'offline' ? 'API unavailable' : 'Checking API'}</b><small>{apiStatus === 'online' ? 'All services online' : apiStatus === 'offline' ? 'Start the Flask service' : 'Connecting to backend'}</small></div><FiActivity className="online-icon" /></div>
        <div className="user-card"><div className="avatar">JD</div><div className="user-details"><b>Jordan Davis</b><small>City operations</small></div><span className="user-more">···</span></div>
      </div>
    </aside>
  </>
}
