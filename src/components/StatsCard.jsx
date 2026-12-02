export default function StatsCard({ label, value, change, icon: Icon, tone = 'blue', note }) {
  return <article className="stat-card">
    <div className="stat-head"><span>{label}</span><span className={`stat-icon ${tone}`}><Icon /></span></div>
    <div className="stat-value">{value ?? '—'}</div>
    <div className="stat-foot">{change && <span className={`stat-change ${change.startsWith('-') ? 'negative' : ''}`}>{change}</span>}<span>{note || 'vs. last 7 days'}</span></div>
  </article>
}
