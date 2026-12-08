from datetime import datetime
import io
import json
from pathlib import Path
from typing import Any, Dict, List
import joblib
import numpy as np
import pandas as pd
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

app = FastAPI(title="Customer Churn Intelligence API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
pipeline = joblib.load("best_churn_pipeline.pkl")
STORE_FILE = Path("predictions_store.json")

HIGH_BALANCE_THRESHOLD = 127644.24
DEFAULT_SALARY_BALANCE_RATIO = 0.839258

FEATURE_COLS = [
    "credit_score",
    "country",
    "gender",
    "age",
    "tenure",
    "balance",
    "products_number",
    "credit_card",
    "active_member",
    "estimated_salary",
    "balance_per_product",
    "salary_balance_ratio",
    "age_group",
    "tenure_bucket",
    "high_balance",
]


def load_store() -> List[Dict[str, Any]]:
    if not STORE_FILE.exists():
        return []
    try:
        data = json.loads(STORE_FILE.read_text(encoding="utf-8"))
        return data if isinstance(data, list) else []
    except Exception:
        return []


def save_store(items: List[Dict[str, Any]]) -> None:
    STORE_FILE.write_text(json.dumps(items, indent=2), encoding="utf-8")


def engineer_churn_features(raw_df: pd.DataFrame) -> pd.DataFrame:
    df = raw_df.copy()

    for col, default in [
        ("credit_score", 650),
        ("country", "France"),
        ("gender", "Female"),
        ("age", 39),
        ("tenure", 5),
        ("balance", 0.0),
        ("products_number", 1),
        ("credit_card", 1),
        ("active_member", 1),
        ("estimated_salary", 100000.0),
    ]:
        if col not in df.columns:
            df[col] = default

    df["balance_per_product"] = (
        df["balance"] / df["products_number"].replace(0, np.nan)
    ).fillna(0)

    ratio = df["estimated_salary"] / df["balance"].replace(0, np.nan)
    ratio = ratio.replace([np.inf, -np.inf], np.nan).fillna(DEFAULT_SALARY_BALANCE_RATIO)
    df["salary_balance_ratio"] = ratio

    bins_age = [0, 25, 35, 45, 55, 65, 100]
    labels_age = ["<25", "25-34", "35-44", "45-54", "55-64", "65+"]
    df["age_group"] = pd.cut(df["age"], bins=bins_age, labels=labels_age).astype("object")

    bins_tenure = [-1, 0, 2, 5, 10, 100]
    labels_tenure = ["0", "1-2", "3-5", "6-10", "10+"]
    df["tenure_bucket"] = pd.cut(
        df["tenure"], bins=bins_tenure, labels=labels_tenure
    ).astype("object")

    df["high_balance"] = (df["balance"] > HIGH_BALANCE_THRESHOLD).astype("object")

    for col in ["country", "gender", "credit_card", "active_member"]:
        df[col] = df[col].astype("object")

    return df[FEATURE_COLS]


class CustomerInput(BaseModel):
    customer_name: str = "Applicant"
    credit_score: int
    country: str
    gender: str
    age: int
    tenure: int
    balance: float
    products_number: int
    credit_card: int
    active_member: int
    estimated_salary: float


@app.get("/")
def health():
    return {
        "status": "ok",
        "model": "GradientBoostingClassifier",
        "cv_roc_auc": 0.8628,
        "test_roc_auc": 0.8692,
    }


@app.post("/predict")
def predict_single(payload: CustomerInput):
    row_df = pd.DataFrame([payload.model_dump()])
    X_input = engineer_churn_features(row_df)

    pred = int(pipeline.predict(X_input)[0])
    prob = float(pipeline.predict_proba(X_input)[0, 1])
    risk_level = "High" if prob >= 0.6 else "Medium" if prob >= 0.35 else "Low"

    return {
        "customer_name": payload.customer_name,
        "churn_prediction": pred,
        "churn_probability": round(prob, 4),
        "churn_percentage": round(prob * 100, 2),
        "risk_level": risk_level,
    }


@app.post("/predict-batch")
async def predict_batch(file: UploadFile = File(...)):
    content = await file.read()
    raw_df = pd.read_csv(io.BytesIO(content))
    X_input = engineer_churn_features(raw_df)

    preds = pipeline.predict(X_input)
    probs = pipeline.predict_proba(X_input)[:, 1]

    results = []
    for i, prob in enumerate(probs):
        p = float(prob)
        risk = "High" if p >= 0.6 else "Medium" if p >= 0.35 else "Low"
        cust_id = (
            str(raw_df["customer_id"].iloc[i])
            if "customer_id" in raw_df.columns
            else f"CUST-{i + 1:03d}"
        )
        results.append(
            {
                "id": cust_id,
                "country": str(raw_df["country"].iloc[i]) if "country" in raw_df.columns else "-",
                "age": int(raw_df["age"].iloc[i]) if "age" in raw_df.columns else "-",
                "balance": float(raw_df["balance"].iloc[i]) if "balance" in raw_df.columns else 0.0,
                "churn_prediction": int(preds[i]),
                "churn_probability": round(p, 4),
                "churn_percentage": round(p * 100, 2),
                "risk_level": risk,
            }
        )

    high_count = sum(1 for r in results if r["risk_level"] == "High")
    low_count = sum(1 for r in results if r["risk_level"] == "Low")
    avg_prob = round(sum(r["churn_percentage"] for r in results) / max(len(results), 1), 2)

    return {
        "total": len(results),
        "low_risk_count": low_count,
        "high_risk_count": high_count,
        "avg_churn_percentage": avg_prob,
        "records": results,
    }


@app.get("/predictions")
def get_predictions():
    return {"predictions": load_store()}


@app.post("/predictions")
def add_prediction(record: Dict[str, Any]):
    items = load_store()
    entry = {
        **record,
        "id": record.get("id") or f"{int(datetime.now().timestamp() * 1000)}",
        "timestamp": record.get("timestamp") or datetime.now().strftime("%I:%M:%S %p"),
    }
    items.insert(0, entry)
    save_store(items)
    return entry


@app.delete("/predictions")
def clear_predictions():
    save_store([])
    return {"status": "cleared"}


@app.delete("/predictions/{pred_id}")
def delete_prediction(pred_id: str):
    items = load_store()
    updated = [item for item in items if str(item.get("id")) != str(pred_id)]
    if len(updated) == len(items):
        raise HTTPException(status_code=404, detail="Prediction not found")
    save_store(updated)
    return {"status": "deleted", "id": pred_id}