import { assetUrl } from '../services/api'

export default function DetectionCard({ detection }) {
  const severity = (detection.severity || 'low').toLowerCase()
  return <article className="detection-card">
    <div className="detection-image">{detection.image_path ? <img src={assetUrl(detection.image_path)} alt={`${detection.damage_type} road snapshot`} /> : <div className="image-placeholder">No snapshot</div>}<span className={`severity-badge ${severity}`}>{severity} severity</span></div>
    <div className="detection-body"><div className="detection-card-title"><h3>{detection.damage_type || 'Road damage'}</h3><span>{Math.round((detection.confidence || 0) * 100)}%</span></div><div className="detection-meta"><span>{detection.latitude?.toFixed?.(4) ?? '—'}, {detection.longitude?.toFixed?.(4) ?? '—'}</span><span>{detection.timestamp ? new Date(detection.timestamp).toLocaleDateString() : '—'}</span></div></div>
  </article>
}
