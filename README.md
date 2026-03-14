# 🚨 URGENCE237 — Smart Emergency Response & Ambulance Dispatch System

> **Project 11** | Hatho Armand Nicaise · Kamdem Djoko Arthur Vanel  
> Web-based emergency coordination platform for Cameroon

---

## 📋 Overview

URGENCE237 is a full-stack web platform that connects **citizens**, **ambulance dispatchers**, **drivers**, and **hospitals** in real-time. Built to reduce emergency response times in Cameroonian cities, the system enables:

- Citizens to report emergencies instantly via web/mobile
- Dispatchers to assign the nearest available ambulance
- Hospitals to manage bed availability and receive patient alerts
- Authorities to analyze trends and predict high-risk zones using AI/ML

---

## 🌐 Live Features

| Module | Description |
|--------|-------------|
| 📊 **Operations Dashboard** | Real-time KPIs, live dispatch map, active emergency feed |
| 🆘 **Emergency Management** | Log, filter, dispatch, and resolve emergency cases |
| 📡 **Dispatch Center** | Assign ambulances, coordinate hospitals, dispatch log |
| 📝 **Emergency Report Form** | Citizen-facing form with severity classification |
| 📈 **Analytics & AI** | Charts, hotspot analysis, ML predictions (peak demand, hospital capacity) |
| 👤 **Profile & History** | User accounts with role-based access and activity logs |

---

## 🗂️ Project Structure

```
urgence237/
├── index.html          # Complete frontend (single-file SPA)
├── server.js           # Node.js + Express backend API
├── database.sql        # Full MySQL schema with views & stored procedures
├── package.json        # Project dependencies
└── README.md           # This file
```

---

## ⚙️ Tech Stack

| Layer | Technology |
|-------|-----------|
| **Frontend** | HTML5, CSS3, JavaScript (Vanilla SPA) |
| **Backend** | Node.js + Express.js |
| **Database** | MySQL via XAMPP |
| **Deployment** | Vercel (frontend) + Node.js server |
| **Version Control** | GitHub |
| **Data Science** | Python (Pandas, Scikit-learn) — see Data Science section |

---

## 🚀 Getting Started

### Prerequisites
- Node.js v18+
- XAMPP (MySQL + Apache)
- Git

### 1. Clone the Repository
```bash
git clone https://github.com/your-team/urgence237.git
cd urgence237
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Set Up MySQL Database
1. Start XAMPP → Start Apache & MySQL
2. Open **phpMyAdmin** → http://localhost/phpmyadmin
3. Import the schema:
   ```
   Import → Select file: database.sql → Go
   ```

### 4. Configure Environment
Create `.env` file:
```env
PORT=3000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=
DB_NAME=urgence237
JWT_SECRET=urgence237_secret_key_change_in_production
NODE_ENV=development
```

### 5. Connect Backend to MySQL
In `server.js`, replace in-memory db with MySQL (when ready):
```javascript
const mysql = require('mysql2/promise');
const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
});
```

### 6. Start the Server
```bash
# Development (auto-reload)
npm run dev

# Production
npm start
```

### 7. Open in Browser
```
http://localhost:3000
```

---

## 📡 API Reference

All endpoints return JSON. Base URL: `http://localhost:3000/api`

### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/auth/register` | Register new user |
| POST | `/auth/login` | Login, returns token |

**Register body:**
```json
{
  "name": "Jean Mbarga",
  "email": "jean@example.cm",
  "phone": "+237 699 000 001",
  "password": "securepass",
  "role": "citizen",
  "district": "Yaoundé I"
}
```

### Emergencies
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/emergencies` | List all emergencies (filter: ?status=pending&severity=critical) |
| GET | `/emergencies/:id` | Get single emergency |
| POST | `/emergencies` | Report new emergency |
| PATCH | `/emergencies/:id/dispatch` | Assign ambulance |
| PATCH | `/emergencies/:id/resolve` | Mark as resolved |

**Report Emergency body:**
```json
{
  "type": "Road Accident",
  "location": "Mvan Junction, Yaoundé",
  "lat": 3.8450,
  "lng": 11.5040,
  "severity": "critical",
  "reporter_name": "Paul Nkemdirim",
  "reporter_phone": "+237 699 123 456",
  "description": "2 vehicles collided, 3 people injured",
  "victims": 3
}
```

### Ambulances
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/ambulances` | List ambulances (filter: ?status=available) |
| PATCH | `/ambulances/:id/location` | Update GPS location |

### Hospitals
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/hospitals` | List hospitals |
| PATCH | `/hospitals/:id/beds` | Update bed availability |

### Analytics
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/analytics/dashboard` | Summary KPIs |
| GET | `/analytics/hotspots` | High-risk zones |
| GET | `/analytics/predictions` | AI predictions |
| GET | `/analytics/response-times` | Response time stats |

### Health Check
```
GET /api/health
```

---

## 🤖 Data Science Integration

### Python ML Module
Install Python dependencies:
```bash
pip install pandas scikit-learn matplotlib numpy flask
```

Create `ml/predict.py`:
```python
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split
import numpy as np

class EmergencyPredictor:
    def __init__(self):
        self.peak_model = None
        self.hotspot_model = None
    
    def train_peak_demand(self, historical_data):
        """Train model to predict peak emergency hours"""
        df = pd.DataFrame(historical_data)
        df['hour'] = pd.to_datetime(df['reported_at']).dt.hour
        df['day_of_week'] = pd.to_datetime(df['reported_at']).dt.dayofweek
        df['is_peak'] = df['hour'].apply(lambda h: 1 if 17 <= h <= 20 else 0)
        
        X = df[['hour', 'day_of_week']]
        y = df['is_peak']
        X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2)
        
        self.peak_model = RandomForestClassifier(n_estimators=100)
        self.peak_model.fit(X_train, y_train)
        accuracy = self.peak_model.score(X_test, y_test)
        return accuracy
    
    def predict_next_peak(self, current_hour):
        """Predict if next 3 hours will be peak"""
        hours = [(current_hour + i) % 24 for i in range(1, 4)]
        import datetime
        dow = datetime.datetime.now().weekday()
        predictions = []
        for h in hours:
            features = pd.DataFrame([[h, dow]], columns=['hour', 'day_of_week'])
            prob = self.peak_model.predict_proba(features)[0][1]
            predictions.append({'hour': h, 'peak_probability': round(prob, 2)})
        return predictions
    
    def identify_hotspots(self, incident_data):
        """Cluster incidents to find hotspot zones"""
        from sklearn.cluster import KMeans
        df = pd.DataFrame(incident_data)
        coords = df[['latitude', 'longitude']].dropna()
        
        k = min(5, len(coords))
        kmeans = KMeans(n_clusters=k, random_state=42)
        kmeans.fit(coords)
        
        centers = kmeans.cluster_centers_
        labels = kmeans.labels_
        
        hotspots = []
        for i, center in enumerate(centers):
            cluster_incidents = (labels == i).sum()
            hotspots.append({
                'latitude': round(center[0], 6),
                'longitude': round(center[1], 6),
                'incident_count': int(cluster_incidents),
                'risk_level': 'critical' if cluster_incidents > 50 else
                              'high' if cluster_incidents > 30 else
                              'medium' if cluster_incidents > 15 else 'low'
            })
        
        return sorted(hotspots, key=lambda x: x['incident_count'], reverse=True)


# Flask micro-service to serve predictions to Node.js backend
from flask import Flask, jsonify, request

app_ml = Flask(__name__)
predictor = EmergencyPredictor()

@app_ml.route('/ml/peak-prediction', methods=['POST'])
def peak_prediction():
    data = request.json
    import datetime
    current_hour = datetime.datetime.now().hour
    predictions = predictor.predict_next_peak(current_hour)
    return jsonify({'predictions': predictions})

@app_ml.route('/ml/hotspots', methods=['POST'])
def hotspots():
    data = request.json.get('incidents', [])
    spots = predictor.identify_hotspots(data)
    return jsonify({'hotspots': spots})

if __name__ == '__main__':
    app_ml.run(port=5001)
```

**Call from Node.js:**
```javascript
const axios = require('axios');
const mlPredictions = await axios.post('http://localhost:5001/ml/peak-prediction', {});
```

---

## 👥 User Roles

| Role | Capabilities |
|------|-------------|
| 🧑 **Citizen** | Report emergencies, track status, view history |
| 📡 **Dispatcher** | View all emergencies, assign ambulances, resolve cases |
| 🚑 **Ambulance Driver** | Receive dispatch orders, update location & status |
| 🏥 **Hospital Staff** | Update bed availability, receive incoming patient alerts |
| 🔧 **Admin** | Full access, manage users, export analytics, manage fleet |

---

## 🗄️ Database Schema Summary

| Table | Description |
|-------|-------------|
| `users` | All system users (citizens, dispatchers, drivers, hospital staff) |
| `hospitals` | Hospital profiles, locations, bed availability |
| `ambulances` | Fleet with GPS, status, driver assignment |
| `emergencies` | Emergency cases — full lifecycle tracking |
| `dispatch_log` | Audit trail for all dispatch actions |
| `notifications` | System notifications (in-app, SMS, email) |
| `response_time_records` | Analytics: response time per emergency |
| `hotspot_zones` | Calculated high-risk geographic zones |

---

## 🚀 Deployment

### Frontend → Vercel
```bash
# Install Vercel CLI
npm i -g vercel

# Deploy (from project root)
vercel --prod
```

Add `vercel.json`:
```json
{
  "version": 2,
  "builds": [{ "src": "server.js", "use": "@vercel/node" }],
  "routes": [{ "src": "/(.*)", "dest": "/server.js" }]
}
```

### Backend → Node.js Server or Railway
```bash
# Using Railway
railway init
railway up
```

### GitHub
```bash
git init
git add .
git commit -m "Initial commit: URGENCE237 v1.0"
git remote add origin https://github.com/your-team/urgence237.git
git push -u origin main
```

---

## 📅 Implementation Plan (10 Weeks)

| Week | Milestone |
|------|-----------|
| **1–2** | User registration, login (citizens, dispatchers, drivers, hospitals) |
| **3** | Emergency request module + GPS location capture |
| **4** | Ambulance dispatch system + hospital coordination |
| **5** | GPS tracking + real-time notifications |
| **6** | Analytics dashboard — response times, emergency trends |
| **7** | Data science — hotspot prediction, severity-based prioritization |
| **8** | Security, role-based access, input validation |
| **9** | Deploy frontend on Vercel, backend on Node.js cloud |
| **10** | Testing, bug fixing, final documentation + presentation |

---

## 🇨🇲 Cameroonian Impact

- ⚡ **Reduces response times** — Smart dispatch cuts critical response to <10 minutes
- 🏥 **Hospital readiness** — Hospitals receive patient alerts before ambulance arrives
- 📊 **Data-driven governance** — Authorities identify accident hotspots for urban planning
- 🛡️ **Citizen trust** — Transparent, accountable emergency services
- 🤖 **AI-powered** — Predicts peak periods, optimizes ambulance pre-positioning

---

## 📞 Emergency Contacts (Cameroon)

| Service | Number |
|---------|--------|
| 🚨 Police | 117 |
| 🚒 Fire Brigade | 118 |
| 🚑 SAMU (Ambulance) | 119 |
| ☎️ General Emergency | 112 |

---

*Built with ❤️ for Cameroon · URGENCE237 v1.0*
