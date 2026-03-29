"""
Data pipeline: loading, validation, cleaning, splitting, and scaling.
"""
import os
import json
import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler, LabelEncoder
import joblib

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_DIR = os.path.join(BASE_DIR, "data")
MODEL_DIR = os.path.join(BASE_DIR, "models")

CATEGORICAL_COLS = [
    "pipe_material", "fluid_type", "joint_type", "environment",
    "schedule", "insulation_type", "coating_type", "last_inspection_method",
]

TARGET_BINARY = "leak_detected"
TARGET_SEVERITY = "leak_severity"
TARGET_SCORE = "leak_probability_score"

DROP_COLS = ["pipe_id", TARGET_BINARY, TARGET_SEVERITY, TARGET_SCORE]

SEVERITY_ORDER = ["None", "Low Risk", "Medium Risk", "High Risk", "Critical"]


def load_raw_data(path=None):
    if path is None:
        path = os.path.join(BASE_DIR, "piping_leak_dataset_50k.csv")
    df = pd.read_csv(path)
    print(f"Loaded {len(df)} records, {len(df.columns)} columns")
    return df


def load_reference_tables(path=None):
    if path is None:
        path = os.path.join(BASE_DIR, "reference_tables.json")
    with open(path) as f:
        return json.load(f)


def validate(df):
    issues = []
    if df.isnull().sum().sum() > 0:
        null_cols = df.columns[df.isnull().any()].tolist()
        issues.append(f"Null values in: {null_cols}")

    numeric_cols = df.select_dtypes(include=[np.number]).columns
    for col in numeric_cols:
        neg_count = (df[col] < 0).sum()
        if neg_count > 0 and col not in [
            "elevation_change_m", "cp_potential_mV", "ambient_temp_C",
            "temperature_differential_C", "flow_rate_deviation_pct",
        ]:
            pass  # Some columns can be negative

    if len(df) != df["pipe_id"].nunique():
        issues.append("Duplicate pipe_id values found")

    print(f"Validation: {len(issues)} issues found" if issues else "Validation: PASSED")
    for i in issues:
        print(f"  - {i}")
    return issues


def clean(df):
    df = df.copy()
    # Cap outliers at 1st/99th percentile for numeric columns
    numeric_cols = df.select_dtypes(include=[np.number]).columns
    for col in numeric_cols:
        q01, q99 = df[col].quantile(0.01), df[col].quantile(0.99)
        df[col] = df[col].clip(q01, q99)
    # Fill any nulls with median/mode
    for col in df.columns:
        if df[col].isnull().any():
            if df[col].dtype in [np.float64, np.int64]:
                df[col] = df[col].fillna(df[col].median())
            else:
                df[col] = df[col].fillna(df[col].mode()[0])
    return df


def encode_categoricals(df, encoders=None, fit=True):
    df = df.copy()
    if encoders is None:
        encoders = {}
    for col in CATEGORICAL_COLS:
        if col not in df.columns:
            continue
        if fit:
            le = LabelEncoder()
            df[col] = le.fit_transform(df[col].astype(str))
            encoders[col] = le
        else:
            le = encoders[col]
            # Handle unseen labels
            df[col] = df[col].astype(str).map(
                lambda x, _le=le: _le.transform([x])[0]
                if x in _le.classes_
                else -1
            )
    return df, encoders


def split_data(df, test_size=0.1, val_size=0.1, random_state=42):
    y_binary = df[TARGET_BINARY]
    y_severity = df[TARGET_SEVERITY]
    y_score = df[TARGET_SCORE]

    feature_cols = [c for c in df.columns if c not in DROP_COLS]
    X = df[feature_cols]

    # First split: train+val vs test (stratify on binary label)
    X_trainval, X_test, y_bin_tv, y_bin_test = train_test_split(
        X, y_binary, test_size=test_size, random_state=random_state,
        stratify=y_binary,
    )
    y_sev_tv = y_severity.loc[X_trainval.index]
    y_sev_test = y_severity.loc[X_test.index]
    y_score_tv = y_score.loc[X_trainval.index]
    y_score_test = y_score.loc[X_test.index]

    # Second split: train vs val
    val_frac = val_size / (1 - test_size)
    X_train, X_val, y_bin_train, y_bin_val = train_test_split(
        X_trainval, y_bin_tv, test_size=val_frac, random_state=random_state,
        stratify=y_bin_tv,
    )
    y_sev_train = y_sev_tv.loc[X_train.index]
    y_sev_val = y_sev_tv.loc[X_val.index]
    y_score_train = y_score_tv.loc[X_train.index]
    y_score_val = y_score_tv.loc[X_val.index]

    print(f"Train: {len(X_train)} | Val: {len(X_val)} | Test: {len(X_test)}")
    print(f"Leak rate - Train: {y_bin_train.mean():.3f} | Val: {y_bin_val.mean():.3f} | Test: {y_bin_test.mean():.3f}")

    return {
        "X_train": X_train, "X_val": X_val, "X_test": X_test,
        "y_binary_train": y_bin_train, "y_binary_val": y_bin_val, "y_binary_test": y_bin_test,
        "y_severity_train": y_sev_train, "y_severity_val": y_sev_val, "y_severity_test": y_sev_test,
        "y_score_train": y_score_train, "y_score_val": y_score_val, "y_score_test": y_score_test,
    }


def scale_features(X_train, X_val=None, X_test=None, scaler=None):
    numeric_cols = X_train.select_dtypes(include=[np.number]).columns.tolist()
    if scaler is None:
        scaler = StandardScaler()
        X_train[numeric_cols] = scaler.fit_transform(X_train[numeric_cols])
    else:
        X_train[numeric_cols] = scaler.transform(X_train[numeric_cols])

    if X_val is not None:
        X_val = X_val.copy()
        X_val[numeric_cols] = scaler.transform(X_val[numeric_cols])
    if X_test is not None:
        X_test = X_test.copy()
        X_test[numeric_cols] = scaler.transform(X_test[numeric_cols])

    return X_train, X_val, X_test, scaler


def run_pipeline(csv_path=None):
    """Execute the full data pipeline and save artifacts."""
    os.makedirs(DATA_DIR, exist_ok=True)
    os.makedirs(MODEL_DIR, exist_ok=True)

    # 1. Load
    df = load_raw_data(csv_path)

    # 2. Validate
    validate(df)

    # 2.5 Fill severity NaN BEFORE cleaning (NaN means "None" severity)
    df[TARGET_SEVERITY] = df[TARGET_SEVERITY].fillna("None")

    # 3. Clean
    df = clean(df)

    # 4. Feature engineering (imported here to avoid circular)
    from ml.feature_engineering import add_derived_features
    df = add_derived_features(df)

    # 5. Encode severity labels (NaN = "None" = class 0)
    df[TARGET_SEVERITY] = df[TARGET_SEVERITY].fillna("None")
    severity_map = {s: i for i, s in enumerate(SEVERITY_ORDER)}
    df[TARGET_SEVERITY] = df[TARGET_SEVERITY].map(severity_map)

    # 6. Encode categoricals
    df, encoders = encode_categoricals(df, fit=True)

    # 7. Split
    splits = split_data(df)

    # 8. Scale
    X_train, X_val, X_test, scaler = scale_features(
        splits["X_train"].copy(),
        splits["X_val"].copy(),
        splits["X_test"].copy(),
    )
    splits["X_train"] = X_train
    splits["X_val"] = X_val
    splits["X_test"] = X_test

    # 9. Save artifacts
    joblib.dump(scaler, os.path.join(MODEL_DIR, "scaler.joblib"))
    joblib.dump(encoders, os.path.join(MODEL_DIR, "label_encoders.joblib"))

    for key, data in splits.items():
        if isinstance(data, pd.Series):
            data = data.to_frame()
        data.to_parquet(os.path.join(DATA_DIR, f"{key}.parquet"))

    print("Pipeline complete. Artifacts saved.")
    return splits, scaler, encoders


if __name__ == "__main__":
    run_pipeline()
