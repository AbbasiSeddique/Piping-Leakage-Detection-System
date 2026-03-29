"""
Feature engineering: 12 derived features per Section 4 of the implementation plan.
"""
import numpy as np
import pandas as pd


def add_derived_features(df):
    df = df.copy()

    # 1. Pressure ratio - overpressure indicator
    df["pressure_ratio"] = df["operating_pressure_bar"] / df["design_pressure_bar"].replace(0, np.nan)
    df["pressure_ratio"] = df["pressure_ratio"].fillna(0).clip(0, 2)

    # 2. Wall loss rate - degradation velocity (mm/year)
    df["wall_loss_rate"] = df["wall_loss_mm"] / df["pipe_age_years"].replace(0, np.nan)
    df["wall_loss_rate"] = df["wall_loss_rate"].fillna(0)

    # 3. Remaining useful life (years)
    min_wall_mm = 1.0  # minimum allowable wall thickness
    remaining_wall_mm = df["wall_thickness_mm"] * df["remaining_wall_pct"] / 100.0
    df["remaining_life_yrs"] = (
        (remaining_wall_mm - min_wall_mm) / df["corrosion_rate_mmpy"].replace(0, np.nan)
    )
    df["remaining_life_yrs"] = df["remaining_life_yrs"].fillna(999).clip(0, 999)

    # 4. Von Mises stress (simplified biaxial)
    h = df["hoop_stress_MPa"]
    t = df["thermal_stress_MPa"]
    df["von_mises_stress"] = np.sqrt(h**2 + t**2 - h * t)

    # 5. Stress margin
    df["stress_margin"] = df["material_yield_strength_MPa"] - df["von_mises_stress"]

    # 6. Flow regime (categorical encoded as int)
    conditions = [
        df["reynolds_number"] < 2300,
        (df["reynolds_number"] >= 2300) & (df["reynolds_number"] < 4000),
        df["reynolds_number"] >= 4000,
    ]
    choices = [0, 1, 2]  # 0=Laminar, 1=Transition, 2=Turbulent
    df["flow_regime"] = np.select(conditions, choices, default=2)

    # 7. Inspection overdue flag
    df["inspection_overdue"] = (df["days_since_last_inspection"] > 365).astype(int)

    # 8. CP effectiveness indicator
    df["cp_effective"] = (
        (df["cathodic_protection"] == 1) & (df["cp_potential_mV"] < -850)
    ).astype(int)

    # 9. Age-material interaction (cumulative degradation proxy)
    df["age_material_interaction"] = df["pipe_age_years"] * df["corrosion_rate_mmpy"]

    # 10. Pressure-temperature product (combined loading)
    df["pressure_temp_product"] = df["operating_pressure_bar"] * df["operating_temp_C"]

    # 11. Anomaly score composite (multi-sensor anomaly)
    ae_norm = df["acoustic_emission_dB"] / 100.0
    td_norm = df["temperature_differential_C"] / 20.0
    pf_norm = df["pressure_fluctuation_bar"] / 3.0
    df["anomaly_score_composite"] = 0.5 * ae_norm + 0.3 * td_norm + 0.2 * pf_norm

    # 12. Weld density (failure point concentration)
    df["weld_density"] = df["num_welds"] / df["pipe_length_m"].replace(0, np.nan)
    df["weld_density"] = df["weld_density"].fillna(0)

    print(f"Added 12 derived features. Total columns: {len(df.columns)}")
    return df


DERIVED_FEATURE_NAMES = [
    "pressure_ratio", "wall_loss_rate", "remaining_life_yrs",
    "von_mises_stress", "stress_margin", "flow_regime",
    "inspection_overdue", "cp_effective", "age_material_interaction",
    "pressure_temp_product", "anomaly_score_composite", "weld_density",
]
