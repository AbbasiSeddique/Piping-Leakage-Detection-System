import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getPipes, type PipeData } from '../api'

export default function RiskHeatmap() {
  const [pipes, setPipes] = useState<PipeData[]>([])
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [filter, setFilter] = useState({ severity: '', material: '', environment: '' })
  const [loading, setLoading] = useState(true)
  const navigate = useNavigate()
  const pageSize = 100

  useEffect(() => {
    setLoading(true)
    getPipes({
      page,
      page_size: pageSize,
      sort_by: 'leak_probability_score',
      sort_desc: true,
      severity: filter.severity || undefined,
      material: filter.material || undefined,
      environment: filter.environment || undefined,
    })
      .then(res => {
        setPipes(res.data)
        setTotal(res.total)
      })
      .finally(() => setLoading(false))
  }, [page, filter])

  const getRiskColor = (score: number) => {
    if (score > 0.7) return 'bg-purple-500'
    if (score > 0.55) return 'bg-red-500'
    if (score > 0.4) return 'bg-orange-500'
    if (score > 0.25) return 'bg-yellow-500'
    return 'bg-green-500'
  }

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-white">Risk Heatmap</h2>

      {/* Filters */}
      <div className="flex gap-4 flex-wrap">
        <select
          className="bg-slate-800 text-slate-300 border border-slate-700 rounded-lg px-3 py-2 text-sm"
          value={filter.severity}
          onChange={e => { setFilter(f => ({ ...f, severity: e.target.value })); setPage(1) }}
        >
          <option value="">All Severities</option>
          {['None', 'Low Risk', 'Medium Risk', 'High Risk', 'Critical'].map(s => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <select
          className="bg-slate-800 text-slate-300 border border-slate-700 rounded-lg px-3 py-2 text-sm"
          value={filter.material}
          onChange={e => { setFilter(f => ({ ...f, material: e.target.value })); setPage(1) }}
        >
          <option value="">All Materials</option>
          {['Carbon Steel', 'Stainless Steel 304', 'Stainless Steel 316', 'Ductile Iron', 'PVC', 'HDPE', 'Copper', 'GRP/FRP', 'Titanium Grade 2', 'Inconel 625', 'Duplex Steel 2205', 'Monel 400'].map(m => (
            <option key={m} value={m}>{m}</option>
          ))}
        </select>
        <span className="text-sm text-slate-400 self-center">
          Showing {pipes.length} of {total.toLocaleString()} pipes
        </span>
      </div>

      {/* Legend */}
      <div className="flex gap-4 items-center text-sm text-slate-400">
        <span>Risk Level:</span>
        {[
          { label: 'None', color: 'bg-green-500' },
          { label: 'Low', color: 'bg-yellow-500' },
          { label: 'Medium', color: 'bg-orange-500' },
          { label: 'High', color: 'bg-red-500' },
          { label: 'Critical', color: 'bg-purple-500' },
        ].map(l => (
          <span key={l.label} className="flex items-center gap-1">
            <div className={`w-3 h-3 rounded-sm ${l.color}`} />
            {l.label}
          </span>
        ))}
      </div>

      {/* Heatmap Grid */}
      {loading ? (
        <div className="text-center py-10 text-slate-400">Loading...</div>
      ) : (
        <div className="grid grid-cols-10 md:grid-cols-20 gap-1">
          {pipes.map(pipe => (
            <div
              key={pipe.pipe_id}
              className={`w-full aspect-square rounded-sm ${getRiskColor(pipe.leak_probability_score)} cursor-pointer hover:ring-2 hover:ring-white transition-all`}
              title={`${pipe.pipe_id} | Score: ${(pipe.leak_probability_score * 100).toFixed(1)}% | ${pipe.leak_severity}`}
              onClick={() => navigate(`/pipe/${pipe.pipe_id}`)}
            />
          ))}
        </div>
      )}

      {/* Pagination */}
      <div className="flex justify-center gap-2">
        <button
          className="px-4 py-2 bg-slate-800 text-slate-300 rounded-lg border border-slate-700 disabled:opacity-50"
          disabled={page <= 1}
          onClick={() => setPage(p => p - 1)}
        >
          Previous
        </button>
        <span className="px-4 py-2 text-sm text-slate-400">
          Page {page} of {Math.ceil(total / pageSize)}
        </span>
        <button
          className="px-4 py-2 bg-slate-800 text-slate-300 rounded-lg border border-slate-700 disabled:opacity-50"
          disabled={page >= Math.ceil(total / pageSize)}
          onClick={() => setPage(p => p + 1)}
        >
          Next
        </button>
      </div>
    </div>
  )
}
