import { useEffect, useMemo, useState } from 'react'
import { FiSearch } from 'react-icons/fi'
import DetectionCard from '../components/DetectionCard'
import { getDetections } from '../services/api'

export default function Gallery() {
  const [items, setItems] = useState([])
  const [severity, setSeverity] = useState('all')
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState('newest')
  const [error, setError] = useState('')
  useEffect(() => { getDetections({ limit: 500 }).then(data => setItems(data.detections || [])).catch(() => setError('Could not load detections. Check that the Flask API is running.')) }, [])
  const filtered = useMemo(() => items.filter(item => (severity === 'all' || item.severity === severity) && (!query || `${item.damage_type} ${item.latitude} ${item.longitude}`.toLowerCase().includes(query.toLowerCase()))).sort((a, b) => sort === 'confidence' ? (b.confidence || 0) - (a.confidence || 0) : new Date(b.timestamp) - new Date(a.timestamp)), [items, severity, query, sort])
  return <div className="page-stack"><div className="page-title-row"><div><span className="eyebrow">DETECTION LIBRARY</span><h1>Every issue, documented.</h1><p>Review and prioritize damage identified in your road videos.</p></div><span className="result-count">{filtered.length} detections</span></div>
    {error && <div className="notice notice-error">{error}</div>}
    <div className="filter-toolbar"><label className="search-field"><FiSearch /><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search type or location" /></label><select aria-label="Filter by severity" value={severity} onChange={e => setSeverity(e.target.value)}><option value="all">All severities</option><option value="high">High severity</option><option value="medium">Medium severity</option><option value="low">Low severity</option></select><select aria-label="Sort detections" value={sort} onChange={e => setSort(e.target.value)}><option value="newest">Newest first</option><option value="confidence">Highest confidence</option></select></div>
    {filtered.length ? <div className="gallery-grid">{filtered.map(item => <DetectionCard key={item.id} detection={item} />)}</div> : <div className="panel empty-state"><span>✳</span><h2>No detections found</h2><p>{items.length ? 'Try adjusting your filters.' : 'Upload a video to start building your road damage library.'}</p></div>}
  </div>
}
