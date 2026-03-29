"""Pydantic schemas for API request/response validation."""
from pydantic import BaseModel, Field
from typing import Optional
from enum import Enum


class SeverityLevel(str, Enum):
    NONE = "None"
    LOW = "Low Risk"
    MEDIUM = "Medium Risk"
    HIGH = "High Risk"
    CRITICAL = "Critical"


class PipeInput(BaseModel):
    """Input schema for single pipe prediction."""
    pipe_material: str = Field(..., description="Pipe material (e.g., Carbon Steel)")
    nps_diameter_inch: float = Field(..., ge=0.5, le=48)
    inner_diameter_mm: float = Field(..., gt=0)
    wall_thickness_mm: float = Field(..., gt=0, le=50)
    schedule: str = Field(..., description="ASME schedule (e.g., SCH 40)")
    pipe_length_m: float = Field(..., gt=0)
    pipe_age_years: float = Field(..., ge=0)
    elevation_change_m: float = 0.0

    material_roughness_mm: float = Field(..., ge=0)
    material_yield_strength_MPa: float = Field(..., gt=0)

    fluid_type: str = Field(..., description="Fluid type (e.g., Crude Oil)")
    fluid_density_kgm3: float = Field(..., gt=0)
    fluid_viscosity_Pa_s: float = Field(..., gt=0)
    is_corrosive_fluid: int = Field(..., ge=0, le=1)

    design_pressure_bar: float = Field(..., gt=0)
    operating_pressure_bar: float = Field(..., gt=0)
    inlet_pressure_bar: float = Field(..., gt=0)
    outlet_pressure_bar: float = Field(..., gt=0)
    pressure_drop_bar: float = Field(..., ge=0)
    pressure_drop_per_100m_bar: float = Field(..., ge=0)
    operating_temp_C: float = 25.0
    ambient_temp_C: float = 25.0
    humidity_pct: float = Field(50.0, ge=0, le=100)

    flow_velocity_ms: float = Field(..., gt=0)
    reynolds_number: float = Field(..., gt=0)
    friction_factor: float = Field(..., gt=0)

    corrosion_rate_mmpy: float = Field(..., ge=0)
    wall_loss_mm: float = Field(..., ge=0)
    remaining_wall_pct: float = Field(..., ge=0, le=100)
    vibration_mm_s: float = Field(0.0, ge=0)
    hoop_stress_MPa: float = Field(..., ge=0)
    thermal_stress_MPa: float = Field(0.0, ge=0)
    stress_ratio: float = Field(..., ge=0)

    environment: str = "Indoor Industrial"
    soil_corrosivity_index: float = Field(0.1, ge=0, le=1)
    insulation_type: str = "None"
    coating_type: str = "None"
    cathodic_protection: int = Field(0, ge=0, le=1)
    cp_potential_mV: float = 0.0

    joint_type: str = "Butt Weld"
    days_since_last_inspection: int = Field(365, ge=0)
    last_inspection_method: str = "Visual"
    num_previous_repairs: int = Field(0, ge=0)
    num_welds: int = Field(1, ge=0)

    acoustic_emission_dB: float = Field(30.0, ge=0)
    temperature_differential_C: float = 0.0
    pressure_fluctuation_bar: float = Field(0.0, ge=0)
    flow_rate_deviation_pct: float = 0.0

    class Config:
        json_schema_extra = {
            "example": {
                "pipe_material": "Carbon Steel",
                "nps_diameter_inch": 6.0,
                "inner_diameter_mm": 143.26,
                "wall_thickness_mm": 9.53,
                "schedule": "SCH 40",
                "pipe_length_m": 245.8,
                "pipe_age_years": 12.4,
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
                "wall_loss_mm": 1.86,
                "remaining_wall_pct": 80.5,
                "vibration_mm_s": 4.2,
                "hoop_stress_MPa": 78.3,
                "thermal_stress_MPa": 45.6,
                "stress_ratio": 0.31,
                "environment": "Offshore Platform",
                "soil_corrosivity_index": 0.9,
                "insulation_type": "Mineral Wool",
                "coating_type": "3LPE",
                "cathodic_protection": 1,
                "cp_potential_mV": -950,
                "joint_type": "Butt Weld",
                "days_since_last_inspection": 365,
                "last_inspection_method": "UT Thickness",
                "num_previous_repairs": 2,
                "num_welds": 41,
                "acoustic_emission_dB": 35.2,
                "temperature_differential_C": 1.8,
                "pressure_fluctuation_bar": 0.45,
                "flow_rate_deviation_pct": 2.1,
            }
        }


class PredictionResult(BaseModel):
    """Output schema for leak prediction."""
    leak_detected: bool
    leak_probability: float = Field(..., ge=0, le=1)
    severity: SeverityLevel
    severity_probabilities: dict[str, float]
    risk_score: float = Field(..., ge=0, le=1)
    remaining_useful_life_years: Optional[float] = None
    is_anomaly: bool = False
    top_risk_factors: list[dict] = []


class BatchPredictionResult(BaseModel):
    """Output schema for batch predictions."""
    total_pipes: int
    predictions: list[dict]
    summary: dict


class HealthResponse(BaseModel):
    status: str
    models_loaded: bool
    model_names: list[str]


class DashboardStats(BaseModel):
    total_pipes: int
    leak_count: int
    leak_rate: float
    severity_distribution: dict[str, int]
    avg_remaining_life: float
    high_risk_count: int
    critical_count: int
