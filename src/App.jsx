import { lazy, Suspense, useState } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import Sidebar from './components/Sidebar'
import Navbar from './components/Navbar'

const Home = lazy(() => import('./pages/Home'))
const Dashboard = lazy(() => import('./pages/Dashboard'))
const Upload = lazy(() => import('./pages/Upload'))
const MapPage = lazy(() => import('./pages/MapPage'))
const Gallery = lazy(() => import('./pages/Gallery'))
const Reports = lazy(() => import('./pages/Reports'))
const VideoReport = lazy(() => import('./pages/VideoReport'))

function Shell({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [dark, setDark] = useState(true)
  const location = useLocation()

  return (
    <div className={`app-shell ${dark ? '' : 'light-theme'}`}>
      <Sidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <div className="main-column">
        <Navbar
          onMenu={() => setSidebarOpen(true)}
          dark={dark}
          onTheme={() => setDark(!dark)}
        />

        <AnimatePresence mode="wait">
          <motion.main
            key={location.pathname}
            className="page-content"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -5 }}
            transition={{ duration: 0.2 }}
          >
            {children}
          </motion.main>
        </AnimatePresence>
      </div>
    </div>
  )
}

function App() {
  return (
    <Suspense
      fallback={
        <div className="loading-screen">
          Loading Rydex…
        </div>
      }
    >
      <Routes>
        <Route path="/" element={<Home />} />

        <Route
          path="/dashboard"
          element={<Shell><Dashboard /></Shell>}
        />

        <Route
          path="/upload"
          element={<Shell><Upload /></Shell>}
        />

        <Route
          path="/map"
          element={<Shell><MapPage /></Shell>}
        />

        <Route
          path="/gallery"
          element={<Shell><Gallery /></Shell>}
        />

        <Route
          path="/reports"
          element={<Shell><Reports /></Shell>}
        />

        {/* Individual video report */}
        <Route
          path="/reports/video/:videoId"
          element={<Shell><VideoReport /></Shell>}
        />

        <Route
          path="*"
          element={<Navigate to="/" replace />}
        />
      </Routes>
    </Suspense>
  )
}

export default App