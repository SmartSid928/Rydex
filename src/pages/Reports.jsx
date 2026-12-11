import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  FiDownload,
  FiFileText,
  FiVideo,
  FiExternalLink,
  FiMapPin
} from 'react-icons/fi'
import { getReports } from '../services/api'
import api from '../services/api'

export default function Reports() {
  const [report, setReport] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState('')

  useEffect(() => {
    getReports()
      .then(setReport)
      .catch(() =>
        setError('Could not load report data. Check that the Flask API is running.')
      )
  }, [])

  const download = async (format) => {
    setBusy(format)
    setError('')

    try {
      const { data } = await api.get(`/reports/${format}`, {
        responseType: 'blob'
      })

      const url = URL.createObjectURL(data)
      const link = document.createElement('a')

      link.href = url
      link.download = `rydex-road-report.${format === 'pdf' ? 'pdf' : 'csv'}`
      link.click()

      URL.revokeObjectURL(url)
    } catch {
      setError(
        `Unable to generate ${format.toUpperCase()} report. Check that the API is running.`
      )
    } finally {
      setBusy('')
    }
  }

  const videos = report?.videos || []

  return (
    <div className="page-stack">

      <div className="page-title-row">
        <div>
          <span className="eyebrow">SHAREABLE INSIGHTS</span>
          <h1>Reports that move work forward.</h1>
          <p>
            Export a clear snapshot of road conditions and detected issues.
          </p>
        </div>
      </div>

      {error && <div className="notice notice-error">{error}</div>}

      {/* NETWORK REPORT */}
      <div className="report-layout">

        <section className="panel report-summary">
          <span className="report-icon">
            <FiFileText />
          </span>

          <span className="eyebrow">NETWORK CONDITION REPORT</span>

          <h2>
            Road intelligence
            <br />
            summary
          </h2>

          <p>
            A current overview of your network health, detections, and issue
            severity. Generate a PDF for sharing or a CSV for deeper analysis.
          </p>

          <div className="report-rule" />

          <div className="report-facts">
            <div>
              <small>VIDEOS ANALYZED</small>
              <b>{report?.summary?.total_videos ?? '—'}</b>
            </div>

            <div>
              <small>DETECTIONS</small>
              <b>{report?.summary?.total_detections ?? '—'}</b>
            </div>

            <div>
              <small>ROAD HEALTH</small>
              <b>
                {report?.health_score?.score ?? '—'}
                <i>/100</i>
              </b>
            </div>
          </div>

          <div className="report-actions">
            <button
              className="button button-primary"
              disabled={!!busy}
              onClick={() => download('pdf')}
            >
              <FiDownload />
              {busy === 'pdf' ? 'Preparing PDF…' : 'Download PDF'}
            </button>

            <button
              className="button button-outline"
              disabled={!!busy}
              onClick={() => download('csv')}
            >
              <FiDownload />
              {busy === 'csv' ? 'Preparing CSV…' : 'Export CSV'}
            </button>
          </div>
        </section>

        <aside className="report-aside">

          <div className="panel">
            <span className="eyebrow">IN THIS REPORT</span>

            <ul className="report-checklist">
              {[
                'Detection summary & severity split',
                'Road health score & status',
                'Geographic coordinates',
                'AI maintenance recommendations'
              ].map(text => (
                <li key={text}>
                  <span>✓</span>
                  {text}
                </li>
              ))}
            </ul>
          </div>

          <div className="recommendation-card">
            <span className="eyebrow">AI RECOMMENDATION</span>

            <h3>
              {report?.recommendations?.[0] ||
                'Your network is ready for its first scan.'}
            </h3>

            <p>
              Recommendations are based on the severity and concentration of
              mapped detections.
            </p>
          </div>

        </aside>
      </div>

      {/* UPLOADED VIDEOS */}
      <section className="panel uploaded-videos-section">

        <div className="page-title-row">
          <div>
            <span className="eyebrow">VIDEO HISTORY</span>
            <h2>Uploaded videos</h2>
            <p>
              View individual analysis reports and recorded GPS locations.
            </p>
          </div>

          <span className="report-icon">
            <FiVideo />
          </span>
        </div>

        {!report ? (
          <p>Loading uploaded videos...</p>
        ) : videos.length === 0 ? (
          <p>No uploaded videos found. Upload a road video to get started.</p>
        ) : (
          <div className="report-checklist">
            {videos.map(video => (
              <div className="report-video-item" key={video.id}>

                <div>
                  <strong>{video.file_name}</strong>

                  <small>
                    Video #{video.id} ·{' '}
                    {video.upload_date
                      ? new Date(video.upload_date).toLocaleDateString()
                      : 'Date unavailable'}
                  </small>

                  <small>
                    Status: {video.status}
                  </small>

                  {video.latitude != null &&
                    video.longitude != null && (
                      <small>
                        <FiMapPin />
                        {' '}
                        {Number(video.latitude).toFixed(5)},
                        {' '}
                        {Number(video.longitude).toFixed(5)}
                      </small>
                    )}
                </div>

                <Link
                  to={`/reports/video/${video.id}`}
                  className="button button-outline"
                >
                  View Report <FiExternalLink />
                </Link>

              </div>
            ))}
          </div>
        )}

      </section>

    </div>
  )
}