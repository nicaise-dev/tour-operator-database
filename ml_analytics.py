"""
URGENCE237 — Data Science & ML Module
======================================
Emergency hotspot prediction, response time analysis, demand forecasting.

Install: pip install pandas scikit-learn matplotlib numpy flask requests
Run:     python ml_analytics.py
"""

import json
import datetime
import random
import math
from collections import defaultdict

# ============================================================
# SAMPLE DATA GENERATOR (simulates historical emergency data)
# ============================================================

def generate_sample_data(n=500):
    """Generate synthetic emergency data for Yaoundé"""
    types = ['Road Accident', 'Cardiac Arrest', 'Breathing Difficulty',
             'Fire Burns', 'Fall Injury', 'Difficult Labor', 'Stroke',
             'Poisoning', 'Seizure', 'Violence/Assault']
    
    severities = ['critical', 'high', 'medium', 'low']
    severity_weights = [0.20, 0.30, 0.35, 0.15]
    
    districts = [
        ('Mvan', 3.845, 11.504),
        ('Biyem-Assi', 3.838, 11.498),
        ('Mvog-Ada', 3.856, 11.510),
        ('Essos', 3.870, 11.520),
        ('Ngousso', 3.882, 11.531),
        ('Nlongkak', 3.862, 11.516),
        ('Bastos', 3.876, 11.492),
        ('Etoudi', 3.889, 11.508),
        ('Odza', 3.841, 11.543),
        ('Mendong', 3.832, 11.477),
    ]
    # Mvan and Biyem-Assi have higher incident rates
    district_weights = [0.18, 0.15, 0.12, 0.10, 0.09, 0.09, 0.08, 0.07, 0.07, 0.05]
    
    records = []
    now = datetime.datetime.now()
    
    for i in range(n):
        # Random date in last 6 months
        days_ago = random.randint(0, 180)
        # Peak hours: 7-9am and 5-8pm
        if random.random() < 0.45:
            hour = random.choice([7, 8, 17, 18, 19, 20])
        else:
            hour = random.randint(0, 23)
        
        minute = random.randint(0, 59)
        reported_at = now - datetime.timedelta(days=days_ago, hours=(now.hour - hour), minutes=(now.minute - minute))
        
        # Weighted district selection
        dist_idx = random.choices(range(len(districts)), weights=district_weights)[0]
        district_name, base_lat, base_lng = districts[dist_idx]
        
        # Add small GPS jitter
        lat = base_lat + random.uniform(-0.01, 0.01)
        lng = base_lng + random.uniform(-0.01, 0.01)
        
        # Weighted severity
        severity = random.choices(severities, weights=severity_weights)[0]
        
        # Response time depends on severity and time of day
        base_response = {'critical': 7.5, 'high': 10.0, 'medium': 15.0, 'low': 22.0}[severity]
        if hour in [17, 18, 19, 20]:  # Peak hours: slower
            response_time = base_response * random.uniform(1.1, 1.5)
        else:
            response_time = base_response * random.uniform(0.8, 1.2)
        
        records.append({
            'id': f'EM-{i+1:04d}',
            'type': random.choice(types),
            'district': district_name,
            'latitude': round(lat, 6),
            'longitude': round(lng, 6),
            'severity': severity,
            'hour': hour,
            'day_of_week': reported_at.weekday(),
            'month': reported_at.month,
            'victims': random.choices([1, 2, 3, 4, 5], weights=[0.55, 0.25, 0.12, 0.05, 0.03])[0],
            'response_time_minutes': round(response_time, 1),
            'resolved': random.random() > 0.05,
            'reported_at': reported_at.isoformat(),
        })
    
    return records


# ============================================================
# ANALYSIS FUNCTIONS
# ============================================================

def analyze_emergency_distribution(records):
    """Analyze distribution of emergencies by type, severity, district"""
    
    type_counts = defaultdict(int)
    severity_counts = defaultdict(int)
    district_counts = defaultdict(int)
    hour_counts = defaultdict(int)
    
    for r in records:
        type_counts[r['type']] += 1
        severity_counts[r['severity']] += 1
        district_counts[r['district']] += 1
        hour_counts[r['hour']] += 1
    
    print("\n=== EMERGENCY DISTRIBUTION ANALYSIS ===")
    print(f"\nTotal emergencies analyzed: {len(records)}")
    
    print("\n--- By Type ---")
    for t, c in sorted(type_counts.items(), key=lambda x: -x[1]):
        bar = '█' * (c // 5)
        print(f"  {t:<25} {c:>4}  {bar}")
    
    print("\n--- By Severity ---")
    for s in ['critical', 'high', 'medium', 'low']:
        c = severity_counts[s]
        pct = c / len(records) * 100
        bar = '█' * int(pct / 2)
        print(f"  {s:<10} {c:>4} ({pct:4.1f}%)  {bar}")
    
    print("\n--- By District (Top 5 Hotspots) ---")
    for d, c in sorted(district_counts.items(), key=lambda x: -x[1])[:5]:
        bar = '█' * (c // 5)
        print(f"  {d:<15} {c:>4}  {bar}")
    
    print("\n--- Peak Hours ---")
    for h in range(24):
        c = hour_counts.get(h, 0)
        marker = '◀ PEAK' if c == max(hour_counts.values()) else ''
        if c > 10:
            bar = '█' * (c // 3)
            print(f"  {h:02d}:00  {bar} ({c}) {marker}")
    
    return {
        'by_type': dict(type_counts),
        'by_severity': dict(severity_counts),
        'by_district': dict(district_counts),
        'by_hour': dict(hour_counts)
    }


def analyze_response_times(records):
    """Calculate response time statistics"""
    
    by_severity = defaultdict(list)
    by_district = defaultdict(list)
    by_hour = defaultdict(list)
    
    for r in records:
        rt = r['response_time_minutes']
        by_severity[r['severity']].append(rt)
        by_district[r['district']].append(rt)
        by_hour[r['hour']].append(rt)
    
    def stats(times):
        if not times: return {}
        return {
            'avg': round(sum(times) / len(times), 2),
            'min': round(min(times), 2),
            'max': round(max(times), 2),
            'count': len(times)
        }
    
    print("\n=== RESPONSE TIME ANALYSIS ===")
    targets = {'critical': 10, 'high': 15, 'medium': 20, 'low': 30}
    
    print("\n--- By Severity (Target vs Actual) ---")
    for s in ['critical', 'high', 'medium', 'low']:
        times = by_severity[s]
        if times:
            avg = sum(times) / len(times)
            target = targets[s]
            meets = '✅' if avg <= target else '❌'
            print(f"  {s:<10} Avg: {avg:5.1f}m  Target: {target}m  {meets}")
    
    print("\n--- Slowest Districts ---")
    for d, times in sorted(by_district.items(), key=lambda x: -sum(x[1])/len(x[1]))[:5]:
        avg = sum(times) / len(times)
        print(f"  {d:<15} Avg: {avg:5.1f} min")
    
    return {
        'by_severity': {k: stats(v) for k, v in by_severity.items()},
        'by_district': {k: stats(v) for k, v in by_district.items()},
    }


def identify_hotspots(records, grid_size=0.008):
    """Identify geographic hotspots using grid-based density analysis"""
    
    grid = defaultdict(list)
    
    for r in records:
        # Snap to grid
        grid_lat = round(r['latitude'] / grid_size) * grid_size
        grid_lng = round(r['longitude'] / grid_size) * grid_size
        grid[(grid_lat, grid_lng)].append(r)
    
    hotspots = []
    for (lat, lng), incidents in grid.items():
        count = len(incidents)
        if count >= 5:
            severity_scores = {'critical': 4, 'high': 3, 'medium': 2, 'low': 1}
            risk_score = sum(severity_scores.get(i['severity'], 1) for i in incidents)
            types = defaultdict(int)
            for i in incidents: types[i['type']] += 1
            primary_type = max(types, key=types.get)
            
            if count >= 20: risk_level = 'critical'
            elif count >= 12: risk_level = 'high'
            elif count >= 7: risk_level = 'medium'
            else: risk_level = 'low'
            
            hotspots.append({
                'latitude': round(lat, 6),
                'longitude': round(lng, 6),
                'incident_count': count,
                'risk_score': risk_score,
                'risk_level': risk_level,
                'primary_type': primary_type,
                'district': incidents[0]['district']
            })
    
    hotspots.sort(key=lambda x: -x['incident_count'])
    
    print("\n=== HOTSPOT ANALYSIS (Top 8 Zones) ===")
    for i, h in enumerate(hotspots[:8], 1):
        risk_emoji = {'critical': '🔴', 'high': '🟠', 'medium': '🟡', 'low': '🟢'}.get(h['risk_level'], '⚪')
        print(f"  {i}. {risk_emoji} {h['district']} — {h['incident_count']} incidents — {h['primary_type']}")
        print(f"     📍 {h['latitude']}, {h['longitude']}")
    
    return hotspots


def predict_peak_demand(records):
    """Simple rule-based peak demand prediction (production: use RandomForest)"""
    
    hour_counts = defaultdict(int)
    for r in records:
        hour_counts[r['hour']] += 1
    
    total = len(records)
    hourly_rate = {h: count / (total / 24) for h, count in hour_counts.items()}
    
    now = datetime.datetime.now()
    predictions = []
    
    for offset in range(1, 13):  # Next 12 hours
        future_hour = (now.hour + offset) % 24
        rate = hourly_rate.get(future_hour, 1.0)
        
        if rate > 1.5:
            level = 'HIGH'
            emoji = '🔴'
        elif rate > 1.2:
            level = 'ELEVATED'
            emoji = '🟠'
        elif rate > 0.8:
            level = 'NORMAL'
            emoji = '🟢'
        else:
            level = 'LOW'
            emoji = '🔵'
        
        predictions.append({
            'hour': future_hour,
            'demand_level': level,
            'relative_rate': round(rate, 2),
            'estimated_incidents': round(total / 24 * rate * 0.1, 1)  # 10% of daily
        })
    
    print("\n=== DEMAND FORECAST (Next 12 Hours) ===")
    for p in predictions:
        emoji_map = {'HIGH': '🔴', 'ELEVATED': '🟠', 'NORMAL': '🟢', 'LOW': '🔵'}
        e = emoji_map.get(p['demand_level'], '⚪')
        print(f"  {p['hour']:02d}:00  {e} {p['demand_level']:<10} (rate: {p['relative_rate']:.2f}x)")
    
    return predictions


def generate_ml_report(records):
    """Generate complete ML analytics report"""
    
    print("\n" + "="*60)
    print("  URGENCE237 — ML ANALYTICS REPORT")
    print(f"  Generated: {datetime.datetime.now().strftime('%Y-%m-%d %H:%M')}")
    print("="*60)
    
    distribution = analyze_emergency_distribution(records)
    response_stats = analyze_response_times(records)
    hotspots = identify_hotspots(records)
    predictions = predict_peak_demand(records)
    
    # Summary recommendations
    print("\n=== AI RECOMMENDATIONS ===")
    
    # Find peak hour
    peak_hour = max(distribution['by_hour'], key=distribution['by_hour'].get)
    print(f"\n  1. 🕐 Deploy extra ambulances at {peak_hour:02d}:00 (peak hour)")
    
    # Find worst hotspot
    if hotspots:
        worst = hotspots[0]
        print(f"  2. 🗺️  Pre-position AMB unit near {worst['district']} ({worst['incident_count']} incidents)")
    
    # Response time warning
    critical_times = response_stats['by_severity'].get('critical', {})
    if critical_times.get('avg', 0) > 10:
        print(f"  3. ⚠️  Critical response time ({critical_times['avg']}m) exceeds 10m target — add AMB units")
    else:
        print(f"  3. ✅ Critical response time ({critical_times.get('avg', 'N/A')}m) meets 10m target")
    
    # High demand prediction
    high_demand_hours = [p for p in predictions if p['demand_level'] in ['HIGH', 'ELEVATED']]
    if high_demand_hours:
        hours_str = ', '.join(f"{p['hour']:02d}:00" for p in high_demand_hours[:3])
        print(f"  4. 📈 High demand predicted at: {hours_str}")
    
    report = {
        'generated_at': datetime.datetime.now().isoformat(),
        'total_records_analyzed': len(records),
        'distribution': distribution,
        'response_statistics': response_stats,
        'hotspots': hotspots[:10],
        'demand_forecast': predictions,
    }
    
    # Save report
    with open('ml_report.json', 'w') as f:
        json.dump(report, f, indent=2, default=str)
    
    print(f"\n  📄 Full report saved to: ml_report.json")
    print("="*60)
    
    return report


# ============================================================
# MAIN — Run analysis
# ============================================================

if __name__ == '__main__':
    print("🚨 URGENCE237 Data Science Module")
    print("Generating synthetic emergency data...")
    
    records = generate_sample_data(500)
    print(f"✅ Generated {len(records)} historical emergency records")
    
    report = generate_ml_report(records)
    
    print("\n✅ Analysis complete!")
    print("📊 To integrate with Node.js backend:")
    print("   1. Install Flask: pip install flask")
    print("   2. Start ML server: python ml_analytics.py --server")
    print("   3. Backend calls: POST http://localhost:5001/ml/predict")
