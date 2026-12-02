export default function HealthScore({ score }) {
  const hasScore = score !== null && score !== undefined && Number.isFinite(Number(score))
  const safeScore = hasScore ? Math.max(0, Math.min(100, Number(score))) : null
  const title = safeScore == null ? 'Awaiting data' : safeScore >= 90 ? 'Excellent' : safeScore >= 70 ? 'Good' : safeScore >= 50 ? 'Fair' : safeScore >= 30 ? 'Poor' : 'Critical'
  return <div className="health-wrap">
    <div className="health-ring" style={{ '--score': `${safeScore ?? 0}%` }}><div className="health-ring-inner"><strong>{safeScore == null ? '—' : safeScore}</strong><span>out of 100</span></div></div>
    <div className="health-copy"><span className="eyebrow">NETWORK HEALTH</span><h3>{title}</h3><p>{safeScore == null ? 'Upload a road video to establish your baseline.' : 'Your monitored roads are looking healthy.'}</p><div className="health-legend"><span><i className="legend-green" /> Healthy</span><span><i className="legend-amber" /> Needs attention</span></div></div>
  </div>
}
