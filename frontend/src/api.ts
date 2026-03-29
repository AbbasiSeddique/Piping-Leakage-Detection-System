import axios from 'axios';

const api = axios.create({
  baseURL: '/api/v1',
  headers: { 'Content-Type': 'application/json' },
});

export interface DashboardStats {
  total_pipes: number;
  leak_count: number;
  leak_rate: number;
  severity_distribution: Record<string, number>;
  avg_remaining_life: number;
  high_risk_count: number;
  critical_count: number;
}

export interface PipeData {
  pipe_id: string;
  pipe_material: string;
  fluid_type: string;
  environment: string;
  leak_probability_score: number;
  leak_detected: number;
  leak_severity: string;
  remaining_wall_pct: number;
  pipe_age_years: number;
  stress_ratio: number;
  [key: string]: any;
}

export interface PredictionResult {
  leak_detected: boolean;
  leak_probability: number;
  severity: string;
  severity_probabilities: Record<string, number>;
  risk_score: number;
  remaining_useful_life_years: number | null;
  is_anomaly: boolean;
  top_risk_factors: { feature: string; importance: number }[];
}

export async function getDashboardStats(): Promise<DashboardStats> {
  const { data } = await api.get('/dashboard/stats');
  return data;
}

export async function getPipes(params: {
  page?: number;
  page_size?: number;
  sort_by?: string;
  sort_desc?: boolean;
  severity?: string;
  material?: string;
  environment?: string;
}): Promise<{ total: number; page: number; data: PipeData[] }> {
  const { data } = await api.get('/dashboard/pipes', { params });
  return data;
}

export async function getPipeDetail(pipeId: string) {
  const { data } = await api.get(`/dashboard/pipe/${pipeId}`);
  return data;
}

export async function predictSingle(pipeData: any): Promise<PredictionResult> {
  const { data } = await api.post('/predict', pipeData);
  return data;
}

export async function getModelInfo() {
  const { data } = await api.get('/models/info');
  return data;
}

export async function getReferenceTables() {
  const { data } = await api.get('/reference-tables');
  return data;
}
