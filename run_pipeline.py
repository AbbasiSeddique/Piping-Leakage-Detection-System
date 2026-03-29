"""Run the full data pipeline: load, validate, clean, engineer features, split, scale."""
from ml.data_pipeline import run_pipeline

if __name__ == "__main__":
    run_pipeline()
