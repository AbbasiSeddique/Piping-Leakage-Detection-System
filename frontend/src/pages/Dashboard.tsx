import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'
import { AlertTriangle, Shield, Clock, Droplets, Activity } from 'lucide-react'
import { getDashboardStats, getPipes, type DashboardStats, type PipeData } from '../api'

const SEVERITY_COLORS: Record<string, string> = {
  'None': '#22c55e',
  'Low Risk': '#eab308',
  'Medium Risk': '#f97316',
  'High Risk': '#ef4444',
  'Critical': '#a855f7',
}

function StatCard({ icon: Icon, label, value, sub, color }: {
  icon: any; label: string; value: string | number; sub?: string; color: string;
}) {
  return (
    <div className="bg-slate-800 rounded-xl p-5 border border-slate-700">
      <div className="flex items-center gap-3 mb-3">
        <div className={`p-2 rounded-lg ${color}`}>
          <Icon size={20} className="text-white" />
        </div>
        <span className="text-sm text-slate-400">{label}</span>
      </div>
      <div className="text-2xl font-bold text-white">{value}</div>
      {sub && <div className="text-sm text-slate-500 mt-1">{sub}</div>}
    </div>
  )
}

export default function Dashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [topRisk, setTopRisk] = useState<PipeData[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const navigate = useNavigate()

  useEffect(() => {
    Promise.all([
      getDashboardStats(),
      getPipes({ page: 1, page_size: 10, sort_by: 'leak_probability_score', sort_desc: true }),
    ])
      .then(([s, p]) => {
        setStats(s)
        setTopRisk(p.data)
      })
      .catch(e => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <div className="text-center py-20 text-slate-400">Loading dashboard...</div>
  if (error) return <div className="text-center py-20 text-red-400">Error: {error}</div>
  if (!stats) return null

  const severityData = Object.entries(stats.severity_distribution).map(([name, value]) => ({
    name, value,
  }))

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-white">Facility Overview</h2>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <StatCard icon={Activity} label="Total Pipes" value={stats.total_pipes.toLocaleString()} color="bg-blue-600" />
        <StatCard icon={Droplets} label="Leaks Detected" value={stats.leak_count} sub={`${(stats.leak_rate * 100).toFixed(1)}% rate`} color="bg-red-600" />
        <StatCard icon={AlertTriangle} label="High Risk" value={stats.high_risk_count} color="bg-orange-600" />
        <StatCard icon={AlertTriangle} label="Critical" value={stats.critical_count} color="bg-purple-600" />
        <StatCard icon={Clock} label="Avg RUL" value={`${stats.avg_remaining_life.toFixed(0)} yr`} color="bg-cyan-600" />
        <StatCard icon={Shield} label="Safe Pipes" value={stats.severity_distribution['None'] || 0} color="bg-green-600" />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Severity Pie Chart */}
        <div className="bg-slate-800 rounded-xl p-5 border border-slate-700">
          <h3 className="text-lg font-semibold text-white mb-4">Severity Distribution</h3>
          <ResponsiveContainer width="100%" height={280}>
            <PieChart>
              <Pie data={severityData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={100} label={({ name, percent }) => `${name} (${((percent ?? 0) * 100).toFixed(1)}%)`}>
                {severityData.map((entry) => (
                  <Cell key={entry.name} fill={SEVERITY_COLORS[entry.name] || '#6b7280'} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Top Risk Bar Chart */}
        <div className="bg-slate-800 rounded-xl p-5 border border-slate-700">
          <h3 className="text-lg font-semibold text-white mb-4">Top 10 Highest Risk Pipes</h3>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={topRisk.slice(0, 10)} layout="vertical">
              <XAxis type="number" domain={[0, 1]} tick={{ fill: '#94a3b8', fontSize: 12 }} />
              <YAxis type="category" dataKey="pipe_id" width={100} tick={{ fill: '#94a3b8', fontSize: 11 }} />
              <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8 }} />
              <Bar dataKey="leak_probability_score" fill="#ef4444" radius={[0, 4, 4, 0]} name="Risk Score" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Top Risk Table */}
      <div className="bg-slate-800 rounded-xl p-5 border border-slate-700">
        <h3 className="text-lg font-semibold text-white mb-4">High Risk Pipe Segments</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-slate-400 border-b border-slate-700">
                <th className="pb-3 pr-4">Pipe ID</th>
                <th className="pb-3 pr-4">Material</th>
                <th className="pb-3 pr-4">Fluid</th>
                <th className="pb-3 pr-4">Environment</th>
                <th className="pb-3 pr-4">Age (yr)</th>
                <th className="pb-3 pr-4">Wall %</th>
                <th className="pb-3 pr-4">Risk Score</th>
                <th className="pb-3">Severity</th>
              </tr>
            </thead>
            <tbody>
              {topRisk.map(pipe => (
                <tr
                  key={pipe.pipe_id}
                  className="border-b border-slate-700/50 hover:bg-slate-700/30 cursor-pointer transition-colors"
                  onClick={() => navigate(`/pipe/${pipe.pipe_id}`)}
                >
                  <td className="py-3 pr-4 text-blue-400 font-mono">{pipe.pipe_id}</td>
                  <td className="py-3 pr-4 text-slate-300">{pipe.pipe_material}</td>
                  <td className="py-3 pr-4 text-slate-300">{pipe.fluid_type}</td>
                  <td className="py-3 pr-4 text-slate-300">{pipe.environment}</td>
                  <td className="py-3 pr-4 text-slate-300">{pipe.pipe_age_years?.toFixed(1)}</td>
                  <td className="py-3 pr-4 text-slate-300">{pipe.remaining_wall_pct?.toFixed(1)}%</td>
                  <td className="py-3 pr-4">
                    <div className="flex items-center gap-2">
                      <div className="w-16 h-2 bg-slate-700 rounded-full">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${(pipe.leak_probability_score * 100).toFixed(0)}%`,
                            background: pipe.leak_probability_score > 0.7 ? '#ef4444' : pipe.leak_probability_score > 0.4 ? '#f97316' : '#22c55e',
                          }}
                        />
                      </div>
                      <span className="text-slate-300">{(pipe.leak_probability_score * 100).toFixed(1)}%</span>
                    </div>
                  </td>
                  <td className="py-3">
                    <span
                      className="px-2 py-1 rounded-full text-xs font-medium"
                      style={{
                        background: `${SEVERITY_COLORS[pipe.leak_severity] || '#6b7280'}20`,
                        color: SEVERITY_COLORS[pipe.leak_severity] || '#6b7280',
                      }}
                    >
                      {pipe.leak_severity}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
