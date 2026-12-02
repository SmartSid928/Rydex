import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { FiAlertTriangle, FiArrowUpRight, FiCheckCircle, FiMap, FiTarget, FiTrendingUp, FiVideo } from 'react-icons/fi'
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import StatsCard from '../components/StatsCard'
import ChartCard from '../components/ChartCard'
import HealthScore from '../components/HealthScore'
import MapComponent from '../components/MapComponent'
import { getDashboard, getMapData } from '../services/api'

const COLORS = ['#ef5d68', '#f5b942', '#10b981']
const EMPTY_CHART = <div className="chart-empty">Data will appear after your first analysis.</div>

export default function Dashboard() {
  const [data, setData] = useState(null)
  const [mapData, setMapData] = useState([])
  const [error, setError] = useState('')
  const [period, setPeriod] = useState('7d')
  useEffect(() => {
    let active = true
    Promise.all([getDashboard({ period }), getMapData()])
      .then(([dashboard, map]) => { if (active) { setData(dashboard); setMapData(map.detections || []) } })
      .catch(() => { if (active) setError('Could not connect to the Rydex API. Start the Flask server to load live data.') })
    return () => { active = false }
  }, [period])
  const summary = data?.summary || {}
  const hasAnalyzedVideos = (summary.total_videos || 0) > 0
  const trend = data?.weekly_trend || []
  const healthTrend = data?.health_trend || []
  const severity = data?.severity_distribution || []
  const types = data?.damage_distribution || []
  return <div className="page-stack">
    <div className="page-title-row"><div><span className="eyebrow">YOUR ROAD NETWORK</span><h1>Good morning, Jordan <span className="wave">✳</span></h1><p>Here’s what’s happening across your monitored roads.</p></div><div className="title-actions"><select aria-label="Dashboard date range" value={period} onChange={e => setPeriod(e.target.value)}><option value="7d">Last 7 days</option><option value="30d">Last 30 days</option><option value="all">All time</option></select><Link to="/upload" className="button button-primary"><FiVideo /> Analyze video</Link></div></div>
    {error && <div className="notice notice-error">{error}</div>}
    <div className="stats-grid"><StatsCard label="Videos analyzed" value={summary.total_videos ?? 0} icon={FiVideo} tone="blue" /><StatsCard label="Issues detected" value={summary.total_detections ?? 0} icon={FiTarget} tone="cyan" /><StatsCard label="Potholes" value={summary.potholes ?? 0} icon={FiAlertTriangle} tone="amber" /><StatsCard label="Cracks" value={summary.cracks ?? 0} icon={FiAlertTriangle} tone="amber" /><StatsCard label="Road health" value={hasAnalyzedVideos ? `${data.health_score.score}/100` : '—'} icon={FiTrendingUp} tone="cyan" /><StatsCard label="High priority" value={summary.high_severity ?? 0} icon={FiCheckCircle} tone="red" /></div>
    <div className="dashboard-main-grid"><ChartCard title="Road health score" subtitle="Network-wide condition snapshot"><HealthScore score={hasAnalyzedVideos ? data?.health_score?.score : null} /></ChartCard><ChartCard title="Issues by severity" subtitle="Current detection distribution"><div className="pie-layout">{severity.length ? <ResponsiveContainer width="58%" height={190}><PieChart><Pie data={severity} dataKey="count" nameKey="severity" innerRadius={56} outerRadius={82} paddingAngle={4}>{severity.map((entry, i) => <Cell key={entry.severity} fill={COLORS[['high', 'medium', 'low'].indexOf(entry.severity)] || COLORS[i % 3]} />)}</Pie><Tooltip contentStyle={{ background: '#131b2d', border: '1px solid #29334a', borderRadius: 12, color: '#f8fafc' }} /></PieChart></ResponsiveContainer> : EMPTY_CHART}<div className="pie-legend">{['high', 'medium', 'low'].map((level, i) => <div key={level}><i style={{ background: COLORS[i] }} /><span>{level} severity</span><b>{severity.find(s => s.severity === level)?.count ?? 0}</b></div>)}</div></div></ChartCard></div>
    <div className="dashboard-main-grid chart-row"><ChartCard title="Detection activity" subtitle="Issues found over time"><div className="chart-area">{trend.length ? <ResponsiveContainer width="100%" height={230}><LineChart data={trend} margin={{ left: -20, right: 6, top: 10 }}><CartesianGrid stroke="#202a3c" vertical={false} /><XAxis dataKey="day" tickLine={false} axisLine={false} tick={{ fill: '#78859b', fontSize: 11 }} /><YAxis tickLine={false} axisLine={false} tick={{ fill: '#78859b', fontSize: 11 }} /><Tooltip contentStyle={{ background: '#131b2d', border: '1px solid #29334a', borderRadius: 12 }} /><Line type="monotone" dataKey="count" stroke="#21c9b3" strokeWidth={2.5} dot={false} activeDot={{ r: 5 }} /></LineChart></ResponsiveContainer> : EMPTY_CHART}</div></ChartCard><ChartCard title="Damage type" subtitle="What the model is finding"><div className="chart-area">{types.length ? <ResponsiveContainer width="100%" height={230}><BarChart data={types} margin={{ left: -20, right: 6, top: 10 }}><CartesianGrid stroke="#202a3c" vertical={false} /><XAxis dataKey="damage_type" tickLine={false} axisLine={false} tick={{ fill: '#78859b', fontSize: 10 }} /><YAxis tickLine={false} axisLine={false} tick={{ fill: '#78859b', fontSize: 11 }} /><Tooltip contentStyle={{ background: '#131b2d', border: '1px solid #29334a', borderRadius: 12 }} /><Bar dataKey="count" fill="#4385f5" radius={[5, 5, 0, 0]} /></BarChart></ResponsiveContainer> : EMPTY_CHART}</div></ChartCard></div>
    <div className="dashboard-main-grid chart-row"><ChartCard title="Road health trend" subtitle="Condition score recorded after each video analysis" className="wide-chart"><div className="chart-area">{healthTrend.length ? <ResponsiveContainer width="100%" height={210}><LineChart data={healthTrend} margin={{ left: -20, right: 6, top: 10 }}><CartesianGrid stroke="#202a3c" vertical={false} /><XAxis dataKey="day" tickLine={false} axisLine={false} tick={{ fill: '#78859b', fontSize: 11 }} /><YAxis domain={[0, 100]} tickLine={false} axisLine={false} tick={{ fill: '#78859b', fontSize: 11 }} /><Tooltip contentStyle={{ background: '#131b2d', border: '1px solid #29334a', borderRadius: 12 }} /><Line type="monotone" dataKey="score" stroke="#4385f5" strokeWidth={2.5} dot={{ r: 3 }} activeDot={{ r: 5 }} /></LineChart></ResponsiveContainer> : EMPTY_CHART}</div></ChartCard></div>
    <ChartCard title="Recent road activity" subtitle="Geolocated detections from your latest video scans" action={<Link to="/map" className="text-link small-link">Open map <FiArrowUpRight /></Link>}><MapComponent points={mapData.slice(0, 80)} className="dashboard-map" /></ChartCard>
    <div className="dashboard-footnote"><FiMap /> Insights update whenever a new video finishes processing.</div>
  </div>
}
