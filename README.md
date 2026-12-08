# 📊 ChurnIQ — Customer Churn Prediction System

ChurnIQ is a full-stack Machine Learning web application designed to predict customer churn and identify customers who are more likely to leave a service. It provides individual customer assessments, batch CSV predictions, model performance analytics, and prediction history through a simple and interactive interface.

Built using **React + Vite, FastAPI, and Scikit-learn**, with a Gradient Boosting classification model.

---

## 🚀 Live Application

- **Frontend:** https://customer-churn-predictions-steel.vercel.app/
- **Backend API:** https://customer-churn-predictions-lj1g.onrender.com/

---

## 📸 Application Screenshots

### 1. Overview Dashboard
![Overview](./Overview.png)

### 2. Customer Assessment
![Assessment](./Assesment.png)

### 3. Batch Scoring
![Batch Scoring](./Batch%20Scoring.png)

### 4. Prediction History
![History](./HIstory.png)

### 5. Analytics Dashboard
![Analytics](./Analytics.png)

### 6. How It Works
![How It Works](./HowItWorks.png)

---

## ✨ Key Features

- **Customer Churn Assessment:** Enter individual customer details and predict the probability of churn.
- **Risk Classification:** Categorizes customers into Low, Medium, and High-risk groups based on predicted churn probability.
- **Batch CSV Scoring:** Upload CSV files to generate predictions for multiple customers simultaneously.
- **Prediction History:** View and track previously performed customer assessments.
- **Analytics Dashboard:** Explore model performance, ROC-AUC comparisons, feature importance, and customer churn patterns.
- **Cutoff Simulator:** Experiment with different probability thresholds and understand their impact on classification.
- **Model Information:** View the machine learning workflow, engineered features, and model evaluation details.

---

## 🧠 Machine Learning Model

The application uses a **GradientBoostingClassifier** from Scikit-learn for customer churn classification.

### Model Performance

| Evaluation Metric | Score |
|---|---:|
| 5-Fold Stratified CV ROC-AUC | 0.8628 |
| Test Set ROC-AUC | 0.8692 |

### Feature Engineering

The following additional features are created during preprocessing:

| Feature | Description |
|---|---|
| `balance_per_product` | Average balance per product |
| `salary_balance_ratio` | Ratio between estimated salary and balance |
| `age_group` | Groups customers based on age |
| `tenure_bucket` | Groups customers based on account tenure |
| `high_balance` | Identifies customers with higher balances |

The engineered features help the model capture additional patterns in customer behavior.

---

## 🛠️ Tech Stack

| Category | Technologies |
|---|---|
| Frontend | React.js, Vite |
| Styling | Tailwind CSS |
| Backend | Python, FastAPI |
| Machine Learning | Scikit-learn |
| Model | GradientBoostingClassifier |
| Data Processing | Pandas, NumPy |
| API Communication | REST API |
| Frontend Deployment | Vercel |
| Backend Deployment | Render |
| Version Control | Git, GitHub |

---

## 📂 Project Structure

```text
Customer Churn Prediction/
│
├── backend/
│   ├── main.py
│   ├── requirements.txt
│   └── .gitignore
│
├── frontend/
│   ├── src/
│   ├── public/
│   ├── package.json
│   ├── vite.config.js
│   └── .gitignore
│
├── Overview.png
├── Assessment.png
├── Batch Scoring.png
├── History.png
├── Analytics.png
├── HowItWorks.png
│
├── .gitignore
└── README.md
```

---

## ⚙️ Local Installation & Setup

### Prerequisites

- Python 3.9+
- Node.js and npm
- Git

### 1. Clone the Repository

```bash
git clone <YOUR_GITHUB_REPOSITORY_URL>
```

```bash
cd Customer-Churn-Prediction
```

### 2. Backend Setup (FastAPI)

Navigate to the backend folder:

```bash
cd backend
```

Create a virtual environment:

```bash
python -m venv venv
```

Activate the environment on Windows:

```bash
venv\Scripts\activate
```

Install the dependencies:

```bash
pip install -r requirements.txt
```

Start the FastAPI server:

```bash
uvicorn main:app --reload
```

Backend API:

```text
http://127.0.0.1:8000
```

API Documentation:

```text
http://127.0.0.1:8000/docs
```

### 3. Frontend Setup (React + Vite)

Open another terminal and navigate to the frontend folder:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

Create a `.env.local` file inside the frontend directory:

```env
VITE_API_BASE=http://127.0.0.1:8000
```

Start the development server:

```bash
npm run dev
```

Open the local application using the URL displayed in your terminal.

---

## ☁️ Deployment Architecture

The application follows a separate frontend and backend deployment architecture.

**Frontend — Vercel**
- Built using React and Vite.
- Deployed through the frontend directory.
- API endpoint configured using `VITE_API_BASE`.

**Backend — Render**
- Built using FastAPI.
- Handles customer data processing and model predictions.
- Runs using Uvicorn.

Deployment command:

```bash
uvicorn main:app --host 0.0.0.0 --port $PORT
```

---

## 🔄 Application Workflow

1. User enters customer details or uploads a CSV file.
2. Frontend validates the submitted information.
3. Customer data is sent to the FastAPI backend.
4. Backend performs preprocessing and feature engineering.
5. Gradient Boosting model generates churn predictions.
6. Prediction probabilities are converted into risk categories.
7. Results are displayed on the frontend.
8. Users can explore analytics and previous assessments.

---

## 🎯 Project Objective

The main objective of ChurnIQ is to demonstrate how Machine Learning can be integrated into a full-stack web application to identify potential customer churn.

It provides an interactive way to assess customer risk, analyze prediction results, and understand model performance.

---

## 👨‍💻 Author

**ELLURU RAJESH**

B.Tech — Computer Science and Engineering (Data Science)



---

⭐ If you find this project interesting, consider giving it a star!
