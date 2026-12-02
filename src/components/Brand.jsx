import { Link } from 'react-router-dom'

export function Brand({ compact = false }) {
  return <Link className={`brand ${compact ? 'brand-compact' : ''}`} to="/" aria-label="RYDEX home">
    <span className="brand-mark"><svg viewBox="0 0 36 36" aria-hidden="true"><path d="M8 29V7h10.5a7.5 7.5 0 0 1 2.2 14.7L28 29h-7.4l-6.1-7H14v7H8Zm6-12h4.5a2.5 2.5 0 0 0 0-5H14v5Z" fill="currentColor"/><path d="m25 8-2 4m5 1-2 4" stroke="#0b1020" strokeWidth="1.6" strokeLinecap="round"/></svg></span>
    {!compact && <span className="brand-name">RYDEX<span className="brand-dot">.</span></span>}
  </Link>
}
