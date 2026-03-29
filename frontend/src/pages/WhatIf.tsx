import { useState } from 'react'
import { predictSingle, type PredictionResult } from '../api'

const SEVERITY_COLORS: Record<string, string> = {
  'None': '#22c55e', 'Low Risk': '#eab308', 'Medium Risk': '#f97316',
  'High Risk': '#ef4444', 'Critical': '#a855f7',
}

const defaultPipe = {
  pipe_material: 'Carbon Steel',
  nps_diameter_inch: 6,
  inner_diameter_mm: 143.26,
  wall_thickness_mm: 9.53,
  schedule: 'SCH 40',
  pipe_length_m: 245.8,
  pipe_age_years: 12.4,
  elevation_change_m: -12.5,
  material_roughness_mm: 0.045,
  material_yield_strength_MPa: 250,
  fluid_type: 'Crude Oil',
  fluid_density_kgm3: 870,
  fluid_viscosity_Pa_s: 0.065,
  is_corrosive_fluid: 1,
  design_pressure_bar: 68.5,
  operating_pressure_bar: 52.3,
  inlet_pressure_bar: 56.8,
  outlet_pressure_bar: 48.2,
  pressure_drop_bar: 8.6,
  pressure_drop_per_100m_bar: 2.15,
  operating_temp_C: 85.2,
  ambient_temp_C: 32.1,
  humidity_pct: 85.3,
  flow_velocity_ms: 3.42,
  reynolds_number: 142000,
  friction_factor: 0.0234,
  corrosion_rate_mmpy: 0.15,
  wall_loss_mm: 1.86,
  remaining_wall_pct: 80.5,
  vibration_mm_s: 4.2,
  hoop_stress_MPa: 78.3,
  thermal_stress_MPa: 45.6,
  stress_ratio: 0.31,
  environment: 'Offshore Platform',
  soil_corrosivity_index: 0.9,
  insulation_type: 'Mineral Wool',
  coating_type: '3LPE',
  cathodic_protection: 1,
  cp_potential_mV: -950,
  joint_type: 'Butt Weld',
  days_since_last_inspection: 365,
  last_inspection_method: 'UT Thickness',
  num_previous_repairs: 2,
  num_welds: 41,
  acoustic_emission_dB: 35.2,
  temperature_differential_C: 1.8,
  pressure_fluctuation_bar: 0.45,
  flow_rate_deviation_pct: 2.1,
}

type FieldDef = {
  key: string; label: string; type: 'number' | 'select'; min?: number; max?: number; step?: number;
  options?: string[];
}

const fieldGroups: { title: string; fields: FieldDef[] }[] = [
  {
    title: 'Pipe Geometry', fields: [
      { key: 'pipe_material', label: 'Material', type: 'select', options: ['Carbon Steel', 'Stainless Steel 304', 'Stainless Steel 316', 'Ductile Iron', 'PVC', 'HDPE', 'Copper', 'GRP/FRP', 'Titanium Grade 2', 'Inconel 625', 'Duplex Steel 2205', 'Monel 400'] },
      { key: 'nps_diameter_inch', label: 'NPS Diameter (in)', type: 'number', min: 0.5, max: 48 },
      { key: 'wall_thickness_mm', label: 'Wall Thickness (mm)', type: 'number', min: 1, max: 50, step: 0.5 },
      { key: 'pipe_age_years', label: 'Pipe Age (years)', type: 'number', min: 0, max: 60, step: 0.5 },
      { key: 'pipe_length_m', label: 'Length (m)', type: 'number', min: 1, max: 50000 },
    ],
  },
  {
    title: 'Operating Conditions', fields: [
      { key: 'fluid_type', label: 'Fluid Type', type: 'select', options: ['Crude Oil', 'Natural Gas', 'Refined Diesel', 'Process Water', 'Steam', 'H2S Rich Gas', 'LPG', 'Naphtha', 'Produced Water', 'MEG Glycol', 'Jet Fuel A1', 'Bitumen'] },
      { key: 'operating_pressure_bar', label: 'Operating Pressure (bar)', type: 'number', min: 0, max: 300, step: 0.5 },
      { key: 'design_pressure_bar', label: 'Design Pressure (bar)', type: 'number', min: 0, max: 400, step: 0.5 },
      { key: 'operating_temp_C', label: 'Operating Temp (C)', type: 'number', min: -50, max: 500 },
      { key: 'flow_velocity_ms', label: 'Flow Velocity (m/s)', type: 'number', min: 0, max: 40, step: 0.1 },
    ],
  },
  {
    title: 'Degradation & Stress', fields: [
      { key: 'corrosion_rate_mmpy', label: 'Corrosion Rate (mm/yr)', type: 'number', min: 0, max: 2, step: 0.01 },
      { key: 'remaining_wall_pct', label: 'Remaining Wall %', type: 'number', min: 0, max: 100 },
      { key: 'stress_ratio', label: 'Stress Ratio', type: 'number', min: 0, max: 2, step: 0.01 },
      { key: 'vibration_mm_s', label: 'Vibration (mm/s)', type: 'number', min: 0, max: 50, step: 0.5 },
      { key: 'wall_loss_mm', label: 'Wall Loss (mm)', type: 'number', min: 0, max: 30, step: 0.1 },
    ],
  },
  {
    title: 'Environment & Sensors', fields: [
      { key: 'environment', label: 'Environment', type: 'select', options: ['Onshore Desert', 'Offshore Platform', 'Arctic', 'Tropical Refinery', 'Underground', 'Subsea', 'Indoor Industrial', 'Mountain Terrain'] },
      { key: 'acoustic_emission_dB', label: 'Acoustic (dB)', type: 'number', min: 0, max: 100 },
      { key: 'temperature_differential_C', label: 'Temp Differential (C)', type: 'number', min: -10, max: 30, step: 0.1 },
      { key: 'pressure_fluctuation_bar', label: 'Pressure Fluct. (bar)', type: 'number', min: 0, max: 5, step: 0.05 },
      { key: 'days_since_last_inspection', label: 'Days Since Inspection', type: 'number', min: 0, max: 3650 },
    ],
  },
]

export default function WhatIf() {
  const [params, setParams] = useState(defaultPipe)
  const [result, setResult] = useState<PredictionResult | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleChange = (key: string, value: any) => {
    setParams(p => ({ ...p, [key]: value }))
  }

  const handlePredict = () => {
    setLoading(true)
    setError(null)
    predictSingle(params)
      .then(setResult)
      .catch(e => setError(e.response?.data?.detail || e.message))
      .finally(() => setLoading(false))
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-white">What-If Simulator</h2>
        <button
          onClick={handlePredict}
          disabled={loading}
          className="px-6 py-2.5 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors disabled:opacity-50"
        >
          {loading ? 'Predicting...' : 'Predict Risk'}
        </button>
      </div>

      <p className="text-slate-400 text-sm">
        Adjust pipe parameters below and click "Predict Risk" to get instant leak risk assessment.
      </p>

      {error && <div className="bg-red-900/30 border border-red-700 text-red-300 rounded-lg p-3 text-sm">{error}</div>}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Input Fields */}
        <div className="lg:col-span-2 space-y-4">
          {fieldGroups.map(group => (
            <div key={group.title} className="bg-slate-800 rounded-xl p-5 border border-slate-700">
              <h3 className="text-sm font-semibold text-slate-400 mb-4 uppercase tracking-wide">{group.title}</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {group.fields.map(field => (
                  <div key={field.key}>
                    <label className="block text-xs text-slate-500 mb-1">{field.label}</label>
                    {field.type === 'select' ? (
                      <select
                        className="w-full bg-slate-700 text-slate-300 border border-slate-600 rounded-lg px-3 py-2 text-sm"
                        value={(params as any)[field.key]}
                        onChange={e => handleChange(field.key, e.target.value)}
                      >
                        {field.options?.map(o => <option key={o} value={o}>{o}</option>)}
                      </select>
                    ) : (
                      <input
                        type="number"
                        className="w-full bg-slate-700 text-slate-300 border border-slate-600 rounded-lg px-3 py-2 text-sm"
                        value={(params as any)[field.key]}
                        min={field.min}
                        max={field.max}
                        step={field.step || 1}
                        onChange={e => handleChange(field.key, parseFloat(e.target.value) || 0)}
                      />
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Result Panel */}
        <div className="space-y-4">
          {result ? (
            <>
              <div className="bg-slate-800 rounded-xl p-6 border border-slate-700 text-center">
                <div className="text-sm text-slate-400 mb-2">Leak Probability</div>
                <div
                  className="text-5xl font-bold mb-2"
                  style={{ color: result.leak_probability > 0.5 ? '#ef4444' : result.leak_probability > 0.3 ? '#f97316' : '#22c55e' }}
                >
                  {(result.leak_probability * 100).toFixed(1)}%
                </div>
                <div
                  className="inline-block px-3 py-1 rounded-full text-sm font-medium"
                  style={{
                    background: `${SEVERITY_COLORS[result.severity] || '#6b7280'}20`,
                    color: SEVERITY_COLORS[result.severity] || '#6b7280',
                  }}
                >
                  {result.severity}
                </div>
              </div>

              <div className="bg-slate-800 rounded-xl p-5 border border-slate-700">
                <h4 className="text-sm font-semibold text-slate-400 mb-3">Details</h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Leak Detected</span>
                    <span className={result.leak_detected ? 'text-red-400' : 'text-green-400'}>
                      {result.leak_detected ? 'YES' : 'NO'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Anomaly</span>
                    <span className={result.is_anomaly ? 'text-yellow-400' : 'text-slate-300'}>
                      {result.is_anomaly ? 'DETECTED' : 'Normal'}
                    </span>
                  </div>
                  {result.remaining_useful_life_years != null && (
                    <div className="flex justify-between">
                      <span className="text-slate-500">RUL</span>
                      <span className="text-cyan-400">{result.remaining_useful_life_years.toFixed(1)} years</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Severity Probabilities */}
              <div className="bg-slate-800 rounded-xl p-5 border border-slate-700">
                <h4 className="text-sm font-semibold text-slate-400 mb-3">Severity Probabilities</h4>
                <div className="space-y-2">
                  {Object.entries(result.severity_probabilities).map(([sev, prob]) => (
                    <div key={sev}>
                      <div className="flex justify-between text-xs text-slate-500 mb-1">
                        <span>{sev}</span>
                        <span>{(prob * 100).toFixed(1)}%</span>
                      </div>
                      <div className="w-full h-2 bg-slate-700 rounded-full">
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${prob * 100}%`, background: SEVERITY_COLORS[sev] || '#6b7280' }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Top Risk Factors */}
              <div className="bg-slate-800 rounded-xl p-5 border border-slate-700">
                <h4 className="text-sm font-semibold text-slate-400 mb-3">Top Risk Factors</h4>
                <div className="space-y-2">
                  {result.top_risk_factors.map(f => (
                    <div key={f.feature} className="flex justify-between text-sm">
                      <span className="text-slate-400 truncate mr-2">{f.feature.replace(/_/g, ' ')}</span>
                      <span className="text-slate-300 font-mono">{(f.importance * 100).toFixed(1)}%</span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <div className="bg-slate-800 rounded-xl p-10 border border-slate-700 text-center text-slate-500">
              Adjust parameters and click "Predict Risk" to see results
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
