import { useEffect, useState } from 'react'
import L from 'leaflet'
import { MapContainer, TileLayer, Circle, CircleMarker, Marker, Popup, useMap } from 'react-leaflet'
import { assetUrl } from '../services/api'

function FitMarkers({ points }) {
  const map = useMap()
  useEffect(() => { if (points.length) map.fitBounds(points.map(p => [p.latitude, p.longitude]), { padding: [35, 35], maxZoom: 13 }) }, [map, points])
  return null
}

function DetectionLayer({ points }) {
  const map = useMap()
  const [zoom, setZoom] = useState(map.getZoom())
  useEffect(() => {
    const updateZoom = () => setZoom(map.getZoom())
    map.on('zoomend', updateZoom)
    return () => map.off('zoomend', updateZoom)
  }, [map])
  const cellSize = Math.max(0.00015, 0.06 / (2 ** Math.max(0, zoom - 10)))
  const groups = points.reduce((result, point) => {
    const latitude = Number(point.latitude)
    const longitude = Number(point.longitude)
    const key = `${Math.floor(latitude / cellSize)}:${Math.floor(longitude / cellSize)}`
    if (!result.has(key)) result.set(key, [])
    result.get(key).push(point)
    return result
  }, new Map())

  return Array.from(groups.entries()).map(([key, group]) => {
    const latitude = group.reduce((sum, point) => sum + Number(point.latitude), 0) / group.length
    const longitude = group.reduce((sum, point) => sum + Number(point.longitude), 0) / group.length
    const severity = group.some(point => point.severity === 'high') ? 'high' : group.some(point => point.severity === 'medium') ? 'medium' : 'low'
    if (group.length > 1) {
      const icon = L.divIcon({
        className: `rydex-cluster ${severity}`,
        html: `<span>${group.length > 99 ? '99+' : group.length}</span>`,
        iconSize: [36, 36],
        iconAnchor: [18, 18],
      })
      return <Marker key={key} position={[latitude, longitude]} icon={icon}>
        <Popup><div className="map-popup"><strong>{group.length} nearby detections</strong><span className={`severity-badge ${severity}`}>{severity} priority</span>{group.slice(0, 5).map(point => <small key={point.id}>{point.damage_type} · {Math.round((point.confidence || 0) * 100)}% confidence</small>)}{group.length > 5 && <small>and {group.length - 5} more</small>}</div></Popup>
      </Marker>
    }
    const point = group[0]
    const tone = point.severity === 'high' ? '#ef4444' : point.severity === 'medium' ? '#f5b942' : '#10b981'
    return <CircleMarker key={point.id} center={[latitude, longitude]} radius={8} pathOptions={{ color: tone, fillColor: tone, fillOpacity: .8, weight: 2 }}>
      <Popup><div className="map-popup"><strong>{point.damage_type}</strong><span className={`severity-badge ${point.severity}`}>{point.severity}</span><small>{Math.round((point.confidence || 0) * 100)}% confidence</small>{point.image_path && <img src={assetUrl(point.image_path)} alt="Detection snapshot" />}<small>{latitude.toFixed(5)}, {longitude.toFixed(5)}</small></div></Popup>
    </CircleMarker>
  })
}

export default function MapComponent({ points = [], className = '' }) {
  const valid = points.filter(p => Number.isFinite(Number(p.latitude)) && Number.isFinite(Number(p.longitude)))
  const center = valid.length ? [Number(valid[0].latitude), Number(valid[0].longitude)] : [40.7128, -74.006]
  const heatCells = Object.values(valid.reduce((cells, point) => {
    const latitude = Number(point.latitude)
    const longitude = Number(point.longitude)
    const key = `${Math.round(latitude * 100)},${Math.round(longitude * 100)}`
    const cell = cells[key] || (cells[key] = { latitude: 0, longitude: 0, count: 0, weight: 0 })
    cell.latitude += latitude
    cell.longitude += longitude
    cell.count += 1
    cell.weight += point.severity === 'high' ? 3 : point.severity === 'medium' ? 2 : 1
    return cells
  }, {})).filter(cell => cell.count > 1)
  return <div className={`map-frame ${className}`}><MapContainer center={center} zoom={valid.length ? 11 : 4} scrollWheelZoom className="leaflet-map">
    <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
    {heatCells.map((cell, index) => <Circle key={`heat-${index}`} center={[cell.latitude / cell.count, cell.longitude / cell.count]} radius={Math.min(420, 140 + cell.weight * 22)} pathOptions={{ color: '#ef5d68', weight: 0, fillColor: '#ef5d68', fillOpacity: Math.min(.25, .08 + cell.weight * .015) }} interactive={false} />)}
    <DetectionLayer points={valid} />
    {valid.length > 1 && <FitMarkers points={valid} />}
  </MapContainer>{!valid.length && <div className="map-empty">No geolocated detections yet<span>Upload a video with location access enabled to see road issues here.</span></div>}</div>
}
