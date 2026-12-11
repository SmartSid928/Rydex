
import { useEffect, useRef, useState } from 'react'
import { FiCheck, FiFile, FiMapPin, FiUploadCloud, FiX } from 'react-icons/fi'
import { Link } from 'react-router-dom'
import { uploadVideo } from '../services/api'

function formatSize(bytes) {
  return bytes < 1024 * 1024
    ? `${(bytes / 1024).toFixed(0)} KB`
    : `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function VideoFileRow({ file, onRemove }) {
  const [previewUrl, setPreviewUrl] = useState('')
  const [duration, setDuration] = useState(null)

  useEffect(() => {
    const url = URL.createObjectURL(file)
    setPreviewUrl(url)
    return () => URL.revokeObjectURL(url)
  }, [file])

  const formatDuration = seconds =>
    `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`

  return (
    <div className="file-row">
      {previewUrl ? (
        <video
          className="file-preview"
          src={previewUrl}
          muted
          preload="metadata"
          onLoadedMetadata={event => setDuration(event.currentTarget.duration)}
        />
      ) : (
        <span className="file-icon"><FiFile /></span>
      )}

      <div className="file-info">
        <b>{file.name}</b>
        <small>
          {formatSize(file.size)}
          {duration != null && Number.isFinite(duration)
            ? ` · ${formatDuration(duration)}`
            : ''}
        </small>
      </div>

      <button
        className="icon-btn"
        onClick={onRemove}
        aria-label={`Remove ${file.name}`}
      >
        <FiX />
      </button>
    </div>
  )
}

export default function Upload() {
  const inputRef = useRef(null)

  const [files, setFiles] = useState([])
  const [location, setLocation] = useState(null)
  const [locating, setLocating] = useState(false)
  const [error, setError] = useState('')
  const [toast, setToast] = useState('')
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState(0)
  const [results, setResults] = useState([])

  useEffect(() => {
    if (!toast) return undefined
    const timer = window.setTimeout(() => setToast(''), 4000)
    return () => window.clearTimeout(timer)
  }, [toast])

  const addFiles = selected => {
    setError('')

    const accepted = Array.from(selected).filter(file =>
      /\.(mp4|mov|avi)$/i.test(file.name)
    )

    if (accepted.length !== selected.length) {
      setError('Only MP4, MOV, and AVI videos are supported.')
    }

    setFiles(prev => [
      ...prev,
      ...accepted.filter(file =>
        !prev.some(item => item.name === file.name && item.size === file.size)
      )
    ])
  }

  const getCurrentLocation = () => {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('Geolocation is not supported by this browser.'))
        return
      }

      setLocating(true)

      navigator.geolocation.getCurrentPosition(
        ({ coords }) => {
          const gps = {
            latitude: coords.latitude,
            longitude: coords.longitude,
            accuracy: coords.accuracy
          }

          setLocation(gps)
          setLocating(false)
          resolve(gps)
        },
        () => {
          setLocating(false)
          reject(
            new Error(
              'Could not get your location. Allow location permission in your browser and try again.'
            )
          )
        },
        {
          enableHighAccuracy: true,
          timeout: 20000,
          maximumAge: 0
        }
      )
    })
  }

  const locate = async () => {
    setError('')

    try {
      await getCurrentLocation()
      setToast('GPS location attached successfully.')
    } catch (err) {
      setError(err.message)
    }
  }

  const analyze = async () => {
    if (!files.length || busy) return

    setBusy(true)
    setResults([])
    setProgress(0)
    setError('')

    const completed = []

    try {
      // Always obtain GPS before uploading if it has not been attached.
      let gps = location

      if (!gps) {
        setToast('Getting your GPS location...')
        gps = await getCurrentLocation()
      }

      for (let i = 0; i < files.length; i++) {
        const formData = new FormData()

        formData.append('video', files[i])
        formData.append('latitude', String(gps.latitude))
        formData.append('longitude', String(gps.longitude))

        try {
          const result = await uploadVideo(formData, event => {
            const current = Math.round(
              ((i + (event.total ? event.loaded / event.total : 0)) /
                files.length) * 100
            )
            setProgress(current)
          })

          completed.push({
            name: files[i].name,
            status: 'complete',
            message: result.message || 'Video analyzed.'
          })

          setToast(result.message || 'Video analysis complete.')
        } catch (err) {
  console.error('RYDEX UPLOAD ERROR:', {
    message: err.message,
    status: err.response?.status,
    response: err.response?.data,
    code: err.code
  })

  const serverMessage =
    err.response?.data?.error ||
    err.response?.data?.message

  completed.push({
    name: files[i].name,
    status: 'error',
    message: serverMessage
      ? `Server error (${err.response?.status || 'unknown'}): ${serverMessage}`
      : `Upload error: ${err.message} (${err.code || 'no error code'})`
  })
}

        setResults([...completed])
      }

      setProgress(100)
    } catch (err) {
      setError(err.message || 'Could not obtain GPS location. Upload cancelled.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="page-stack upload-page">
      {toast && <div className="toast-message" role="status">{toast}</div>}

      <div className="page-title-row">
        <div>
          <span className="eyebrow">VIDEO ANALYSIS</span>
          <h1>Turn a drive into insight.</h1>
          <p>Upload road footage and let Rydex find what needs attention.</p>
        </div>
        <Link to="/dashboard" className="text-link">
          Back to overview <FiCheck />
        </Link>
      </div>

      <div className="upload-layout">
        <div className="panel upload-panel">
          <div
            className={`drop-zone ${files.length ? 'has-files' : ''}`}
            onDragOver={e => e.preventDefault()}
            onDrop={e => {
              e.preventDefault()
              addFiles(e.dataTransfer.files)
            }}
            onClick={() => inputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={e => {
              if (e.key === 'Enter') inputRef.current?.click()
            }}
          >
            <input
              ref={inputRef}
              type="file"
              accept="video/mp4,video/quicktime,video/x-msvideo,.mp4,.mov,.avi"
              multiple
              hidden
              onChange={e => {
                addFiles(e.target.files)
                e.target.value = ''
              }}
            />

            <span className="drop-icon"><FiUploadCloud /></span>
            <h2>Drop your road videos here</h2>
            <p>Or <b>browse files</b> from your device</p>
            <small>MP4, MOV, AVI · multiple files supported</small>
          </div>

          {files.length > 0 && (
            <div className="file-list">
              {files.map((file, i) => (
                <VideoFileRow
                  key={`${file.name}-${file.size}-${i}`}
                  file={file}
                  onRemove={() =>
                    setFiles(items => items.filter((_, n) => n !== i))
                  }
                />
              ))}
            </div>
          )}

          {error && <div className="notice notice-error">{error}</div>}

          {busy && (
            <div className="upload-progress">
              <div>
                <span>Uploading and analyzing</span>
                <b>{progress}%</b>
              </div>
              <div className="progress-track">
                <span style={{ width: `${progress}%` }} />
              </div>
            </div>
          )}

          {results.length > 0 && (
            <div className="result-list">
              {results.map((result, index) => (
                <div key={index} className={`result-row ${result.status}`}>
                  <FiCheck />
                  <div>
                    <b>{result.name}</b>
                    <small>{result.message}</small>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="upload-submit">
            <span>GPS location is required for mapped uploads.</span>
            <button
              className="button button-primary"
              disabled={!files.length || busy || locating}
              onClick={analyze}
            >
              {busy
                ? 'Analyzing…'
                : `Analyze ${files.length || ''} ${
                    files.length === 1 ? 'video' : 'videos'
                  }`}
            </button>
          </div>
        </div>

        <aside className="upload-aside">
          <div className="panel location-panel">
            <span className="aside-icon"><FiMapPin /></span>
            <h3>Add location context</h3>
            <p>
              Attach your current GPS coordinates to your uploaded video.
            </p>

            {location ? (
              <div className="location-confirm">
                <FiCheck />
                Location attached
                <small>
                  {location.latitude.toFixed(5)}, {location.longitude.toFixed(5)}
                </small>
                <small>
                  Accuracy: approximately {Math.round(location.accuracy)} metres
                </small>
              </div>
            ) : (
              <button
                className="button button-outline full-button"
                disabled={locating || busy}
                onClick={locate}
              >
                {locating ? 'Finding location…' : 'Use my location'}
              </button>
            )}
          </div>

          <div className="panel process-panel">
            <span className="eyebrow">WHAT HAPPENS NEXT</span>
            <ol>
              <li>
                <i>01</i>
                <span>
                  <b>Frames extracted</b>
                  <small>Video is sampled for road imagery.</small>
                </span>
              </li>
              <li>
                <i>02</i>
                <span>
                  <b>AI detection runs</b>
                  <small>Damage is classified and scored.</small>
                </span>
              </li>
              <li>
                <i>03</i>
                <span>
                  <b>Insights are mapped</b>
                  <small>Results appear in your workspace.</small>
                </span>
              </li>
            </ol>
          </div>
        </aside>
      </div>
    </div>
  )
}
