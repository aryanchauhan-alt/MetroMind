import { Routes, Route } from 'react-router-dom'
import ThonikNav from './components/ui/ThonikNav'
import LandingPage from './pages/LandingPage'
import TheoryPage from './pages/TheoryPage'
import RoutingPage from './pages/RoutingPage'
import AlgorithmsPage from './pages/AlgorithmsPage'
import ComparisonPage from './pages/ComparisonPage'
import DashboardPage from './pages/DashboardPage'
import AnalyticsPage from './pages/AnalyticsPage'
import ReplayPage from './pages/ReplayPage'

function App() {
  return (
    <div className="flex flex-col min-h-screen bg-thonik-white text-thonik-black overflow-hidden relative selection:bg-thonik-accent selection:text-thonik-black">
      <ThonikNav />
      <main className="flex-1 w-full relative">
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/theory" element={<TheoryPage />} />
          <Route path="/routing" element={<RoutingPage />} />
          <Route path="/algorithms" element={<AlgorithmsPage />} />
          <Route path="/comparison" element={<ComparisonPage />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/analytics" element={<AnalyticsPage />} />
          <Route path="/replay" element={<ReplayPage />} />
        </Routes>
      </main>
    </div>
  )
}

export default App
