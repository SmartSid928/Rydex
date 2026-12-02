import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { FiArrowRight, FiCheck, FiChevronRight, FiCpu, FiMapPin, FiPlay, FiShield, FiTrendingUp, FiUploadCloud } from 'react-icons/fi'
import { Brand } from '../components/Brand'

const features = [
  { icon: FiCpu, title: 'AI that sees the details', text: 'Spot potholes, cracks, and surface damage from everyday road video.' },
  { icon: FiMapPin, title: 'Every issue, on the map', text: 'Turn detections into a precise, location-aware view of your network.' },
  { icon: FiTrendingUp, title: 'From evidence to action', text: 'Understand severity and track road health with clear, useful analytics.' }
]

export default function Home() {
  return <div className="landing">
    <header className="landing-nav"><Brand /><nav><a href="#features">Platform</a><a href="#how">How it works</a><a href="#about">About</a></nav><Link to="/dashboard" className="button button-outline">Open dashboard <FiArrowRight /></Link></header>
    <main>
      <section className="hero">
        <div className="hero-grid" />
        <motion.div className="hero-copy" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .6 }}>
          <div className="hero-kicker"><span className="kicker-spark">✳</span> INTELLIGENCE FOR BETTER ROADS</div>
          <h1>AI-powered<br /><span>road intelligence.</span></h1>
          <p>Transform road videos into actionable insights with automated damage detection, precise mapping, and analytics built for the people who keep cities moving.</p>
          <div className="hero-actions"><Link to="/upload" className="button button-primary">Analyze a video <FiArrowRight /></Link><Link to="/dashboard" className="button button-quiet"><FiPlay /> Explore dashboard</Link></div>
          <div className="hero-proof"><span className="proof-avatars"><i>JD</i><i>MK</i><i>AR</i></span><span>Built for teams improving<br /><b>the roads we all travel.</b></span></div>
        </motion.div>
        <motion.div className="hero-visual" initial={{ opacity: 0, scale: .96 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: .7, delay: .12 }}>
          <div className="visual-glow" /><div className="mock-window">
            <div className="mock-top"><span className="mock-logo">R</span><b>Network overview</b><span className="mock-live"><i /> Preview</span></div>
            <div className="mock-content"><div className="mock-stat-row"><div><small>ROAD HEALTH</small><strong>86<span>/100</span></strong><em>↑ 4.2% this month</em></div><div className="mock-spark"><svg viewBox="0 0 170 54"><path d="M1 43 C20 36 23 43 39 29S61 35 76 25 99 30 111 16 132 28 146 12 161 17 169 4" fill="none" stroke="#27d5c1" strokeWidth="2.5"/><path d="M1 43 C20 36 23 43 39 29S61 35 76 25 99 30 111 16 132 28 146 12 161 17 169 4V54H1Z" fill="url(#fade)" opacity=".18"/><defs><linearGradient id="fade" x1="0" x2="0" y1="0" y2="1"><stop stopColor="#27d5c1"/><stop offset="1" stopColor="#27d5c1" stopOpacity="0"/></linearGradient></defs></svg></div></div>
              <div className="mock-map"><div className="map-roads"><span /><span /><span /><span /><span /></div><div className="mock-pin pin-a">•</div><div className="mock-pin pin-b">•</div><div className="mock-pin pin-c">•</div><div className="mock-map-tag"><span className="online-dot" /> 24 issues mapped</div><div className="map-watermark">© OpenStreetMap</div></div>
              <div className="mock-bottom"><div><span className="mock-dot red" /> High severity<strong>08</strong></div><div><span className="mock-dot amber" /> Needs review<strong>16</strong></div><div><span className="mock-dot green" /> Resolved<strong>42</strong></div></div></div>
          </div><div className="float-card"><span className="float-icon"><FiCheck /></span><span><b>New detection mapped</b><small>Oak Street · just now</small></span><FiChevronRight className="float-arrow" /></div>
        </motion.div>
        <div className="hero-footnote"><span>01 — ROAD NETWORK INSIGHTS</span><span>DRIVE SMARTER. DETECT FASTER.</span></div>
      </section>
      <section className="landing-stats"><div><strong>Every mile</strong><span>becomes measurable</span></div><div><strong>One workflow</strong><span>from video to action</span></div><div><strong>Built for cities</strong><span>and the teams behind them</span></div></section>
      <section id="features" className="feature-section"><div className="section-intro"><span className="eyebrow">A CLEARER VIEW OF THE ROAD</span><h2>Make every drive<br />count for more.</h2><p>Rydex helps road teams catch problems earlier, understand where they matter, and move maintenance forward with confidence.</p></div><div className="feature-grid">{features.map(({ icon: Icon, title, text }, i) => <motion.article key={title} className="feature-card" initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * .12 }}><span className="feature-icon"><Icon /></span><span className="feature-index">0{i + 1}</span><h3>{title}</h3><p>{text}</p></motion.article>)}</div></section>
      <section id="how" className="how-section"><div><span className="eyebrow">SIMPLE BY DESIGN</span><h2>From the street<br />to a smarter plan.</h2><p>Use the footage your team already captures. Rydex does the heavy lifting and gives everyone a clearer next step.</p><Link to="/upload" className="text-link">Start with a video <FiArrowRight /></Link></div><div className="steps">{[['01', 'Capture', 'Record a road video on your phone.'], ['02', 'Analyze', 'AI scans frames for damage and severity.'], ['03', 'Prioritize', 'See issues in context and plan what comes next.']].map(([n, title, text]) => <div className="step" key={n}><span>{n}</span><div><b>{title}</b><p>{text}</p></div><FiArrowRight /></div>)}</div></section>
      <section id="about" className="cta-section"><div><span className="eyebrow">BETTER ROADS START WITH BETTER INSIGHT</span><h2>Let’s make the next<br />mile a better one.</h2></div><Link to="/upload" className="button button-light">Analyze your first video <FiArrowRight /></Link><FiShield className="cta-watermark" /></section>
    </main>
    <footer className="landing-footer"><Brand /><span>Drive Smarter. Detect Faster.</span><small>© 2026 Rydex. Road intelligence for what’s next.</small></footer>
  </div>
}
