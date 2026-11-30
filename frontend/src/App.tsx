import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import Dashboard from './pages/Dashboard'
import Portfolio from './pages/Portfolio'
import Family from './pages/Family'
import Will from './pages/Will'
import Advisor from './pages/Advisor'
import LivePortfolio from './pages/LivePortfolio'
import Afterlife from './pages/Afterlife'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="portfolio" element={<Portfolio />} />
          <Route path="live-portfolio" element={<LivePortfolio />} />
          <Route path="family" element={<Family />} />
          <Route path="will" element={<Will />} />
          <Route path="advisor" element={<Advisor />} />
          <Route path="afterlife" element={<Afterlife />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
