import { Routes, Route, NavLink } from 'react-router-dom'
import { Activity, BarChart3, Search, FlaskConical, Info } from 'lucide-react'
import Dashboard from './pages/Dashboard'
import RiskHeatmap from './pages/RiskHeatmap'
import PipeDetail from './pages/PipeDetail'
import WhatIf from './pages/WhatIf'
import ModelPerformance from './pages/ModelPerformance'

const navItems = [
  { to: '/', label: 'Dashboard', icon: Activity },
  { to: '/heatmap', label: 'Risk Heatmap', icon: BarChart3 },
  { to: '/pipe', label: 'Pipe Lookup', icon: Search },
  { to: '/whatif', label: 'What-If', icon: FlaskConical },
  { to: '/models', label: 'Models', icon: Info },
]

export default function App() {
  return (
    <div className="min-h-screen bg-slate-900">
      {/* Header */}
      <header className="bg-slate-800 border-b border-slate-700 px-6 py-3">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center">
              <Activity size={18} className="text-white" />
            </div>
            <h1 className="text-lg font-semibold text-white">Pipe Leak Detection System</h1>
          </div>
          <nav className="flex gap-1">
            {navItems.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                className={({ isActive }) =>
                  `flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors ${
                    isActive
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-400 hover:text-white hover:bg-slate-700'
                  }`
                }
              >
                <Icon size={16} />
                {label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto p-6">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/heatmap" element={<RiskHeatmap />} />
          <Route path="/pipe" element={<PipeDetail />} />
          <Route path="/pipe/:pipeId" element={<PipeDetail />} />
          <Route path="/whatif" element={<WhatIf />} />
          <Route path="/models" element={<ModelPerformance />} />
        </Routes>
      </main>
    </div>
  )
}
