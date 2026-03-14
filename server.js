const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ===== IN-MEMORY DATABASE (replace with MySQL in production) =====
let db = {
  users: [
    { id: 1, name: 'Hatho Armand Nicaise', email: 'hatho@urgence237.cm', role: 'dispatcher', phone: '+237 677 000 001', password: 'hashed_pass' },
    { id: 2, name: 'Kamdem Djoko Arthur', email: 'kamdem@urgence237.cm', role: 'hospital', phone: '+237 677 000 002', password: 'hashed_pass' },
    { id: 3, name: 'Citizen Demo', email: 'citizen@demo.cm', role: 'citizen', phone: '+237 699 000 003', password: 'demo1234' },
  ],
  ambulances: [
    { id: 'AMB-01', driver: 'Driver Essomba', lat: 3.8480, lng: 11.5021, status: 'available', hospital: 'CHU Yaoundé' },
    { id: 'AMB-02', driver: 'Driver Mfou', lat: 3.8720, lng: 11.5340, status: 'available', hospital: 'Hôpital Général' },
    { id: 'AMB-03', driver: 'Driver Njomo', lat: 3.8550, lng: 11.4890, status: 'dispatched', hospital: 'Hôpital Central' },
    { id: 'AMB-04', driver: 'Driver Ateba', lat: 3.8410, lng: 11.5150, status: 'dispatched', hospital: 'CHU Yaoundé' },
    { id: 'AMB-05', driver: 'Driver Mbarga', lat: 3.8650, lng: 11.5210, status: 'available', hospital: 'Clinique La Croisade' },
  ],
  hospitals: [
    { id: 1, name: 'CHU Yaoundé', lat: 3.8680, lng: 11.5080, beds_total: 40, beds_available: 12, er_status: 'open' },
    { id: 2, name: 'Hôpital Central', lat: 3.8620, lng: 11.5170, beds_total: 30, beds_available: 3, er_status: 'busy' },
    { id: 3, name: 'Clinique La Croisade', lat: 3.8590, lng: 11.4950, beds_total: 15, beds_available: 8, er_status: 'open' },
    { id: 4, name: 'Hôpital Général', lat: 3.8730, lng: 11.5290, beds_total: 50, beds_available: 20, er_status: 'open' },
    { id: 5, name: 'Polyclinique Bastos', lat: 3.8760, lng: 11.4920, beds_total: 10, beds_available: 1, er_status: 'full' },
  ],
  emergencies: [
    { id: 'EM-001', type: 'Road Accident', location: 'Mvan Junction', lat: 3.8450, lng: 11.5040, severity: 'critical', reporter_name: 'Witness', reporter_phone: '+237 699 000 010', description: '3 injured, vehicle overturned', victims: 3, assigned_ambulance: 'AMB-04', assigned_hospital: 'CHU Yaoundé', status: 'dispatched', reported_at: new Date(Date.now() - 30 * 60000).toISOString(), resolved_at: null },
    { id: 'EM-002', type: 'Cardiac Arrest', location: 'Biyem-Assi', lat: 3.8380, lng: 11.4980, severity: 'critical', reporter_name: 'Family Member', reporter_phone: '+237 699 000 011', description: 'Male 58y, unconscious', victims: 1, assigned_ambulance: 'AMB-11', assigned_hospital: 'Hôpital Central', status: 'dispatched', reported_at: new Date(Date.now() - 20 * 60000).toISOString(), resolved_at: null },
    { id: 'EM-003', type: 'Breathing Difficulty', location: 'Essos District', lat: 3.8700, lng: 11.5200, severity: 'medium', reporter_name: 'Caller', reporter_phone: '+237 699 000 012', description: 'Female 34y, asthma attack', victims: 1, assigned_ambulance: null, assigned_hospital: null, status: 'pending', reported_at: new Date(Date.now() - 10 * 60000).toISOString(), resolved_at: null },
  ],
  notifications: [],
};

let emergencyCounter = 4;

// ===== AUTH ROUTES =====

// POST /api/auth/register
app.post('/api/auth/register', (req, res) => {
  const { name, email, phone, password, role, district } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Name, email, and password are required' });
  }
  if (db.users.find(u => u.email === email)) {
    return res.status(400).json({ error: 'Email already registered' });
  }
  const newUser = {
    id: db.users.length + 1,
    name, email, phone, role: role || 'citizen',
    district, password, // In production: bcrypt.hash(password, 10)
    created_at: new Date().toISOString()
  };
  db.users.push(newUser);
  const { password: _, ...userWithoutPass } = newUser;
  res.status(201).json({ message: 'Registration successful', user: userWithoutPass, token: `token_${newUser.id}_${Date.now()}` });
});

// POST /api/auth/login
app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  const user = db.users.find(u => u.email === email);
  if (!user || user.password !== password) { // In production: bcrypt.compare
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  const { password: _, ...userWithoutPass } = user;
  res.json({ message: 'Login successful', user: userWithoutPass, token: `token_${user.id}_${Date.now()}` });
});

// ===== EMERGENCY ROUTES =====

// GET /api/emergencies - Get all emergencies with optional filters
app.get('/api/emergencies', (req, res) => {
  const { status, severity, limit = 50, offset = 0 } = req.query;
  let result = [...db.emergencies];
  if (status) result = result.filter(e => e.status === status);
  if (severity) result = result.filter(e => e.severity === severity);
  result.sort((a, b) => new Date(b.reported_at) - new Date(a.reported_at));
  res.json({
    total: result.length,
    data: result.slice(Number(offset), Number(offset) + Number(limit))
  });
});

// GET /api/emergencies/:id
app.get('/api/emergencies/:id', (req, res) => {
  const em = db.emergencies.find(e => e.id === req.params.id);
  if (!em) return res.status(404).json({ error: 'Emergency not found' });
  res.json(em);
});

// POST /api/emergencies - Create new emergency
app.post('/api/emergencies', (req, res) => {
  const { type, location, lat, lng, severity, reporter_name, reporter_phone, description, victims } = req.body;
  if (!type || !location || !severity || !reporter_name || !reporter_phone) {
    return res.status(400).json({ error: 'Missing required fields' });
  }
  const id = `EM-${String(emergencyCounter++).padStart(3, '0')}`;
  const newEmergency = {
    id, type, location,
    lat: lat || 3.8480, lng: lng || 11.5021,
    severity, reporter_name, reporter_phone,
    description: description || '',
    victims: victims || 1,
    assigned_ambulance: null,
    assigned_hospital: null,
    status: 'pending',
    reported_at: new Date().toISOString(),
    resolved_at: null
  };

  // Auto-suggest nearest available ambulance
  const nearestAmb = db.ambulances.find(a => a.status === 'available');
  if (nearestAmb && severity === 'critical') {
    newEmergency.assigned_ambulance = nearestAmb.id;
    newEmergency.status = 'dispatched';
    nearestAmb.status = 'dispatched';
  }

  db.emergencies.push(newEmergency);

  // Notify dispatchers (in production: send SMS/email)
  db.notifications.push({
    type: 'new_emergency',
    message: `New ${severity} emergency: ${type} at ${location}`,
    emergency_id: id,
    created_at: new Date().toISOString()
  });

  res.status(201).json({ message: 'Emergency reported successfully', emergency: newEmergency });
});

// PATCH /api/emergencies/:id/dispatch - Assign ambulance
app.patch('/api/emergencies/:id/dispatch', (req, res) => {
  const { ambulance_id, hospital_id } = req.body;
  const em = db.emergencies.find(e => e.id === req.params.id);
  if (!em) return res.status(404).json({ error: 'Emergency not found' });

  const amb = db.ambulances.find(a => a.id === ambulance_id);
  if (!amb) return res.status(404).json({ error: 'Ambulance not found' });
  if (amb.status !== 'available') return res.status(400).json({ error: 'Ambulance not available' });

  amb.status = 'dispatched';
  em.assigned_ambulance = ambulance_id;
  em.status = 'dispatched';

  if (hospital_id) {
    const hosp = db.hospitals.find(h => h.id === hospital_id);
    if (hosp) em.assigned_hospital = hosp.name;
  }

  res.json({ message: 'Ambulance dispatched', emergency: em, ambulance: amb });
});

// PATCH /api/emergencies/:id/resolve
app.patch('/api/emergencies/:id/resolve', (req, res) => {
  const em = db.emergencies.find(e => e.id === req.params.id);
  if (!em) return res.status(404).json({ error: 'Emergency not found' });

  em.status = 'resolved';
  em.resolved_at = new Date().toISOString();

  // Free up ambulance
  if (em.assigned_ambulance) {
    const amb = db.ambulances.find(a => a.id === em.assigned_ambulance);
    if (amb) amb.status = 'available';
  }

  res.json({ message: 'Emergency resolved', emergency: em });
});

// ===== AMBULANCE ROUTES =====

// GET /api/ambulances
app.get('/api/ambulances', (req, res) => {
  const { status } = req.query;
  let result = [...db.ambulances];
  if (status) result = result.filter(a => a.status === status);
  res.json({ total: result.length, data: result });
});

// PATCH /api/ambulances/:id/location - Update GPS
app.patch('/api/ambulances/:id/location', (req, res) => {
  const { lat, lng } = req.body;
  const amb = db.ambulances.find(a => a.id === req.params.id);
  if (!amb) return res.status(404).json({ error: 'Ambulance not found' });
  amb.lat = lat;
  amb.lng = lng;
  amb.last_updated = new Date().toISOString();
  res.json({ message: 'Location updated', ambulance: amb });
});

// ===== HOSPITAL ROUTES =====

// GET /api/hospitals
app.get('/api/hospitals', (req, res) => {
  const { status } = req.query;
  let result = [...db.hospitals];
  if (status) result = result.filter(h => h.er_status === status);
  res.json({ total: result.length, data: result });
});

// PATCH /api/hospitals/:id/beds - Update bed availability
app.patch('/api/hospitals/:id/beds', (req, res) => {
  const { beds_available, er_status } = req.body;
  const hosp = db.hospitals.find(h => h.id === Number(req.params.id));
  if (!hosp) return res.status(404).json({ error: 'Hospital not found' });
  if (beds_available !== undefined) hosp.beds_available = beds_available;
  if (er_status) hosp.er_status = er_status;
  res.json({ message: 'Hospital updated', hospital: hosp });
});

// ===== ANALYTICS ROUTES =====

// GET /api/analytics/dashboard
app.get('/api/analytics/dashboard', (req, res) => {
  const emergencies = db.emergencies;
  const total = emergencies.length;
  const active = emergencies.filter(e => e.status !== 'resolved').length;
  const resolved = emergencies.filter(e => e.status === 'resolved').length;
  const critical = emergencies.filter(e => e.severity === 'critical').length;
  const availableAmbs = db.ambulances.filter(a => a.status === 'available').length;

  // Emergency types breakdown
  const typeBreakdown = {};
  emergencies.forEach(e => {
    typeBreakdown[e.type] = (typeBreakdown[e.type] || 0) + 1;
  });

  // Severity breakdown
  const severityBreakdown = {
    critical: emergencies.filter(e => e.severity === 'critical').length,
    high: emergencies.filter(e => e.severity === 'high').length,
    medium: emergencies.filter(e => e.severity === 'medium').length,
    low: emergencies.filter(e => e.severity === 'low').length,
  };

  // Calculate resolution rate
  const resolutionRate = total > 0 ? Math.round((resolved / total) * 100) : 0;

  res.json({
    summary: {
      total_emergencies: total,
      active_emergencies: active,
      resolved_emergencies: resolved,
      critical_count: critical,
      available_ambulances: availableAmbs,
      total_ambulances: db.ambulances.length,
      total_hospitals: db.hospitals.length,
      avg_response_time_minutes: 8.4, // Would calc from real timestamps
      resolution_rate: resolutionRate,
    },
    type_breakdown: typeBreakdown,
    severity_breakdown: severityBreakdown,
    hospitals_status: db.hospitals.map(h => ({
      name: h.name,
      beds_available: h.beds_available,
      beds_total: h.beds_total,
      er_status: h.er_status
    })),
    recent_emergencies: emergencies.slice(-5).reverse()
  });
});

// GET /api/analytics/hotspots - High-risk zones
app.get('/api/analytics/hotspots', (req, res) => {
  // In production: use ML model on historical data
  const hotspots = [
    { zone: 'Mvan', lat: 3.8450, lng: 11.5040, incidents: 198, risk_level: 'critical', primary_type: 'Road Accident' },
    { zone: 'Biyem-Assi', lat: 3.8380, lng: 11.4980, incidents: 162, risk_level: 'high', primary_type: 'Road Accident' },
    { zone: 'Mvog-Ada', lat: 3.8560, lng: 11.5100, incidents: 130, risk_level: 'high', primary_type: 'Assault/Violence' },
    { zone: 'Essos', lat: 3.8700, lng: 11.5200, incidents: 109, risk_level: 'medium', primary_type: 'Medical' },
    { zone: 'Ngousso', lat: 3.8820, lng: 11.5310, incidents: 89, risk_level: 'medium', primary_type: 'Road Accident' },
  ];
  res.json({ hotspots, generated_at: new Date().toISOString(), model: 'historical_frequency_v1' });
});

// GET /api/analytics/predictions - AI predictions
app.get('/api/analytics/predictions', (req, res) => {
  // Simulated ML predictions
  const predictions = [
    {
      type: 'peak_demand',
      prediction: 'High emergency volume expected 17:00-20:00',
      confidence: 0.92,
      recommended_action: 'Pre-position AMB-02, AMB-15 near Mvan and Biyem-Assi',
      time_window: '17:00-20:00'
    },
    {
      type: 'hospital_capacity',
      prediction: 'CHU Yaoundé may reach 90% ER capacity by 21:00',
      confidence: 0.78,
      recommended_action: 'Divert non-critical cases to Hôpital Général',
      affected_facility: 'CHU Yaoundé'
    },
    {
      type: 'maintenance_window',
      prediction: 'Low demand expected Saturday 06:00-09:00',
      confidence: 0.85,
      recommended_action: 'Schedule AMB-09 maintenance in this window',
      time_window: 'Saturday 06:00-09:00'
    }
  ];
  res.json({ predictions, model_version: 'urgence237_ml_v1.2', generated_at: new Date().toISOString() });
});

// GET /api/analytics/response-times
app.get('/api/analytics/response-times', (req, res) => {
  res.json({
    overall_avg_minutes: 8.4,
    by_severity: {
      critical: { avg: 7.2, target: 10, meets_target: true },
      high: { avg: 9.8, target: 15, meets_target: true },
      medium: { avg: 18.4, target: 20, meets_target: true },
      low: { avg: 25.1, target: 30, meets_target: true }
    },
    by_zone: [
      { zone: 'Centre-ville', avg_minutes: 6.2 },
      { zone: 'Biyem-Assi', avg_minutes: 8.1 },
      { zone: 'Mvan', avg_minutes: 7.5 },
      { zone: 'Essos', avg_minutes: 11.3 },
      { zone: 'Odza', avg_minutes: 14.7 }
    ],
    trend: 'improving',
    improvement_vs_last_month: -1.2
  });
});

// ===== USERS ROUTES =====

// GET /api/users/:id
app.get('/api/users/:id', (req, res) => {
  const user = db.users.find(u => u.id === Number(req.params.id));
  if (!user) return res.status(404).json({ error: 'User not found' });
  const { password: _, ...safe } = user;
  res.json(safe);
});

// PATCH /api/users/:id
app.patch('/api/users/:id', (req, res) => {
  const user = db.users.find(u => u.id === Number(req.params.id));
  if (!user) return res.status(404).json({ error: 'User not found' });
  const { name, phone, district } = req.body;
  if (name) user.name = name;
  if (phone) user.phone = phone;
  if (district) user.district = district;
  const { password: _, ...safe } = user;
  res.json({ message: 'Profile updated', user: safe });
});

// ===== NOTIFICATIONS =====

// GET /api/notifications
app.get('/api/notifications', (req, res) => {
  res.json({ data: db.notifications.slice(-20).reverse() });
});

// ===== HEALTH CHECK =====
app.get('/api/health', (req, res) => {
  res.json({
    status: 'operational',
    service: 'URGENCE237 Emergency Response API',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    stats: {
      total_emergencies: db.emergencies.length,
      active_emergencies: db.emergencies.filter(e => e.status !== 'resolved').length,
      total_ambulances: db.ambulances.length,
      total_hospitals: db.hospitals.length,
      total_users: db.users.length
    }
  });
});

// SERVE FRONTEND
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`\n🚨 URGENCE237 Emergency Response System`);
  console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
  console.log(`🌐 Frontend:  http://localhost:${PORT}`);
  console.log(`📡 API:       http://localhost:${PORT}/api`);
  console.log(`❤️  Health:    http://localhost:${PORT}/api/health`);
  console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`);
});

module.exports = app;
