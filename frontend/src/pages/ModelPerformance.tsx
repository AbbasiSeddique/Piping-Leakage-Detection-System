import { useEffect, useState } from 'react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts'
import { getModelInfo } from '../api'

export default function ModelPerformance() {
  const [info, setInfo] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    getModelInfo()
      .then(setInfo)
      .catch(e => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <div className="text-center py-20 text-slate-400">Loading model info...</div>
  if (error) return <div className="text-center py-20 text-red-400">Error: {error}</div>

  const comparison = info?.model_comparison || {}
  const featureImp = info?.feature_importance || {}

  // Build comparison chart data
  const modelNames = Object.keys(comparison).filter(k => k !== 'test_metrics')
  const metrics = ['Precision', 'Recall', 'F1-Score', 'AUC-ROC', 'AUC-PR']
  const comparisonData = metrics.map(metric => {
    const row: any = { metric }
    modelNames.forEach(model => {
      row[model] = comparison[model]?.[metric] || 0
    })
    return row
  })

  // Feature importance data
  const fiData = Object.entries(featureImp)
    .map(([feature, importance]) => ({ feature: feature.replace(/_/g, ' '), importance: importance as number }))
    .sort((a, b) => b.importance - a.importance)
    .slice(0, 15)

  const colors = ['#3b82f6', '#f97316', '#22c55e']

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-white">Model Performance</h2>

      {/* Status */}
      <div className="bg-slate-800 rounded-xl p-5 border border-slate-700">
        <div className="flex items-center gap-4">
          <div className={`w-3 h-3 rounded-full ${info?.models_loaded ? 'bg-green-500' : 'bg-red-500'}`} />
          <span className="text-slate-300">
            Models: {info?.models_loaded ? 'Loaded' : 'Not Loaded'}
          </span>
          <span className="text-slate-500">|</span>
          <span className="text-slate-400 text-sm">
            {info?.model_names?.join(', ') || 'None'}
          </span>
        </div>
      </div>

      {/* Model Comparison */}
      {comparisonData.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-slate-800 rounded-xl p-5 border border-slate-700">
            <h3 className="text-lg font-semibold text-white mb-4">Model Comparison</h3>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={comparisonData}>
                <XAxis dataKey="metric" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                <YAxis domain={[0, 1]} tick={{ fill: '#94a3b8', fontSize: 12 }} />
                <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8 }} />
                <Legend />
                {modelNames.map((model, i) => (
                  <Bar key={model} dataKey={model} fill={colors[i % colors.length]} radius={[4, 4, 0, 0]} />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Metrics Table */}
          <div className="bg-slate-800 rounded-xl p-5 border border-slate-700">
            <h3 className="text-lg font-semibold text-white mb-4">Detailed Metrics</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-slate-400 border-b border-slate-700">
                    <th className="pb-2 pr-4">Model</th>
                    {metrics.map(m => <th key={m} className="pb-2 pr-4">{m}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {modelNames.map(model => (
                    <tr key={model} className="border-b border-slate-700/50">
                      <td className="py-2 pr-4 text-slate-300 font-medium">{model}</td>
                      {metrics.map(m => (
                        <td key={m} className="py-2 pr-4 text-slate-400 font-mono">
                          {(comparison[model]?.[m] || 0).toFixed(4)}
                        </td>
                      ))}
                    </tr>
                  ))}
                  {comparison.test_metrics && (
                    <tr className="border-t-2 border-blue-700">
                      <td className="py-2 pr-4 text-blue-400 font-medium">Best (Test Set)</td>
                      {metrics.map(m => (
                        <td key={m} className="py-2 pr-4 text-blue-400 font-mono font-bold">
                          {(comparison.test_metrics?.[m] || 0).toFixed(4)}
                        </td>
                      ))}
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Feature Importance */}
      {fiData.length > 0 && (
        <div className="bg-slate-800 rounded-xl p-5 border border-slate-700">
          <h3 className="text-lg font-semibold text-white mb-4">Feature Importance (XGBoost - Top 15)</h3>
          <ResponsiveContainer width="100%" height={400}>
            <BarChart data={fiData} layout="vertical">
              <XAxis type="number" tick={{ fill: '#94a3b8', fontSize: 12 }} />
              <YAxis type="category" dataKey="feature" width={180} tick={{ fill: '#94a3b8', fontSize: 11 }} />
              <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8 }} />
              <Bar dataKey="importance" fill="#3b82f6" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* No models loaded message */}
      {!info?.models_loaded && (
        <div className="bg-yellow-900/20 border border-yellow-700 rounded-xl p-6 text-center">
          <h3 className="text-yellow-400 font-semibold mb-2">Models Not Trained Yet</h3>
          <p className="text-yellow-300/70 text-sm">
            Run the Jupyter notebook <code className="bg-slate-800 px-2 py-0.5 rounded">Piping_Leak_Detection_Complete.ipynb</code> to train models.
            Once trained, the model artifacts will be loaded automatically on server restart.
          </p>
        </div>
      )}
    </div>
  )
}
