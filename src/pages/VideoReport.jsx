import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { FiArrowLeft, FiMapPin, FiFileText } from 'react-icons/fi'
import { getVideoReport } from '../services/api'

export default function VideoReport() {
  const { videoId } = useParams()
  const [report, setReport] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    getVideoReport(videoId)
      .then(setReport)
      .catch(() => setError('Could not load this video report.'))
  }, [videoId])

  if (error) {
    return (
      <div className="page-stack">
        <Link to="/reports"><FiArrowLeft /> Back to reports</Link>
        <div className="notice notice-error">{error}</div>
      </div>
    )
  }

  if (!report) {
    return <div className="loading-screen">Loading video report...</div>
  }

  const video = report.video
  const summary = report.summary
  const hasLocation =
    video.latitude != null && video.longitude != null

  const mapUrl = hasLocation
    ? `https://www.openstreetmap.org/?mlat=${video.latitude}&mlon=${video.longitude}#map=16/${video.latitude}/${video.longitude}`
    : null

  return (
    <div className="page-stack">
      <div className="page-title-row">
        <div>
          <span className="eyebrow">INDIVIDUAL VIDEO REPORT</span>
          <h1>{video.file_name}</h1>
          <p>Video analysis and road condition summary.</p>
        </div>
      </div>

      <Link to="/reports" className="button button-outline">
        <FiArrowLeft /> Back to reports
      </Link>

      <section className="panel report-summary">
        <span className="report-icon"><FiFileText /></span>
        <span className="eyebrow">VIDEO INFORMATION</span>

        <h2>Video #{video.id}</h2>

        <div className="report-facts">
          <div>
            <small>PROCESSING STATUS</small>
            <b>{video.status}</b>
          </div>
          <div>
            <small>UPLOAD DATE</small>
            <b>{new Date(video.upload_date).toLocaleDateString()}</b>
          </div>
          <div>
            <small>HEALTH SCORE</small>
            <b>{video.health_score ?? 'N/A'}</b>
          </div>
        </div>
      </section>

      <section className="panel">
        <span className="eyebrow">DETECTION SUMMARY</span>
        <h2>Analysis results</h2>

        <div className="report-facts">
          <div>
            <small>TOTAL DETECTIONS</small>
            <b>{summary.total_detections}</b>
          </div>
          <div>
            <small>POTHOLES</small>
            <b>{summary.potholes}</b>
          </div>
          <div>
            <small>CRACKS</small>
            <b>{summary.cracks}</b>
          </div>
        </div>

        <div className="report-facts">
          <div>
            <small>HIGH SEVERITY</small>
            <b>{summary.high_severity}</b>
          </div>
          <div>
            <small>MEDIUM SEVERITY</small>
            <b>{summary.medium_severity}</b>
          </div>
          <div>
            <small>LOW SEVERITY</small>
            <b>{summary.low_severity}</b>
          </div>
        </div>
      </section>

      <section className="panel">
        <span className="eyebrow">VIDEO LOCATION</span>
        <h2><FiMapPin /> Recorded location</h2>

        {hasLocation ? (
          <>
            <p>
              Latitude: {Number(video.latitude).toFixed(6)}
              <br />
              Longitude: {Number(video.longitude).toFixed(6)}
            </p>
            <a
              className="button button-primary"
              href={mapUrl}
              target="_blank"
              rel="noreferrer"
            >
              Open location in map
            </a>
          </>
        ) : (
          <p>No location information was recorded for this video.</p>
        )}
      </section>

      <section className="panel">
        <span className="eyebrow">DETECTION RECORDS</span>
        <h2>Detected road issues</h2>

        {report.detections.length === 0 ? (
          <p>No detections were recorded for this video.</p>
        ) : (
          <div className="report-checklist">
            {report.detections.map(item => (
              <div key={item.id} className="report-detection">
                <strong>{item.damage_type}</strong>
                <span className={`severity-badge ${item.severity}`}>
                  {item.severity}
                </span>
                <small>
                  Confidence: {Math.round(item.confidence * 100)}%
                </small>
                {item.latitude != null && item.longitude != null && (
                  <small>
                    {Number(item.latitude).toFixed(5)},
                    {' '}
                    {Number(item.longitude).toFixed(5)}
                  </small>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}