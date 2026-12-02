import { useEffect, useMemo, useState } from 'react'
import { FiSearch } from 'react-icons/fi'
import MapComponent from '../components/MapComponent'
import { getMapData } from '../services/api'

export default function MapPage() {
  const [points, setPoints] = useState([])
  const [severity, setSeverity] = useState('all')
  const [query, setQuery] = useState('')
  const [error, setError] = useState('')
  useEffect(() => { getMapData().then(data => setPoints(data.detections || [])).catch(() => setError('Map data is unavailable. Check that the Flask API is running.')) }, [])
  const visible = useMemo(() => points.filter(p => (severity === 'all' || p.severity === severity) && (!query || `${p.damage_type} ${p.latitude} ${p.longitude}`.toLowerCase().includes(query.toLowerCase()))), [points, severity, query])
  return <div className="page-stack map-page"><div className="page-title-row"><div><span className="eyebrow">GEOSPATIAL INTELLIGENCE</span><h1>Road issues, in context.</h1><p>Explore every geolocated issue across your network.</p></div><div className="map-total"><b>{visible.length}</b><span>mapped issues</span></div></div>
    {error && <div className="notice notice-error">{error}</div>}
    <div className="map-toolbar"><label className="search-field"><FiSearch /><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search damage or coordinates" /></label><select aria-label="Filter by severity" value={severity} onChange={e => setSeverity(e.target.value)}><option value="all">All severities</option><option value="high">High severity</option><option value="medium">Medium severity</option><option value="low">Low severity</option></select><div className="map-legend"><span><i className="legend-red" /> High</span><span><i className="legend-amber" /> Medium</span><span><i className="legend-green" /> Low</span></div></div>
    <MapComponent points={visible} className="full-map" />
  </div>
}
