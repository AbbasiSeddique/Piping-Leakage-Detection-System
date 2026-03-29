"""API routes for leak prediction endpoints."""
import io
import json
from fastapi import APIRouter, HTTPException, UploadFile, File
from fastapi.responses import StreamingResponse
import pandas as pd

from ..schemas import PipeInput, PredictionResult, BatchPredictionResult, DashboardStats
from ..services.model_service import model_service

router = APIRouter(prefix="/api/v1", tags=["predictions"])


@router.post("/predict", response_model=PredictionResult)
async def predict_single(pipe: PipeInput):
    """Predict leak risk for a single pipe segment."""
    if not model_service.loaded:
        raise HTTPException(503, "Models not loaded. Train models first.")
    try:
        result = model_service.predict(pipe.model_dump())
        return result
    except Exception as e:
        raise HTTPException(500, f"Prediction failed: {str(e)}")


@router.post("/predict/batch", response_model=BatchPredictionResult)
async def predict_batch(file: UploadFile = File(...)):
    """Upload CSV for batch prediction. Returns predictions for all pipe segments."""
    if not model_service.loaded:
        raise HTTPException(503, "Models not loaded. Train models first.")

    content = await file.read()
    try:
        df = pd.read_csv(io.BytesIO(content))
    except Exception:
        raise HTTPException(400, "Invalid CSV file")

    predictions = []
    for _, row in df.iterrows():
        try:
            result = model_service.predict(row.to_dict())
            result["pipe_id"] = row.get("pipe_id", f"PIPE-{len(predictions):06d}")
            predictions.append(result)
        except Exception as e:
            predictions.append({
                "pipe_id": row.get("pipe_id", "UNKNOWN"),
                "error": str(e),
            })

    leak_count = sum(1 for p in predictions if p.get("leak_detected", False))
    severity_dist = {}
    for p in predictions:
        sev = p.get("severity", "Unknown")
        severity_dist[sev] = severity_dist.get(sev, 0) + 1

    return {
        "total_pipes": len(predictions),
        "predictions": predictions,
        "summary": {
            "leak_count": leak_count,
            "leak_rate": round(leak_count / max(len(predictions), 1), 4),
            "severity_distribution": severity_dist,
        },
    }


@router.post("/predict/batch/download")
async def predict_batch_download(file: UploadFile = File(...)):
    """Upload CSV, run predictions, return results as downloadable CSV."""
    if not model_service.loaded:
        raise HTTPException(503, "Models not loaded.")

    content = await file.read()
    df = pd.read_csv(io.BytesIO(content))

    results = []
    for _, row in df.iterrows():
        try:
            pred = model_service.predict(row.to_dict())
            results.append({
                "pipe_id": row.get("pipe_id", ""),
                "leak_detected": pred["leak_detected"],
                "leak_probability": pred["leak_probability"],
                "severity": pred["severity"],
                "remaining_life_yrs": pred.get("remaining_useful_life_years"),
                "is_anomaly": pred["is_anomaly"],
            })
        except Exception:
            results.append({"pipe_id": row.get("pipe_id", ""), "error": "prediction_failed"})

    result_df = pd.DataFrame(results)
    buf = io.BytesIO()
    result_df.to_csv(buf, index=False)
    buf.seek(0)

    return StreamingResponse(
        buf, media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=predictions.csv"},
    )


@router.post("/whatif", response_model=PredictionResult)
async def what_if_simulation(pipe: PipeInput):
    """What-If simulator: adjust parameters and see instant risk prediction."""
    return await predict_single(pipe)


@router.get("/dashboard/stats", response_model=DashboardStats)
async def get_dashboard_stats():
    """Get summary statistics for the dashboard overview."""
    import os
    csv_path = os.path.join(
        os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))),
        "piping_leak_dataset_50k.csv",
    )

    try:
        df = pd.read_csv(csv_path)
    except FileNotFoundError:
        raise HTTPException(404, "Dataset not found")

    # Compute RUL
    remaining_wall_mm = df["wall_thickness_mm"] * df["remaining_wall_pct"] / 100.0
    rul = (remaining_wall_mm - 1.0) / df["corrosion_rate_mmpy"].replace(0, float("nan"))
    rul = rul.fillna(999).clip(0, 999)

    severity_dist = df["leak_severity"].value_counts().to_dict()

    return {
        "total_pipes": len(df),
        "leak_count": int(df["leak_detected"].sum()),
        "leak_rate": round(float(df["leak_detected"].mean()), 4),
        "severity_distribution": severity_dist,
        "avg_remaining_life": round(float(rul.mean()), 1),
        "high_risk_count": int(severity_dist.get("High Risk", 0)),
        "critical_count": int(severity_dist.get("Critical", 0)),
    }


@router.get("/dashboard/pipes")
async def get_pipes(
    page: int = 1,
    page_size: int = 50,
    sort_by: str = "leak_probability_score",
    sort_desc: bool = True,
    severity: str = None,
    material: str = None,
    environment: str = None,
):
    """Get paginated pipe data with filtering and sorting."""
    import os
    csv_path = os.path.join(
        os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))),
        "piping_leak_dataset_50k.csv",
    )

    df = pd.read_csv(csv_path)

    # Filters
    if severity:
        df = df[df["leak_severity"] == severity]
    if material:
        df = df[df["pipe_material"] == material]
    if environment:
        df = df[df["environment"] == environment]

    # Sort
    if sort_by in df.columns:
        df = df.sort_values(sort_by, ascending=not sort_desc)

    total = len(df)
    start = (page - 1) * page_size
    end = start + page_size
    page_data = df.iloc[start:end]

    return {
        "total": total,
        "page": page,
        "page_size": page_size,
        "data": page_data.to_dict(orient="records"),
    }


@router.get("/dashboard/pipe/{pipe_id}")
async def get_pipe_detail(pipe_id: str):
    """Get detailed information for a single pipe segment."""
    import os
    csv_path = os.path.join(
        os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))),
        "piping_leak_dataset_50k.csv",
    )

    df = pd.read_csv(csv_path)
    pipe_row = df[df["pipe_id"] == pipe_id]

    if pipe_row.empty:
        raise HTTPException(404, f"Pipe {pipe_id} not found")

    pipe_data = pipe_row.iloc[0].to_dict()

    # Run prediction if models loaded
    prediction = None
    if model_service.loaded:
        try:
            prediction = model_service.predict(pipe_data)
        except Exception:
            pass

    return {
        "pipe_data": pipe_data,
        "prediction": prediction,
    }


@router.get("/models/info")
async def get_model_info():
    """Get information about loaded models."""
    import os
    comparison_path = os.path.join(
        os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))),
        "models", "model_comparison.json",
    )
    feature_imp_path = os.path.join(
        os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))),
        "models", "feature_importance.json",
    )

    info = {
        "models_loaded": model_service.loaded,
        "model_names": list(model_service.models.keys()),
    }

    if os.path.exists(comparison_path):
        with open(comparison_path) as f:
            info["model_comparison"] = json.load(f)

    if os.path.exists(feature_imp_path):
        with open(feature_imp_path) as f:
            info["feature_importance"] = json.load(f)

    return info


@router.get("/reference-tables")
async def get_reference_tables():
    """Get reference tables (materials, fluids, etc.) for the What-If simulator."""
    import os
    ref_path = os.path.join(
        os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))),
        "reference_tables.json",
    )
    with open(ref_path) as f:
        return json.load(f)
