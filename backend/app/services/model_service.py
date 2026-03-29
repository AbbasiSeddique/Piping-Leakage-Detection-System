"""Model loading, feature engineering, and inference service."""
import os
import json
import numpy as np
import pandas as pd
import joblib

BASE_DIR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
MODEL_DIR = os.path.join(BASE_DIR, "models")

SEVERITY_LABELS = ["None", "Low Risk", "Medium Risk", "High Risk", "Critical"]

CATEGORICAL_COLS = [
    "pipe_material", "fluid_type", "joint_type", "environment",
    "schedule", "insulation_type", "coating_type", "last_inspection_method",
]


class ModelService:
    def __init__(self):
        self.models = {}
        self.scaler = None
        self.encoders = None
        self.feature_columns = None
        self.loaded = False

    def load_models(self):
        try:
            self.models["xgboost"] = joblib.load(os.path.join(MODEL_DIR, "xgboost.joblib"))
            self.models["random_forest"] = joblib.load(os.path.join(MODEL_DIR, "random_forest.joblib"))
            self.models["xgboost_severity"] = joblib.load(os.path.join(MODEL_DIR, "xgboost_severity.joblib"))
            self.models["isolation_forest"] = joblib.load(os.path.join(MODEL_DIR, "isolation_forest.joblib"))
            self.scaler = joblib.load(os.path.join(MODEL_DIR, "scaler.joblib"))
            self.encoders = joblib.load(os.path.join(MODEL_DIR, "label_encoders.joblib"))

            feat_path = os.path.join(MODEL_DIR, "feature_columns.json")
            if os.path.exists(feat_path):
                with open(feat_path) as f:
                    self.feature_columns = json.load(f)

            self.loaded = True
            print(f"Loaded {len(self.models)} models")
        except FileNotFoundError as e:
            print(f"Warning: Could not load models: {e}")
            print("Run the Jupyter notebook or ml/train_models.py first to train models.")
            self.loaded = False

    def add_derived_features(self, df):
        """Add 12 derived features matching training pipeline."""
        df = df.copy()

        df["pressure_ratio"] = df["operating_pressure_bar"] / df["design_pressure_bar"].replace(0, np.nan)
        df["pressure_ratio"] = df["pressure_ratio"].fillna(0).clip(0, 2)

        df["wall_loss_rate"] = df["wall_loss_mm"] / df["pipe_age_years"].replace(0, np.nan)
        df["wall_loss_rate"] = df["wall_loss_rate"].fillna(0)

        min_wall = 1.0
        remaining_wall_mm = df["wall_thickness_mm"] * df["remaining_wall_pct"] / 100.0
        df["remaining_life_yrs"] = (remaining_wall_mm - min_wall) / df["corrosion_rate_mmpy"].replace(0, np.nan)
        df["remaining_life_yrs"] = df["remaining_life_yrs"].fillna(999).clip(0, 999)

        h = df["hoop_stress_MPa"]
        t = df["thermal_stress_MPa"]
        df["von_mises_stress"] = np.sqrt(h**2 + t**2 - h * t)
        df["stress_margin"] = df["material_yield_strength_MPa"] - df["von_mises_stress"]

        conditions = [
            df["reynolds_number"] < 2300,
            (df["reynolds_number"] >= 2300) & (df["reynolds_number"] < 4000),
            df["reynolds_number"] >= 4000,
        ]
        df["flow_regime"] = np.select(conditions, [0, 1, 2], default=2)

        df["inspection_overdue"] = (df["days_since_last_inspection"] > 365).astype(int)
        df["cp_effective"] = ((df["cathodic_protection"] == 1) & (df["cp_potential_mV"] < -850)).astype(int)
        df["age_material_interaction"] = df["pipe_age_years"] * df["corrosion_rate_mmpy"]
        df["pressure_temp_product"] = df["operating_pressure_bar"] * df["operating_temp_C"]

        df["anomaly_score_composite"] = (
            0.5 * df["acoustic_emission_dB"] / 100.0
            + 0.3 * df["temperature_differential_C"] / 20.0
            + 0.2 * df["pressure_fluctuation_bar"] / 3.0
        )

        df["weld_density"] = df["num_welds"] / df["pipe_length_m"].replace(0, np.nan)
        df["weld_density"] = df["weld_density"].fillna(0)

        return df

    def encode_categoricals(self, df):
        df = df.copy()
        for col in CATEGORICAL_COLS:
            if col in df.columns and self.encoders and col in self.encoders:
                le = self.encoders[col]
                df[col] = df[col].astype(str).map(
                    lambda x, _le=le: _le.transform([x])[0] if x in _le.classes_ else 0
                )
        return df

    def prepare_features(self, pipe_data: dict) -> pd.DataFrame:
        """Convert input dict to model-ready feature DataFrame."""
        df = pd.DataFrame([pipe_data])
        df = self.add_derived_features(df)
        df = self.encode_categoricals(df)

        if self.feature_columns:
            for col in self.feature_columns:
                if col not in df.columns:
                    df[col] = 0
            df = df[self.feature_columns]

        numeric_cols = df.select_dtypes(include=[np.number]).columns.tolist()
        if self.scaler:
            df[numeric_cols] = self.scaler.transform(df[numeric_cols])

        return df

    def predict(self, pipe_data: dict) -> dict:
        """Run full prediction pipeline on a single pipe."""
        if not self.loaded:
            raise RuntimeError("Models not loaded. Train models first.")

        features = self.prepare_features(pipe_data)

        # Binary prediction (XGBoost primary)
        xgb = self.models["xgboost"]
        leak_proba = float(xgb.predict_proba(features)[0, 1])
        leak_detected = bool(leak_proba >= 0.5)

        # Severity prediction
        sev_model = self.models["xgboost_severity"]
        sev_proba = sev_model.predict_proba(features)[0]
        sev_idx = int(np.argmax(sev_proba))
        severity = SEVERITY_LABELS[sev_idx]
        severity_probs = {SEVERITY_LABELS[i]: round(float(p), 4) for i, p in enumerate(sev_proba)}

        # Anomaly detection
        iso = self.models["isolation_forest"]
        is_anomaly = bool(iso.predict(features)[0] == -1)

        # RUL from raw data
        remaining_wall_mm = pipe_data.get("wall_thickness_mm", 10) * pipe_data.get("remaining_wall_pct", 100) / 100
        corr_rate = pipe_data.get("corrosion_rate_mmpy", 0)
        rul = round((remaining_wall_mm - 1.0) / corr_rate, 1) if corr_rate > 0 else None

        # Feature importance (top risk factors)
        fi = xgb.feature_importances_
        feature_names = self.feature_columns or features.columns.tolist()
        top_indices = np.argsort(fi)[::-1][:5]
        top_factors = [
            {"feature": feature_names[i], "importance": round(float(fi[i]), 4)}
            for i in top_indices
        ]

        return {
            "leak_detected": leak_detected,
            "leak_probability": round(leak_proba, 4),
            "severity": severity,
            "severity_probabilities": severity_probs,
            "risk_score": round(leak_proba, 4),
            "remaining_useful_life_years": rul,
            "is_anomaly": is_anomaly,
            "top_risk_factors": top_factors,
        }


# Singleton instance
model_service = ModelService()
