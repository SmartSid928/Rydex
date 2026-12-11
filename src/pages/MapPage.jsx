import { useEffect, useMemo, useState } from 'react'
import { FiSearch } from 'react-icons/fi'
import MapComponent from '../components/MapComponent'
import { getMapData } from '../services/api'

export default function MapPage() {
  const [points, setPoints] = useState([])
  const [videos, setVideos] = useState([])
  const [severity, setSeverity] = useState('all')
  const [query, setQuery] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    getMapData()
      .then(data => {
        setPoints(data.detections || [])
        setVideos(data.videos || [])
      })
      .catch(() => {
        setError('Map data is unavailable. Check that the Flask API is running.')
      })
  }, [])

  const visiblePoints = useMemo(() => {
    return points.filter(point => {
      const matchesSeverity =
        severity === 'all' || point.severity === severity

      const searchable = `${point.damage_type} ${point.latitude} ${point.longitude}`.toLowerCase()
      const matchesQuery = !query || searchable.includes(query.toLowerCase())

      return matchesSeverity && matchesQuery
    })
  }, [points, severity, query])

  const visibleVideos = useMemo(() => {
    return videos.filter(video => {
      const searchable = `${video.file_name} ${video.latitude} ${video.longitude}`.toLowerCase()
      return !query || searchable.includes(query.toLowerCase())
    })
  }, [videos, query])

  return (
    <div className="page-stack map-page">
      <div className="page-title-row">
        <div>
          <span className="eyebrow">GEOSPATIAL INTELLIGENCE</span>
          <h1>Road issues, in context.</h1>
          <p>Explore uploaded videos and detected road issues across your network.</p>
        </div>

        <div className="map-total">
          <b>{visiblePoints.length + visibleVideos.length}</b>
          <span>mapped locations</span>
        </div>
      </div>

      {error && <div className="notice notice-error">{error}</div>}

      <div className="map-toolbar">
        <label className="search-field">
          <FiSearch />
          <input
            value={query}
            onChange={event => setQuery(event.target.value)}
            placeholder="Search damage, video or coordinates"
          />
        </label>

        <select
          aria-label="Filter by severity"
          value={severity}
          onChange={event => setSeverity(event.target.value)}
        >
          <option value="all">All severities</option>
          <option value="high">High severity</option>
          <option value="medium">Medium severity</option>
          <option value="low">Low severity</option>
        </select>

        <div className="map-legend">
          <span><i className="legend-red" /> High</span>
          <span><i className="legend-amber" /> Medium</span>
          <span><i className="legend-green" /> Low</span>
          <span><i style={{ background: '#2563eb' }} /> Videos</span>
        </div>
      </div>

      <MapComponent
        points={visiblePoints}
        videos={visibleVideos}
        className="full-map"
      />
    </div>
  )
}