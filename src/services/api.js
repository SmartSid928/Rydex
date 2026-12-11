
import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://127.0.0.1:5000/api',
  timeout: 180000
})

export const getDashboard = (params = {}) =>
  api.get('/dashboard', { params }).then(({ data }) => data)

export const getDetections = (params = {}) =>
  api.get('/detections', { params }).then(({ data }) => data)

export const getMapData = (params = {}) =>
  api.get('/map-data', { params }).then(({ data }) => data)

export const getReports = () =>
  api.get('/reports').then(({ data }) => data)

export const getHealthScore = () =>
  api.get('/health-score').then(({ data }) => data)

export const uploadVideo = (formData, onUploadProgress) =>
  api.post('/upload-video', formData, {
    headers: {
      'Content-Type': 'multipart/form-data'
    },
    onUploadProgress
  }).then(({ data }) => data)

export const assetUrl = (path) =>
  path
    ? (/^https?:\/\//i.test(path)
        ? path
        : `${api.defaults.baseURL.replace(/\/api$/, '')}/${path.replace(/^\/+/, '')}`)
    : ''

export const getVideoReport = (videoId) =>
  api.get(`/videos/${videoId}/report`).then(({ data }) => data)

export default api
