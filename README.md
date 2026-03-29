<p align="center">
  <img src="https://img.shields.io/badge/Python-3.11+-3776AB?style=for-the-badge&logo=python&logoColor=white" alt="Python">
  <img src="https://img.shields.io/badge/FastAPI-0.109+-009688?style=for-the-badge&logo=fastapi&logoColor=white" alt="FastAPI">
  <img src="https://img.shields.io/badge/React-18+-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React">
  <img src="https://img.shields.io/badge/XGBoost-2.0+-FF6600?style=for-the-badge" alt="XGBoost">
  <img src="https://img.shields.io/badge/scikit--learn-1.3+-F7931E?style=for-the-badge&logo=scikit-learn&logoColor=white" alt="scikit-learn">
  <img src="https://img.shields.io/badge/TypeScript-5.x-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript">
  <img src="https://img.shields.io/badge/TailwindCSS-4.x-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind">
  <img src="https://img.shields.io/badge/License-MIT-green?style=for-the-badge" alt="License">
</p>

<h1 align="center">🛢️ Piping Leakage Detection System</h1>

<p align="center">
  <strong>AI/ML-Powered Predictive Leak Detection for Oil & Gas and Industrial Piping Infrastructure</strong>
</p>

<p align="center">
  An end-to-end machine learning system that predicts pipe leak risk using 52 physics-informed features across 50,000 pipe segments. Includes binary leak classification, 5-level severity prediction, anomaly detection, remaining useful life estimation, a REST API, and an interactive React dashboard.
</p>

---

## 📋 Table of Contents

- [Overview](#-overview)
- [Key Features](#-key-features)
- [System Architecture](#-system-architecture)
- [Project Structure](#-project-structure)
- [Dataset Specification](#-dataset-specification)
- [Feature Engineering](#-feature-engineering)
- [Machine Learning Models](#-machine-learning-models)
- [Model Performance](#-model-performance)
- [Leak Score Formula](#-leak-score-formula)
- [API Reference](#-api-reference)
- [Frontend Dashboard](#-frontend-dashboard)
- [Installation & Setup](#-installation--setup)
- [Usage Guide](#-usage-guide)
- [Configuration](#-configuration)
- [Technology Stack](#-technology-stack)
- [Roadmap](#-roadmap)
- [Contributing](#-contributing)
- [License](#-license)

---

## 🔍 Overview

Pipeline leaks in oil & gas infrastructure cause **billions of dollars** in environmental damage, production losses, and regulatory fines annually. Traditional inspection methods are time-consuming, expensive, and reactive — detecting leaks only after they occur.

This system takes a **predictive approach** using machine learning to identify high-risk pipe segments *before* failure occurs. By combining physics-based feature engineering with state-of-the-art ML models, it achieves:

- **98.8% AUC-ROC** on binary leak detection
- **90.7% recall** — catching 9 out of 10 actual leaks
- **82.1% AUC-PR** — the gold standard for imbalanced classification
- **72.6% macro F1** across 5 severity classes

The system is designed for integration with existing SCADA, IoT sensor networks, and inspection management workflows in oil & gas, petrochemical, water utility, and industrial process piping environments.

---

## ✨ Key Features

| Feature | Description |
|---------|-------------|
| **Binary Leak Detection** | Predicts whether a pipe segment will leak (leak/no-leak) with 98.8% AUC-ROC |
| **Severity Classification** | 5-level risk grading: None, Low Risk, Medium Risk, High Risk, Critical |
| **Anomaly Detection** | Unsupervised Isolation Forest detects novel failure modes not seen in training |
| **Remaining Useful Life** | Estimates time-to-failure using corrosion growth modeling |
| **What-If Simulator** | Interactive parameter adjustment with instant risk prediction |
| **Batch Analysis** | Upload CSV files for bulk prediction across pipe inventories |
| **REST API** | FastAPI-powered inference with Pydantic validation and OpenAPI docs |
| **Interactive Dashboard** | React + TypeScript dashboard with real-time visualizations |
| **SHAP Explainability** | Per-prediction explanations showing which features drive risk |
| **Feature Engineering** | 12 derived physics-informed features on top of 52 raw features |

---

## 🏗 System Architecture

```
┌─────────────────────────────────────────────────────────────────────────┐
│                          FRONTEND (React + TypeScript)                  │
│  ┌──────────┐ ┌───────────┐ ┌────────────┐ ┌─────────┐ ┌───────────┐ │
│  │Dashboard │ │Risk       │ │Pipe Detail │ │What-If  │ │Model      │ │
│  │Overview  │ │Heatmap    │ │Panel       │ │Simulator│ │Performance│ │
│  └────┬─────┘ └─────┬─────┘ └──────┬─────┘ └────┬────┘ └─────┬─────┘ │
│       └──────────────┴──────────────┴────────────┴────────────┘       │
│                              Axios HTTP Client                         │
└───────────────────────────────────┬─────────────────────────────────────┘
                                    │  REST API (JSON)
┌───────────────────────────────────┴─────────────────────────────────────┐
│                        BACKEND (FastAPI + Uvicorn)                      │
│  ┌────────────┐  ┌─────────────┐  ┌──────────────┐  ┌───────────────┐ │
│  │/predict    │  │/predict/    │  │/dashboard/   │  │/models/info   │ │
│  │  (single)  │  │  batch      │  │  stats,pipes │  │               │ │
│  └─────┬──────┘  └──────┬──────┘  └──────┬───────┘  └───────┬───────┘ │
│        └────────────────┴────────────────┴───────────────────┘         │
│                          Model Service (Singleton)                      │
└───────────────────────────────────┬─────────────────────────────────────┘
                                    │  joblib / Inference
┌───────────────────────────────────┴─────────────────────────────────────┐
│                         ML MODELS (Trained Artifacts)                   │
│  ┌───────────┐ ┌────────┐ ┌─────┐ ┌──────────┐ ┌──────────────────┐  │
│  │Random     │ │XGBoost │ │ MLP │ │Isolation  │ │XGBoost Severity  │  │
│  │Forest     │ │(Binary)│ │NN   │ │Forest     │ │(5-class)         │  │
│  └───────────┘ └────────┘ └─────┘ └──────────┘ └──────────────────┘  │
│                                                                        │
│  ┌─────────────┐  ┌──────────────────┐  ┌────────────────────────┐    │
│  │StandardScaler│  │Label Encoders (8) │  │Feature Columns (60)   │    │
│  └─────────────┘  └──────────────────┘  └────────────────────────┘    │
└─────────────────────────────────────────────────────────────────────────┘
                                    │
┌───────────────────────────────────┴─────────────────────────────────────┐
│                      DATA PIPELINE (Pandas + scikit-learn)              │
│  CSV Ingestion → Validation → Cleaning → Feature Engineering →         │
│  Encoding → Stratified Split (80/10/10) → Scaling → Parquet Export     │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## 📁 Project Structure

```
Pipe-leak-detection/
│
├── 📊 piping_leak_dataset_50k.csv       # Primary dataset (50,000 records × 52 features)
├── 📋 reference_tables.json              # Material, fluid, environment catalogs
├── 📄 Implementation_Plan_*.pdf          # Technical specification document
├── 📦 requirements.txt                   # Python dependencies
├── 🚫 .gitignore                         # Git exclusions
│
├── 📓 Piping_Leak_Detection_Complete.ipynb  # Full step-by-step Jupyter notebook
│                                            # (EDA, training, evaluation, SHAP)
│
├── 🤖 ml/                               # Machine Learning modules
│   ├── __init__.py
│   ├── data_pipeline.py                  # Data loading, validation, cleaning, splitting
│   ├── feature_engineering.py            # 12 derived physics-based features
│   └── train_models.py                   # RF, XGBoost, MLP, IsoForest, Severity training
│
├── 🖥️ backend/                           # FastAPI REST API
│   ├── __init__.py
│   └── app/
│       ├── __init__.py
│       ├── main.py                       # App entry, CORS, health check
│       ├── routers/
│       │   ├── __init__.py
│       │   └── predictions.py            # All API endpoints
│       ├── schemas/
│       │   ├── __init__.py
│       │   └── pipe.py                   # Pydantic request/response models
│       └── services/
│           ├── __init__.py
│           └── model_service.py          # Model loading & inference engine
│
├── 🎨 frontend/                          # React + TypeScript Dashboard
│   ├── package.json
│   ├── vite.config.ts                    # Vite + Tailwind + API proxy
│   └── src/
│       ├── main.tsx                      # React entry point
│       ├── App.tsx                       # Router + navigation
│       ├── api.ts                        # Axios API client
│       ├── index.css                     # Tailwind imports
│       └── pages/
│           ├── Dashboard.tsx             # Facility overview + stats + charts
│           ├── RiskHeatmap.tsx           # Grid heatmap with filtering
│           ├── PipeDetail.tsx            # Single pipe deep-dive
│           ├── WhatIf.tsx               # What-If parameter simulator
│           └── ModelPerformance.tsx      # Model comparison + feature importance
│
├── 📂 models/                            # Trained model artifacts (generated)
│   ├── random_forest.joblib              # Random Forest classifier (23 MB)
│   ├── xgboost.joblib                    # XGBoost binary classifier (225 KB)
│   ├── xgboost_severity.joblib           # XGBoost 5-class severity (3.5 MB)
│   ├── mlp_model.joblib                  # MLP Neural Network (1.4 MB)
│   ├── isolation_forest.joblib           # Isolation Forest anomaly detector (2.8 MB)
│   ├── scaler.joblib                     # StandardScaler
│   ├── label_encoders.joblib             # Categorical encoders
│   ├── feature_columns.json              # Ordered feature names (60 features)
│   ├── model_comparison.json             # Cross-model metrics
│   └── feature_importance.json           # XGBoost feature importances
│
├── 📂 data/                              # Processed splits (generated)
│   ├── X_train.parquet                   # Training features (40,000 rows)
│   ├── X_val.parquet                     # Validation features (5,000 rows)
│   ├── X_test.parquet                    # Test features (5,000 rows)
│   └── y_*.parquet                       # Target labels (binary, severity, score)
│
├── 🚀 run_pipeline.py                   # Execute data pipeline
├── 🚀 run_training.py                   # Train all models
└── 🚀 run_backend.py                    # Start FastAPI server
```

---

## 📊 Dataset Specification

### Overview

| Property | Value |
|----------|-------|
| **Total Records** | 50,000 pipe segments |
| **Features** | 52 columns (49 features + 3 targets) |
| **Derived Features** | 12 additional physics-based features |
| **Leak Rate** | 2.8% positive class (1,402 leaks) |
| **Data Type** | Synthetic, physics-informed |

### Feature Categories (52 Columns)

The dataset is organized into **8 logical feature groups** plus **3 target labels**:

| # | Category | Cols | Key Features |
|---|----------|------|-------------|
| 1 | **Pipe Identity & Geometry** | 8 | `pipe_id`, `pipe_material` (12 types), `nps_diameter_inch` (0.5–48"), `wall_thickness_mm`, `schedule` (8 ASME), `pipe_age_years` |
| 2 | **Material Properties** | 3 | `material_roughness_mm`, `material_yield_strength_MPa`, `elevation_change_m` |
| 3 | **Fluid Properties** | 4 | `fluid_type` (12 types), `fluid_density_kgm3`, `fluid_viscosity_Pa_s`, `is_corrosive_fluid` |
| 4 | **Operating Conditions** | 8 | `design_pressure_bar`, `operating_pressure_bar`, `inlet/outlet_pressure_bar`, `pressure_drop_bar`, `operating_temp_C`, `ambient_temp_C` |
| 5 | **Hydraulics** | 3 | `flow_velocity_ms`, `reynolds_number`, `friction_factor` (Darcy-Weisbach) |
| 6 | **Degradation & Stress** | 7 | `corrosion_rate_mmpy`, `wall_loss_mm`, `remaining_wall_pct`, `vibration_mm_s`, `hoop_stress_MPa`, `thermal_stress_MPa`, `stress_ratio` |
| 7 | **Environment & Protection** | 7 | `environment` (8 types), `soil_corrosivity_index`, `insulation_type` (6), `coating_type` (8), `cathodic_protection`, `cp_potential_mV` |
| 8 | **Inspection & Maintenance** | 5 | `joint_type` (8 types), `days_since_last_inspection`, `last_inspection_method` (8), `num_previous_repairs`, `num_welds` |
| 9 | **Sensor Readings** | 4 | `acoustic_emission_dB`, `temperature_differential_C`, `pressure_fluctuation_bar`, `flow_rate_deviation_pct` |
| 10 | **Target Labels** | 3 | `leak_probability_score` ∈ [0,1], `leak_detected` ∈ {0,1}, `leak_severity` (5 classes) |

### Reference Catalogs

<details>
<summary><strong>12 Pipe Materials</strong></summary>

| Material | Roughness (mm) | Corrosion (mm/yr) | Yield (MPa) | Max Temp (°C) |
|----------|---------------|-------------------|-------------|--------------|
| Carbon Steel | 0.045 | 0.12 | 250 | 425 |
| Stainless Steel 304 | 0.015 | 0.02 | 205 | 760 |
| Stainless Steel 316 | 0.015 | 0.01 | 215 | 760 |
| Ductile Iron | 0.250 | 0.08 | 275 | 350 |
| PVC | 0.0015 | 0.001 | 45 | 60 |
| HDPE | 0.007 | 0.0005 | 26 | 80 |
| Copper | 0.0015 | 0.025 | 70 | 200 |
| GRP/FRP | 0.010 | 0.003 | 100 | 150 |
| Titanium Grade 2 | 0.010 | 0.005 | 275 | 315 |
| Inconel 625 | 0.020 | 0.008 | 415 | 980 |
| Duplex Steel 2205 | 0.015 | 0.015 | 450 | 315 |
| Monel 400 | 0.020 | 0.01 | 240 | 480 |

</details>

<details>
<summary><strong>12 Fluid Types</strong></summary>

| Fluid | Density (kg/m³) | Viscosity (Pa·s) | Corrosive | Gas Phase |
|-------|----------------|-----------------|-----------|-----------|
| Crude Oil | 870 | 0.065 | Yes | No |
| Natural Gas | 0.75 | 1.1×10⁻⁵ | No | Yes |
| Refined Diesel | 832 | 0.004 | No | No |
| Process Water | 998 | 0.001 | Yes | No |
| Steam | 1.2 | 1.2×10⁻⁵ | Yes | Yes |
| H₂S Rich Gas | 1.36 | 1.3×10⁻⁵ | Yes | Yes |
| LPG | 540 | 1.5×10⁻⁴ | No | No |
| Naphtha | 750 | 6×10⁻⁴ | No | No |
| Produced Water | 1050 | 1.2×10⁻³ | Yes | No |
| MEG Glycol | 1115 | 0.021 | No | No |
| Jet Fuel A1 | 804 | 1.5×10⁻³ | No | No |
| Bitumen | 1020 | 0.2 | No | No |

</details>

<details>
<summary><strong>8 Environments</strong></summary>

Onshore Desert · Offshore Platform · Arctic · Tropical Refinery · Underground · Subsea · Indoor Industrial · Mountain Terrain

</details>

### Class Distribution

| Severity Level | Count | Percentage | Score Range |
|---------------|-------|------------|-------------|
| **None** | 38,332 | 76.7% | *S* < 0.25 |
| **Low Risk** | 9,597 | 19.2% | 0.25 ≤ *S* < 0.40 |
| **Medium Risk** | 1,457 | 2.9% | 0.40 ≤ *S* < 0.55 |
| **High Risk** | 394 | 0.8% | 0.55 ≤ *S* < 0.70 |
| **Critical** | 220 | 0.4% | *S* ≥ 0.70 |

> **Imbalance Ratio:** The binary `leak_detected` label has a 34.7 : 1 imbalance (2.8% positive). This is handled via **SMOTE oversampling**, **`scale_pos_weight`** in XGBoost, and **AUC-PR** as the primary evaluation metric.

---

## ⚙️ Feature Engineering

Beyond the 52 raw features, **12 derived features** are engineered using domain physics to maximize model discriminative power.

### Derived Feature Formulas

**1. Pressure Ratio** — Overpressure indicator:

$$R_p = \frac{P_{\text{operating}}}{P_{\text{design}}}$$

**2. Wall Loss Rate** — Degradation velocity:

$$\dot{w} = \frac{w_{\text{loss}}}{t_{\text{age}}} \quad [\text{mm/year}]$$

**3. Remaining Useful Life (RUL)** — Time to failure:

$$\text{RUL} = \frac{w_{\text{remaining}} - w_{\min}}{\dot{c}} \quad [\text{years}]$$

where $w_{\min} = 1.0\text{ mm}$ is the minimum allowable wall thickness per ASME B31.3.

**4. Von Mises Stress** — Combined biaxial stress for thin-walled pressure vessels:

$$\sigma_{\text{VM}} = \sqrt{\sigma_h^2 + \sigma_t^2 - \sigma_h \cdot \sigma_t}$$

**5. Stress Safety Margin:**

$$M_\sigma = \sigma_{\text{yield}} - \sigma_{\text{VM}}$$

**6. Flow Regime Classification** — Based on Reynolds number:

$$\text{Regime} = \begin{cases} \text{Laminar} & \text{if } Re < 2{,}300 \\ \text{Transition} & \text{if } 2{,}300 \leq Re < 4{,}000 \\ \text{Turbulent} & \text{if } Re \geq 4{,}000 \end{cases}$$

**7. Inspection Overdue Flag:**

$$I_{\text{overdue}} = \mathbb{1}\left[d_{\text{since\_inspection}} > 365\right]$$

**8. Cathodic Protection Effectiveness:**

$$\text{CP}_{\text{eff}} = \mathbb{1}\left[\text{CP present} \;\wedge\; V_{\text{CP}} < -850\text{ mV}\right]$$

**9. Age–Material Interaction** — Cumulative degradation proxy:

$$A_{\text{int}} = t_{\text{age}} \times \dot{c}$$

**10. Pressure–Temperature Product** — Combined loading:

$$L_{\text{PT}} = P_{\text{op}} \times T_{\text{op}}$$

**11. Anomaly Score Composite** — Multi-sensor fusion:

$$A_{\text{composite}} = 0.5 \cdot \frac{\text{AE}_{\text{dB}}}{100} + 0.3 \cdot \frac{\Delta T}{20} + 0.2 \cdot \frac{\Delta P}{3}$$

**12. Weld Density** — Failure point concentration:

$$\rho_w = \frac{N_{\text{welds}}}{L_{\text{pipe}}} \quad [\text{welds/m}]$$

After engineering, the total feature count rises from 49 input features to **60 model features**.

---

## 🤖 Machine Learning Models

### Model Portfolio

| Model | Task | Architecture | Imbalance Strategy |
|-------|------|-------------|-------------------|
| **Random Forest** | Binary classification | 300 trees, max_depth=20 | SMOTE + class_weight=balanced |
| **XGBoost** | Binary classification | 500 boosted trees, max_depth=6 | scale_pos_weight=34.7 |
| **MLP Neural Network** | Binary classification | 3 hidden layers (256→128→64) | SMOTE |
| **Isolation Forest** | Unsupervised anomaly | 200 trees, contamination=3% | N/A (unsupervised) |
| **XGBoost (Severity)** | 5-class classification | 500 boosted trees, softprob | N/A |

### Training Details

**Data Split:** Stratified 80/10/10 (train/validation/test) preserving 2.8% leak rate across all sets.

**SMOTE (Synthetic Minority Oversampling):**

$$\mathbf{x}_{\text{new}} = \mathbf{x}_i + \lambda \cdot \left(\mathbf{x}_{\text{nn}} - \mathbf{x}_i\right), \quad \lambda \sim U(0, 1)$$

Training set goes from 40,000 → 77,756 samples after SMOTE (50% leak rate).

**XGBoost Regularized Objective:**

$$\mathcal{L}(\theta) = \sum_{i=1}^{n} l\left(y_i, \hat{y}_i\right) + \sum_{k=1}^{K} \Omega(f_k), \quad \Omega(f) = \gamma T + \tfrac{1}{2}\lambda \|w\|^2$$

**Feature Scaling:** StandardScaler normalization applied to all numeric features:

$$x_{\text{scaled}} = \frac{x - \mu}{\sigma}$$

---

## 📈 Model Performance

### Binary Leak Detection (Validation Set, n=5,000)

| Model | Precision | Recall | F1-Score | AUC-ROC | AUC-PR | Brier Score | Cost Score |
|-------|-----------|--------|----------|---------|--------|-------------|------------|
| **Random Forest** | 0.5561 | 0.8857 | 0.6832 | 0.9889 | 0.7953 | 0.0149 | 2,095 |
| **XGBoost** ⭐ | 0.4811 | **0.9071** | 0.6287 | **0.9880** | **0.8211** | 0.0265 | **1,985** |
| **MLP Neural Network** | **0.6772** | 0.7643 | **0.7181** | 0.9871 | 0.7530 | **0.0157** | 3,555 |

> **Cost Matrix:** Missed leak = 100, False alarm = 5. Lower is better. XGBoost achieves the lowest cost.

### Final Test Set Performance (XGBoost, n=5,000)

| Metric | Value |
|--------|-------|
| Precision | 0.4961 |
| **Recall** | **0.9071** |
| F1-Score | 0.6414 |
| **AUC-ROC** | **0.9891** |
| **AUC-PR** | **0.7687** |
| Brier Score | 0.0266 |

### Severity Classification (XGBoost Multi-class, Validation Set)

| Severity | Precision | Recall | F1-Score | Support |
|----------|-----------|--------|----------|---------|
| None | 0.91 | 0.96 | 0.93 | 3,834 |
| Low Risk | 0.73 | 0.58 | 0.65 | 958 |
| Medium Risk | 0.59 | 0.63 | 0.61 | 145 |
| High Risk | 0.70 | 0.51 | 0.59 | 45 |
| Critical | 0.93 | 0.78 | 0.85 | 18 |
| **Macro Avg** | **0.77** | **0.69** | **0.73** | **5,000** |

### Top Feature Importances (XGBoost)

| Rank | Feature | Importance |
|------|---------|-----------|
| 1 | `remaining_wall_pct` | 33.43% |
| 2 | `stress_ratio` | 31.58% |
| 3 | `is_corrosive_fluid` | 1.39% |
| 4 | `wall_loss_rate` ⚙️ | 1.38% |
| 5 | `remaining_life_yrs` ⚙️ | 1.35% |
| 6 | `soil_corrosivity_index` | 1.24% |
| 7 | `wall_loss_mm` | 1.19% |
| 8 | `anomaly_score_composite` ⚙️ | 1.14% |
| 9 | `friction_factor` | 1.04% |
| 10 | `cp_potential_mV` | 0.97% |

> ⚙️ = Derived feature from feature engineering (Section 5). Three of the top 10 features are engineered.

---

## 🧮 Leak Score Formula

The `leak_probability_score` is a continuous value in [0, 1] computed from a weighted sum of 11 independent risk factors:

$$S_{\text{leak}} = \sum_{i=1}^{11} w_i \cdot f_i(\mathbf{x}) + \varepsilon, \quad \varepsilon \sim \mathcal{N}(0,\; 0.04)$$

| Risk Factor | Weight $w_i$ | Formula $f_i$ |
|-------------|-------------|----------------|
| Pipe Age | 0.15 | $\frac{\text{age}}{60}$ |
| Wall Loss | 0.20 | $\frac{w_{\text{loss}}}{w_{\text{thickness}}}$ |
| Mechanical Stress | 0.12 | $\frac{\sigma_{\text{hoop}}}{\sigma_{\text{yield}}}$ |
| Joint Reliability | 0.08 | $r_{\text{failure}} \times 10$ |
| Vibration | 0.05 | $\frac{v}{50}$ |
| Corrosive Media | 0.08 | $0.5 \cdot \mathbb{1}_{\text{corrosive}} + 0.5 \cdot c_{\text{soil}}$ |
| Pressure Cycling | 0.06 | $\frac{\Delta p}{3}$ |
| CP Absence | 0.05 | $\mathbb{1}_{\text{no CP}}$ |
| Acoustic Anomaly | 0.10 | $\max\!\left(0,\; \frac{\text{AE}_{\text{dB}} - 55}{45}\right)$ |
| Thermal Anomaly | 0.06 | $\max\!\left(0,\; \frac{\Delta T - 5}{15}\right)$ |
| Flow Deviation | 0.05 | $\frac{|\delta_{\text{flow}}|}{15}$ |

**Binary label threshold:** Sampled per record from $U(0.38, 0.52)$ to introduce realistic classification ambiguity at the decision boundary.

---

## 🔌 API Reference

The backend exposes a RESTful API at `http://localhost:8000`. Full interactive docs available at `/docs` (Swagger UI) and `/redoc`.

### Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/health` | Health check & model loading status |
| `GET` | `/api/v1/reference-tables` | Material/fluid/environment catalogs |
| `POST` | `/api/v1/predict` | Single pipe leak prediction |
| `POST` | `/api/v1/predict/batch` | Batch CSV upload prediction |
| `POST` | `/api/v1/predict/batch/download` | Batch predict → CSV download |
| `POST` | `/api/v1/whatif` | What-If simulator |
| `GET` | `/api/v1/dashboard/stats` | Summary statistics for dashboard |
| `GET` | `/api/v1/dashboard/pipes` | Paginated pipe list with filters |
| `GET` | `/api/v1/dashboard/pipe/{id}` | Single pipe detail + prediction |
| `GET` | `/api/v1/models/info` | Model comparison & feature importance |

### Example: Single Prediction

**Request:**

```bash
curl -X POST http://localhost:8000/api/v1/predict \
  -H "Content-Type: application/json" \
  -d '{
    "pipe_material": "Carbon Steel",
    "nps_diameter_inch": 6.0,
    "inner_diameter_mm": 143.26,
    "wall_thickness_mm": 9.53,
    "schedule": "SCH 40",
    "pipe_length_m": 245.8,
    "pipe_age_years": 25.0,
    "elevation_change_m": -12.5,
    "material_roughness_mm": 0.045,
    "material_yield_strength_MPa": 250,
    "fluid_type": "Crude Oil",
    "fluid_density_kgm3": 870,
    "fluid_viscosity_Pa_s": 0.065,
    "is_corrosive_fluid": 1,
    "design_pressure_bar": 68.5,
    "operating_pressure_bar": 52.3,
    "inlet_pressure_bar": 56.8,
    "outlet_pressure_bar": 48.2,
    "pressure_drop_bar": 8.6,
    "pressure_drop_per_100m_bar": 2.15,
    "operating_temp_C": 85.2,
    "ambient_temp_C": 32.1,
    "humidity_pct": 85.3,
    "flow_velocity_ms": 3.42,
    "reynolds_number": 142000,
    "friction_factor": 0.0234,
    "corrosion_rate_mmpy": 0.15,
    "wall_loss_mm": 3.75,
    "remaining_wall_pct": 60.6,
    "vibration_mm_s": 8.0,
    "hoop_stress_MPa": 78.3,
    "thermal_stress_MPa": 45.6,
    "stress_ratio": 0.65,
    "environment": "Offshore Platform",
    "soil_corrosivity_index": 0.9,
    "insulation_type": "Mineral Wool",
    "coating_type": "3LPE",
    "cathodic_protection": 1,
    "cp_potential_mV": -950,
    "joint_type": "Butt Weld",
    "days_since_last_inspection": 730,
    "last_inspection_method": "UT Thickness",
    "num_previous_repairs": 3,
    "num_welds": 41,
    "acoustic_emission_dB": 62.0,
    "temperature_differential_C": 4.5,
    "pressure_fluctuation_bar": 1.2,
    "flow_rate_deviation_pct": 6.5
  }'
```

**Response:**

```json
{
  "leak_detected": true,
  "leak_probability": 0.8734,
  "severity": "High Risk",
  "severity_probabilities": {
    "None": 0.0412,
    "Low Risk": 0.1203,
    "Medium Risk": 0.2891,
    "High Risk": 0.4156,
    "Critical": 0.1338
  },
  "risk_score": 0.8734,
  "remaining_useful_life_years": 37.0,
  "is_anomaly": true,
  "top_risk_factors": [
    {"feature": "remaining_wall_pct", "importance": 0.3343},
    {"feature": "stress_ratio", "importance": 0.3158},
    {"feature": "is_corrosive_fluid", "importance": 0.0139}
  ]
}
```

---

## 🖥️ Frontend Dashboard

The React dashboard provides 5 interactive views:

### 1. Facility Overview (`/`)
- **6 KPI cards:** Total pipes, leaks detected, high risk, critical, average RUL, safe pipes
- **Severity pie chart** with percentage breakdown
- **Top 10 highest risk pipes** horizontal bar chart
- **Sortable risk table** with click-through to pipe detail

### 2. Risk Heatmap (`/heatmap`)
- **Color-coded grid** where each square = one pipe segment
- **Filter by** severity level, material, environment
- **Pagination** through 50,000 pipe segments
- **Hover tooltips** showing pipe ID, score, and severity

### 3. Pipe Detail (`/pipe/:id`)
- **Search** by pipe ID
- **Risk score gauge** with severity badge and RUL
- **Feature groups:** Geometry, Operating Conditions, Degradation, Sensors
- **Top risk factors** bar chart (from model feature importance)
- **Severity probability** distribution bars

### 4. What-If Simulator (`/whatif`)
- **20+ adjustable parameters** across 4 categories
- **Instant prediction** on parameter change
- **Live display:** leak probability, severity, RUL, anomaly flag
- **Severity probability** distribution
- **Top risk factors** for the simulated scenario

### 5. Model Performance (`/models`)
- **Model status** indicator (loaded/not loaded)
- **Side-by-side comparison** bar chart (Precision, Recall, F1, AUC-ROC, AUC-PR)
- **Detailed metrics table** with test set results
- **Feature importance** horizontal bar chart (top 15)

---

## 🚀 Installation & Setup

### Prerequisites

- **Python** 3.11+ (Note: TensorFlow not required; MLP uses scikit-learn)
- **Node.js** 18+
- **npm** 9+

### Step 1: Clone the Repository

```bash
git clone https://github.com/yourusername/pipe-leak-detection.git
cd pipe-leak-detection
```

### Step 2: Install Python Dependencies

```bash
pip install -r requirements.txt
```

### Step 3: Run the Data Pipeline

Processes the raw CSV → validates → cleans → engineers 12 features → stratified split → scales → saves parquet files.

```bash
python run_pipeline.py
```

Expected output:

```
Loaded 50000 records, 52 columns
Validation: PASSED
Added 12 derived features. Total columns: 64
Train: 40000 | Val: 5000 | Test: 5000
Leak rate - Train: 0.028 | Val: 0.028 | Test: 0.028
Pipeline complete. Artifacts saved.
```

### Step 4: Train All Models

Trains Random Forest, XGBoost, MLP, Isolation Forest, and Severity classifier. Saves all model artifacts to `models/`.

```bash
python run_training.py
```

This takes approximately 2–5 minutes depending on hardware.

### Step 5: Start the Backend API

```bash
python run_backend.py
```

Server starts at `http://localhost:8000`. API docs at `http://localhost:8000/docs`.

### Step 6: Install & Start the Frontend

```bash
cd frontend
npm install
npm run dev
```

Dashboard available at `http://localhost:5173`.

---

## 📖 Usage Guide

### Interactive Jupyter Notebook

The notebook `Piping_Leak_Detection_Complete.ipynb` provides a **complete walkthrough** of the entire ML pipeline with:

- Step-by-step code with detailed markdown explanations
- LaTeX formulas for all mathematical concepts
- 20+ visualizations (distributions, correlations, heatmaps, ROC/PR curves)
- All 5 models trained with full evaluation
- SHAP explainability analysis
- RUL estimation module

```bash
jupyter notebook Piping_Leak_Detection_Complete.ipynb
```

### Batch Prediction via API

Upload a CSV file with pipe data and receive predictions for all segments:

```bash
curl -X POST http://localhost:8000/api/v1/predict/batch/download \
  -F "file=@your_pipes.csv" \
  -o predictions.csv
```

### Python SDK Usage

```python
from ml.data_pipeline import load_raw_data, clean
from ml.feature_engineering import add_derived_features
from ml.train_models import load_splits, evaluate_binary
import joblib

# Load a trained model
model = joblib.load('models/xgboost.joblib')
scaler = joblib.load('models/scaler.joblib')

# Load and prepare data
df = load_raw_data('your_data.csv')
df = clean(df)
df = add_derived_features(df)

# Predict
predictions = model.predict_proba(X_scaled)[:, 1]
```

---

## ⚙️ Configuration

### Backend Configuration

| Variable | Default | Description |
|----------|---------|-------------|
| `HOST` | `0.0.0.0` | Server bind address |
| `PORT` | `8000` | Server port |
| `RELOAD` | `True` | Hot reload for development |

### Frontend Configuration

The frontend proxies API requests to the backend via `vite.config.ts`:

```typescript
server: {
  proxy: {
    '/api': 'http://localhost:8000',
    '/health': 'http://localhost:8000',
  },
},
```

### Model Training Parameters

Modify hyperparameters in `ml/train_models.py`:

| Model | Key Parameters |
|-------|---------------|
| Random Forest | `n_estimators=300`, `max_depth=20`, `min_samples_leaf=5` |
| XGBoost | `learning_rate=0.05`, `max_depth=6`, `n_estimators=500`, `early_stopping=20` |
| MLP | `hidden_layers=(256,128,64)`, `max_iter=200`, `early_stopping=True` |
| Isolation Forest | `n_estimators=200`, `contamination=0.03` |

---

## 🛠 Technology Stack

| Layer | Technologies |
|-------|-------------|
| **Language** | Python 3.11+, TypeScript 5.x |
| **ML Frameworks** | scikit-learn 1.3, XGBoost 2.0, imbalanced-learn (SMOTE) |
| **Explainability** | SHAP |
| **Data Processing** | Pandas, NumPy |
| **Backend API** | FastAPI, Uvicorn, Pydantic v2 |
| **Frontend** | React 18, TypeScript, Vite, Tailwind CSS 4, Recharts |
| **HTTP Client** | Axios |
| **Routing** | React Router v6 |
| **Icons** | Lucide React |
| **Serialization** | joblib (models), Parquet (data), JSON (configs) |
| **Visualization** | Matplotlib, Seaborn (notebook), Recharts (dashboard) |

---

## 🗺️ Roadmap

### Phase 1 — Core ML ✅
- [x] Dataset generation (50K records, 52 features)
- [x] Data pipeline (validation, cleaning, splitting, scaling)
- [x] Feature engineering (12 derived features)
- [x] Model training (RF, XGBoost, MLP, Isolation Forest, Severity)
- [x] Model evaluation & comparison
- [x] Jupyter notebook with LaTeX documentation

### Phase 2 — Backend & API ✅
- [x] FastAPI REST API with Pydantic schemas
- [x] Single & batch prediction endpoints
- [x] What-If simulator endpoint
- [x] Dashboard data endpoints (stats, pipes, pipe detail)
- [x] Model info & feature importance endpoint

### Phase 3 — Frontend Dashboard ✅
- [x] Facility overview with KPI cards & charts
- [x] Risk heatmap with filtering & pagination
- [x] Pipe detail panel with feature groups
- [x] What-If simulator with instant predictions
- [x] Model performance comparison view

### Phase 4 — Advanced Features (Planned)
- [ ] SHAP integration in API (per-prediction explanations)
- [ ] Real-time sensor ingestion via WebSocket
- [ ] Corrosion growth modeling with confidence intervals
- [ ] Risk-Based Inspection (RBI) per API 580/581
- [ ] Cost impact calculator
- [ ] Geospatial visualization (Mapbox/Leaflet)
- [ ] Compliance reporting (ASME B31.3, API 570)
- [ ] MLflow experiment tracking
- [ ] Evidently AI drift detection
- [ ] Docker containerization
- [ ] Kubernetes deployment manifests

---

## 🤝 Contributing

Contributions are welcome! Please follow these steps:

1. **Fork** the repository
2. **Create** a feature branch: `git checkout -b feature/your-feature`
3. **Commit** your changes: `git commit -m "Add your feature"`
4. **Push** to the branch: `git push origin feature/your-feature`
5. **Open** a Pull Request

### Development Setup

```bash
# Backend (with hot reload)
python run_backend.py

# Frontend (with HMR)
cd frontend && npm run dev

# Run data pipeline + training
python run_pipeline.py && python run_training.py
```

### Code Style

- **Python:** Follow PEP 8. Type hints encouraged.
- **TypeScript:** Strict mode enabled. No `any` where avoidable.
- **Commits:** Conventional Commits format (`feat:`, `fix:`, `docs:`, etc.)

---

## 📄 License

This project is licensed under the **MIT License**. See [LICENSE](LICENSE) for details.

---

## 📚 References

- **ASME B31.3** — Process Piping Design Standard
- **API 570** — Piping Inspection Code
- **API 580/581** — Risk-Based Inspection
- **Darcy-Weisbach Equation** — Pressure drop calculation
- **Moody Friction Factor** — Turbulent flow friction
- **NACE SP0169** — Cathodic Protection criteria (-850 mV Cu/CuSO₄)
- Chen, T. & Guestrin, C. (2016). *XGBoost: A Scalable Tree Boosting System*. KDD.
- Chawla et al. (2002). *SMOTE: Synthetic Minority Over-sampling Technique*. JAIR.
- Lundberg & Lee (2017). *A Unified Approach to Interpreting Model Predictions*. NeurIPS.
- Liu, F.T. et al. (2008). *Isolation Forest*. ICDM.

---

<p align="center">
  <strong>Built with ❤️ for pipeline integrity and safety</strong>
</p>
