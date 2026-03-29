import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'
import { getPipeDetail, type PredictionResult } from '../api'

const SEVERITY_COLORS: Record<string, string> = {
  'None': '#22c55e', 'Low Risk': '#eab308', 'Medium Risk': '#f97316',
  'High Risk': '#ef4444', 'Critical': '#a855f7',
}

function FeatureGroup({ title, data }: { title: string; data: [string, any][] }) {
  return (
    <div className="bg-slate-800 rounded-xl p-4 border border-slate-700">
      <h4 className="text-sm font-semibold text-slate-400 mb-3 uppercase tracking-wide">{title}</h4>
      <div className="grid grid-cols-2 gap-2">
        {data.map(([key, val]) => (
          <div key={key} className="flex justify-between text-sm">
            <span className="text-slate-500 truncate mr-2">{key.replace(/_/g, ' ')}</span>
            <span className="text-slate-300 font-mono">{typeof val === 'number' ? val.toFixed(3) : String(val)}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

export default function PipeDetail() {
  const { pipeId } = useParams()
  const navigate = useNavigate()
  const [search, setSearch] = useState(pipeId || '')
  const [pipeData, setPipeData] = useState<any>(null)
  const [prediction, setPrediction] = useState<PredictionResult | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const loadPipe = (id: string) => {
    setLoading(true)
    setError(null)
    getPipeDetail(id)
      .then(res => {
        setPipeData(res.pipe_data)
        setPrediction(res.prediction)
      })
      .catch(e => setError(e.response?.data?.detail || e.message))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    if (pipeId) {
      setSearch(pipeId)
      loadPipe(pipeId)
    }
  }, [pipeId])

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    if (search.trim()) {
      navigate(`/pipe/${search.trim()}`)
    }
  }

  const geometry = pipeData ? Object.entries(pipeData).filter(([k]) =>
    ['pipe_material', 'nps_diameter_inch', 'inner_diameter_mm', 'wall_thickness_mm', 'schedule', 'pipe_length_m', 'pipe_age_years'].includes(k)
  ) : []

  const operating = pipeData ? Object.entries(pipeData).filter(([k]) =>
    ['design_pressure_bar', 'operating_pressure_bar', 'operating_temp_C', 'flow_velocity_ms', 'reynolds_number'].includes(k)
  ) : []

  const degradation = pipeData ? Object.entries(pipeData).filter(([k]) =>
    ['corrosion_rate_mmpy', 'wall_loss_mm', 'remaining_wall_pct', 'hoop_stress_MPa', 'stress_ratio', 'vibration_mm_s'].includes(k)
  ) : []

  const sensors = pipeData ? Object.entries(pipeData).filter(([k]) =>
    ['acoustic_emission_dB', 'temperature_differential_C', 'pressure_fluctuation_bar', 'flow_rate_deviation_pct'].includes(k)
  ) : []

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-white">Pipe Detail</h2>

      {/* Search Bar */}
      <form onSubmit={handleSearch} className="flex gap-3">
        <input
          type="text"
          placeholder="Enter Pipe ID (e.g., PIPE-000042)"
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="flex-1 bg-slate-800 text-white border border-slate-700 rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <button type="submit" className="px-6 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700 transition-colors">
          Search
        </button>
      </form>

      {loading && <div className="text-center py-10 text-slate-400">Loading pipe data...</div>}
      {error && <div className="text-center py-10 text-red-400">Error: {error}</div>}

      {pipeData && (
        <>
          {/* Header with Prediction */}
          <div className="bg-slate-800 rounded-xl p-6 border border-slate-700">
            <div className="flex items-center justify-between flex-wrap gap-4">
              <div>
                <h3 className="text-xl font-bold text-white font-mono">{pipeData.pipe_id}</h3>
                <p className="text-slate-400 mt-1">
                  {pipeData.pipe_material} | {pipeData.fluid_type} | {pipeData.environment}
                </p>
              </div>
              <div className="flex gap-6 text-center">
                <div>
                  <div className="text-3xl font-bold" style={{ color: pipeData.leak_probability_score > 0.5 ? '#ef4444' : pipeData.leak_probability_score > 0.3 ? '#f97316' : '#22c55e' }}>
                    {(pipeData.leak_probability_score * 100).toFixed(1)}%
                  </div>
                  <div className="text-sm text-slate-400">Risk Score</div>
                </div>
                <div>
                  <div className="text-xl font-bold" style={{ color: SEVERITY_COLORS[pipeData.leak_severity] || '#6b7280' }}>
                    {pipeData.leak_severity}
                  </div>
                  <div className="text-sm text-slate-400">Severity</div>
                </div>
                {prediction?.remaining_useful_life_years != null && (
                  <div>
                    <div className="text-xl font-bold text-cyan-400">
                      {prediction.remaining_useful_life_years.toFixed(1)} yr
                    </div>
                    <div className="text-sm text-slate-400">RUL</div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Feature Groups */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FeatureGroup title="Geometry & Identity" data={geometry} />
            <FeatureGroup title="Operating Conditions" data={operating} />
            <FeatureGroup title="Degradation & Stress" data={degradation} />
            <FeatureGroup title="Sensor Readings" data={sensors} />
          </div>

          {/* Risk Factors */}
          {prediction?.top_risk_factors && prediction.top_risk_factors.length > 0 && (
            <div className="bg-slate-800 rounded-xl p-5 border border-slate-700">
              <h4 className="text-lg font-semibold text-white mb-4">Top Risk Factors</h4>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={prediction.top_risk_factors} layout="vertical">
                  <XAxis type="number" tick={{ fill: '#94a3b8', fontSize: 12 }} />
                  <YAxis type="category" dataKey="feature" width={200} tick={{ fill: '#94a3b8', fontSize: 11 }} />
                  <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8 }} />
                  <Bar dataKey="importance" fill="#3b82f6" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Severity Probabilities */}
          {prediction?.severity_probabilities && (
            <div className="bg-slate-800 rounded-xl p-5 border border-slate-700">
              <h4 className="text-lg font-semibold text-white mb-4">Severity Probabilities</h4>
              <div className="flex gap-4 flex-wrap">
                {Object.entries(prediction.severity_probabilities).map(([sev, prob]) => (
                  <div key={sev} className="flex-1 min-w-32">
                    <div className="text-sm text-slate-400 mb-1">{sev}</div>
                    <div className="w-full h-4 bg-slate-700 rounded-full">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${(prob * 100).toFixed(0)}%`,
                          background: SEVERITY_COLORS[sev] || '#6b7280',
                        }}
                      />
                    </div>
                    <div className="text-xs text-slate-500 mt-1">{(prob * 100).toFixed(1)}%</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
