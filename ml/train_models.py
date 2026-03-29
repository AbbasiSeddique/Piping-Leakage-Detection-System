"""
Model training: Random Forest, XGBoost, MLP Neural Network, Isolation Forest.
Handles class imbalance via SMOTE and class weights.
"""
import os
import json
import numpy as np
import pandas as pd
import joblib
from sklearn.ensemble import RandomForestClassifier, IsolationForest
from sklearn.metrics import (
    classification_report, f1_score, roc_auc_score, average_precision_score,
    precision_score, recall_score, brier_score_loss, confusion_matrix,
)
from imblearn.over_sampling import SMOTE
import warnings
warnings.filterwarnings("ignore")

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_DIR = os.path.join(BASE_DIR, "data")
MODEL_DIR = os.path.join(BASE_DIR, "models")


def load_splits():
    splits = {}
    for name in [
        "X_train", "X_val", "X_test",
        "y_binary_train", "y_binary_val", "y_binary_test",
        "y_severity_train", "y_severity_val", "y_severity_test",
        "y_score_train", "y_score_val", "y_score_test",
    ]:
        path = os.path.join(DATA_DIR, f"{name}.parquet")
        splits[name] = pd.read_parquet(path)
    return splits


def apply_smote(X_train, y_train):
    sm = SMOTE(random_state=42, k_neighbors=3)
    X_res, y_res = sm.fit_resample(X_train, y_train)
    print(f"SMOTE: {len(X_train)} -> {len(X_res)} samples (leak rate: {y_res.mean():.3f})")
    return X_res, y_res


def evaluate_binary(model, X, y_true, model_name="Model"):
    y_pred = model.predict(X)
    y_proba = model.predict_proba(X)[:, 1] if hasattr(model, "predict_proba") else y_pred.astype(float)

    metrics = {
        "model": model_name,
        "precision": round(precision_score(y_true, y_pred, zero_division=0), 4),
        "recall": round(recall_score(y_true, y_pred, zero_division=0), 4),
        "f1": round(f1_score(y_true, y_pred, zero_division=0), 4),
        "auc_roc": round(roc_auc_score(y_true, y_proba), 4),
        "auc_pr": round(average_precision_score(y_true, y_proba), 4),
        "brier": round(brier_score_loss(y_true, y_proba), 4),
    }

    # Cost matrix: missed_leak=100, false_alarm=5
    cm = confusion_matrix(y_true, y_pred)
    if cm.shape == (2, 2):
        tn, fp, fn, tp = cm.ravel()
        metrics["cost_score"] = int(fn * 100 + fp * 5)

    print(f"\n{'='*50}")
    print(f"  {model_name} - Binary Classification")
    print(f"{'='*50}")
    for k, v in metrics.items():
        if k != "model":
            print(f"  {k:>12}: {v}")
    print(classification_report(y_true, y_pred, target_names=["No Leak", "Leak"]))
    return metrics


def train_random_forest(X_train, y_train, X_val, y_val):
    print("\n>>> Training Random Forest (baseline)...")
    X_sm, y_sm = apply_smote(X_train, y_train)

    rf = RandomForestClassifier(
        n_estimators=300,
        max_depth=20,
        min_samples_leaf=5,
        class_weight="balanced",
        random_state=42,
        n_jobs=-1,
    )
    rf.fit(X_sm, y_sm)

    metrics = evaluate_binary(rf, X_val, y_val, "Random Forest")
    joblib.dump(rf, os.path.join(MODEL_DIR, "random_forest.joblib"))
    return rf, metrics


def train_xgboost(X_train, y_train, X_val, y_val):
    print("\n>>> Training XGBoost...")
    import xgboost as xgb

    scale_pos = (y_train == 0).sum() / max((y_train == 1).sum(), 1)

    xgb_model = xgb.XGBClassifier(
        learning_rate=0.05,
        max_depth=6,
        n_estimators=500,
        scale_pos_weight=scale_pos,
        eval_metric="aucpr",
        early_stopping_rounds=20,
        random_state=42,
        n_jobs=-1,
        use_label_encoder=False,
    )
    xgb_model.fit(
        X_train, y_train,
        eval_set=[(X_val, y_val)],
        verbose=False,
    )

    metrics = evaluate_binary(xgb_model, X_val, y_val, "XGBoost")
    joblib.dump(xgb_model, os.path.join(MODEL_DIR, "xgboost.joblib"))
    return xgb_model, metrics


def train_mlp(X_train, y_train, X_val, y_val):
    print("\n>>> Training MLP Neural Network (scikit-learn)...")
    from sklearn.neural_network import MLPClassifier

    X_sm, y_sm = apply_smote(X_train, y_train)

    model = MLPClassifier(
        hidden_layer_sizes=(256, 128, 64),
        activation="relu",
        solver="adam",
        learning_rate_init=1e-3,
        max_iter=200,
        early_stopping=True,
        validation_fraction=0.1,
        n_iter_no_change=10,
        random_state=42,
        verbose=False,
    )

    model.fit(X_sm, y_sm)

    metrics = evaluate_binary(model, X_val, y_val, "MLP Neural Network")
    joblib.dump(model, os.path.join(MODEL_DIR, "mlp_model.joblib"))
    return model, metrics


def train_isolation_forest(X_train):
    print("\n>>> Training Isolation Forest (unsupervised anomaly)...")
    iso = IsolationForest(
        n_estimators=200,
        contamination=0.03,  # ~2.8% leak rate
        random_state=42,
        n_jobs=-1,
    )
    iso.fit(X_train)
    joblib.dump(iso, os.path.join(MODEL_DIR, "isolation_forest.joblib"))
    print("  Isolation Forest trained and saved.")
    return iso


def train_severity_model(X_train, y_train, X_val, y_val):
    """XGBoost multi-class for severity prediction."""
    print("\n>>> Training Severity Classifier (XGBoost multi-class)...")
    import xgboost as xgb

    xgb_sev = xgb.XGBClassifier(
        learning_rate=0.05,
        max_depth=6,
        n_estimators=500,
        objective="multi:softprob",
        num_class=5,
        eval_metric="mlogloss",
        early_stopping_rounds=20,
        random_state=42,
        n_jobs=-1,
        use_label_encoder=False,
    )
    xgb_sev.fit(
        X_train, y_train,
        eval_set=[(X_val, y_val)],
        verbose=False,
    )

    y_pred = xgb_sev.predict(X_val)
    severity_names = ["None", "Low Risk", "Medium Risk", "High Risk", "Critical"]
    print(classification_report(y_val, y_pred, target_names=severity_names, zero_division=0))

    macro_f1 = f1_score(y_val, y_pred, average="macro", zero_division=0)
    print(f"  Macro F1: {macro_f1:.4f}")

    joblib.dump(xgb_sev, os.path.join(MODEL_DIR, "xgboost_severity.joblib"))
    return xgb_sev, macro_f1


def get_feature_importance(model, feature_names, top_n=20):
    if hasattr(model, "feature_importances_"):
        importances = model.feature_importances_
    else:
        return {}
    indices = np.argsort(importances)[::-1][:top_n]
    return {feature_names[i]: round(float(importances[i]), 4) for i in indices}


def run_training():
    os.makedirs(MODEL_DIR, exist_ok=True)
    splits = load_splits()

    X_train = splits["X_train"]
    X_val = splits["X_val"]
    X_test = splits["X_test"]
    y_bin_train = splits["y_binary_train"].values.ravel()
    y_bin_val = splits["y_binary_val"].values.ravel()
    y_bin_test = splits["y_binary_test"].values.ravel()
    y_sev_train = splits["y_severity_train"].values.ravel()
    y_sev_val = splits["y_severity_val"].values.ravel()

    all_metrics = []

    # 1. Random Forest
    rf, rf_metrics = train_random_forest(X_train, y_bin_train, X_val, y_bin_val)
    all_metrics.append(rf_metrics)

    # 2. XGBoost
    xgb_model, xgb_metrics = train_xgboost(X_train, y_bin_train, X_val, y_bin_val)
    all_metrics.append(xgb_metrics)

    # 3. MLP
    mlp_model, mlp_metrics = train_mlp(X_train, y_bin_train, X_val, y_bin_val)
    all_metrics.append(mlp_metrics)

    # 4. Isolation Forest
    iso = train_isolation_forest(X_train)

    # 5. Severity model
    sev_model, sev_f1 = train_severity_model(X_train, y_sev_train, X_val, y_sev_val)

    # Feature importance from best model (XGBoost)
    fi = get_feature_importance(xgb_model, X_train.columns.tolist())
    print("\n>>> Top Feature Importances (XGBoost):")
    for feat, imp in fi.items():
        print(f"  {feat:>35}: {imp}")

    # Test set evaluation of best model
    print("\n>>> Final Test Set Evaluation (XGBoost):")
    test_metrics = evaluate_binary(xgb_model, X_test, y_bin_test, "XGBoost (Test)")
    all_metrics.append(test_metrics)

    # Save comparison
    with open(os.path.join(MODEL_DIR, "model_comparison.json"), "w") as f:
        json.dump(all_metrics, f, indent=2)

    with open(os.path.join(MODEL_DIR, "feature_importance.json"), "w") as f:
        json.dump(fi, f, indent=2)

    print("\nAll models trained and saved to /models/")
    return all_metrics


if __name__ == "__main__":
    run_training()
