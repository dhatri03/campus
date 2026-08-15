// server.js - Backend for CampusCare Health Portal
const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');
const db = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Serve static frontend files
app.use(express.static(path.join(__dirname)));

// Initialize Database
db.init();

// ============================================================================
// 1. AUTHENTICATION (Unified for both Students & Faculty)
// Only 2 Fields: Registration Number & Password
// ============================================================================

app.post(['/api/auth/register', '/api/student/register', '/api/faculty/register'], (req, res) => {
  const { reg_num, password } = req.body;

  if (!reg_num || !password) {
    return res.status(400).json({ error: 'Registration number and password are required.' });
  }

  // Validate numeric input
  if (!/^[0-9]+$/.test(String(reg_num).trim()) || !/^[0-9]+$/.test(String(password).trim())) {
    return res.status(400).json({ error: 'Registration number and password must contain numbers only.' });
  }

  const cleanReg = String(reg_num).trim();
  const cleanPass = String(password).trim();

  const stmt = db.prepare('INSERT INTO users (reg_num, password) VALUES (?, ?)');
  stmt.run(cleanReg, cleanPass, function (err) {
    if (err) {
      if (err.message.includes('UNIQUE')) {
        return res.status(400).json({ error: 'This Registration Number is already registered. Please login.' });
      }
      return res.status(500).json({ error: err.message });
    }
    res.json({ success: true, userId: this.lastID, message: 'Account registered successfully!' });
  });
});

app.post(['/api/auth/login', '/api/student/login', '/api/faculty/login'], (req, res) => {
  const { reg_num, password } = req.body;

  if (!reg_num || !password) {
    return res.status(400).json({ error: 'Please enter both Registration Number and Password.' });
  }

  const cleanReg = String(reg_num).trim();
  const cleanPass = String(password).trim();

  const stmt = db.prepare('SELECT id, reg_num, created_at FROM users WHERE reg_num = ? AND password = ?');
  stmt.get(cleanReg, cleanPass, (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!row) {
      return res.status(401).json({ error: 'Invalid Registration Number or Password. Please check and try again.' });
    }
    res.json({ success: true, user: row });
  });
});

// ============================================================================
// 2. COMPLAINT & GRIEVANCE SYSTEM (Visible for 24 Hours Only)
// ============================================================================

// Submit Authenticated Complaint
app.post('/api/complaints/submit', (req, res) => {
  const { user_id, reg_num, category, priority, location, gps_coords, maps_link, description } = req.body;

  if (!description || !description.trim()) {
    return res.status(400).json({ error: 'Please describe the health complaint or symptoms.' });
  }

  const validPriority = ['Critical', 'Urgent', 'Normal'].includes(priority) ? priority : 'Normal';
  const isEmergency = validPriority === 'Critical' ? 1 : 0;

  const stmt = db.prepare(`
    INSERT INTO complaints (user_type, user_id, reg_num, category, priority, location, gps_coords, maps_link, description, emergency, status, timestamp)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
  `);

  stmt.run(
    'Campus Member',
    user_id || null,
    reg_num || 'Anonymous',
    category || 'General Health Issue',
    validPriority,
    location || 'Campus Premises',
    gps_coords || null,
    maps_link || null,
    description.trim(),
    isEmergency,
    validPriority === 'Critical' ? 'Urgent Triage' : 'Under Review',
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({
        success: true,
        complaintId: this.lastID,
        message: 'Complaint submitted successfully! It will remain active for 24 hours.'
      });
    }
  );
});

// Emergency 108 Red-Light Instant SOS (No registration needed)
app.post('/api/emergency/complaint', (req, res) => {
  const { description, location, gps_coords, maps_link, contact } = req.body;

  if (!description || !description.trim()) {
    return res.status(400).json({ error: 'Emergency medical details are required.' });
  }

  const detailedDesc = `[108 AMBULANCE SOS] ${description.trim()}${contact ? ` | Caller Contact: ${contact}` : ''}`;

  const stmt = db.prepare(`
    INSERT INTO complaints (user_type, reg_num, category, priority, location, gps_coords, maps_link, description, emergency, status, timestamp)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
  `);

  stmt.run(
    'Emergency 108 SOS',
    'EMERGENCY-CALLER',
    'Critical 108 Emergency',
    'Critical',
    location || 'Live GPS Location Shared',
    gps_coords || null,
    maps_link || null,
    detailedDesc,
    1,
    'Critical Alert Dispatched',
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({
        success: true,
        complaintId: this.lastID,
        message: '🚨 108 EMERGENCY ALERT DISPATCHED! Campus medical team has been alerted.'
      });
    }
  );
});

// Get User's Complaints (FILTERED TO LAST 24 HOURS ONLY)
app.get('/api/complaints/my/:reg_num', (req, res) => {
  const { reg_num } = req.params;
  const sql = `
    SELECT * FROM complaints 
    WHERE reg_num = ? 
      AND timestamp >= datetime('now', '-24 hours')
    ORDER BY timestamp DESC
  `;
  db.all(sql, [reg_num], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ success: true, complaints: rows });
  });
});

// Get Live Emergency Requests (Last 24 hours live feed)
app.get('/api/emergency/live-requests', (req, res) => {
  const sql = `
    SELECT id, reg_num, location, category, priority, description, maps_link, timestamp, status 
    FROM complaints 
    WHERE (emergency = 1 OR priority = 'Critical' OR priority = 'Urgent')
      AND timestamp >= datetime('now', '-24 hours')
    ORDER BY emergency DESC, timestamp DESC
    LIMIT 6
  `;
  db.all(sql, [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ success: true, liveRequests: rows });
  });
});

// ============================================================================
// 3. AI HEALTH ADVISOR ("CampusCare AI Doc")
// Smart immediate first-aid & remedy guidance for common ailments
// ============================================================================

app.post('/api/ai/diagnose', (req, res) => {
  const { query } = req.body;
  if (!query || !query.trim()) {
    return res.status(400).json({ error: 'Please enter your symptom or health query.' });
  }

  const text = query.toLowerCase();
  let response = {
    title: 'AI Health Assessment',
    condition: 'General Health Observation',
    urgency: 'Normal (Mild)',
    color: '#10b981',
    firstAid: [],
    medications: [],
    warnings: [],
    disclaimer: 'This is an AI automated first-aid suggestion for mild conditions. If pain worsens or persists, visit the Campus Medical Room (Block B) immediately.'
  };

  if (text.includes('fever') || text.includes('temperature') || text.includes('pyrexia')) {
    response = {
      title: 'AI Advisory: Fever & Elevated Body Temperature',
      condition: 'Fever (Mild to Moderate)',
      urgency: 'Normal to Urgent',
      color: '#f59e0b',
      firstAid: [
        'Rest in a cool, well-ventilated room with light cotton clothing.',
        'Apply a clean, damp washcloth (normal temperature water) to forehead and neck.',
        'Drink plenty of fluids: Electrolyte water (ORS), coconut water, or warm soups to prevent dehydration.'
      ],
      medications: [
        'Paracetamol (500mg/650mg) after food if temperature exceeds 100°F (37.8°C).',
        'Avoid taking multiple combination cold/fever medicines simultaneously.'
      ],
      warnings: [
        '⚠️ If fever exceeds 102°F (38.9°C), persists for > 48 hours, or is accompanied by stiff neck or shivering, report to the Campus Dispensary immediately.'
      ]
    };
  } else if (text.includes('headache') || text.includes('migraine') || text.includes('head ache')) {
    response = {
      title: 'AI Advisory: Headache & Migraine Relief',
      condition: 'Tension Headache / Migraine Symptoms',
      urgency: 'Normal',
      color: '#10b981',
      firstAid: [
        'Rest in a dark, quiet room with minimal screen light.',
        'Stay hydrated: Drink 2 large glasses of water immediately.',
        'Gently massage neck, temples, and shoulders to release muscle tension.',
        'Apply a cold gel pack or warm compress to forehead or back of the neck.'
      ],
      medications: [
        'Mild analgesics: Paracetamol 500mg or Ibuprofen 400mg with water after light food.',
        'Limit caffeine and avoid loud noise.'
      ],
      warnings: [
        '⚠️ Seek immediate emergency aid if the headache is sudden, unusually severe ("thunderclap"), or accompanied by vision loss or confusion.'
      ]
    };
  } else if (text.includes('cold') || text.includes('cough') || text.includes('sore throat') || text.includes('flu') || text.includes('sneezing')) {
    response = {
      title: 'AI Advisory: Cold, Cough & Sore Throat Relief',
      condition: 'Upper Respiratory Infection / Seasonal Flu',
      urgency: 'Normal',
      color: '#10b981',
      firstAid: [
        'Warm salt water gargle (1/2 tsp salt in 1 cup warm water) 3-4 times a day.',
        'Steam inhalation with plain water or eucalyptus drops for 5-10 minutes.',
        'Drink warm honey-ginger tea or warm turmeric milk to soothe throat irritation.'
      ],
      medications: [
        'Antihistamines (e.g. Cetirizine 10mg) before sleep for runny nose and sneezing.',
        'Lozenges or cough syrup (Dextromethorphan or Ambroxol) as recommended.'
      ],
      warnings: [
        '⚠️ If experiencing shortness of breath, blood in sputum, or high fever with chest pain, visit the college clinic immediately.'
      ]
    };
  } else if (text.includes('stomach') || text.includes('vomit') || text.includes('acidity') || text.includes('diarrhea') || text.includes('nausea') || text.includes('food poison')) {
    response = {
      title: 'AI Advisory: Stomach Ache, Acidity & Digestion Care',
      condition: 'Gastrointestinal Upset / Acidity / Mild Gastroenteritis',
      urgency: 'Urgent',
      color: '#f59e0b',
      firstAid: [
        'Switch to a light BRAT diet: Bananas, Rice, Applesauce, Toast.',
        'Rehydrate continuously: Sip ORS (Oral Rehydration Salts) solution slowly.',
        'Avoid oily, spicy hostel foods, dairy, and caffeinated drinks.'
      ],
      medications: [
        'Antacids (e.g. Gelusil/Digene syrup) or Pantoprazole 40mg before breakfast for acidity.',
        'Probiotics or Dicyclomine for spasmodic stomach cramps.'
      ],
      warnings: [
        '⚠️ Consult campus doctor if unable to keep fluids down for > 12 hours, severe localized pain in lower right abdomen, or blood in stool.'
      ]
    };
  } else if (text.includes('cut') || text.includes('injury') || text.includes('wound') || text.includes('bleed') || text.includes('sprain') || text.includes('fracture') || text.includes('burn')) {
    response = {
      title: 'AI Advisory: First-Aid for Cuts, Burns & Sprains',
      condition: 'Minor Physical Trauma / Injury',
      urgency: 'Urgent',
      color: '#f59e0b',
      firstAid: [
        'For Cuts/Bleeding: Apply direct pressure with a clean sterile gauze for 5 minutes. Wash with clean water & apply Betadine/antiseptic.',
        'For Sprains (R.I.C.E): Rest, Ice pack (15 mins), Compression bandage, Elevation of the limb.',
        'For Minor Burns: Hold under cool running water for 10-15 minutes. Do NOT apply ice or toothpaste.'
      ],
      medications: [
        'Apply antibiotic ointment (e.g., Neosporin/Soframycin) and cover with a sterile bandage.',
        'Check Tetanus Toxoid (TT) vaccination status if the injury was caused by rusted metal or soil.'
      ],
      warnings: [
        '⚠️ If bleeding does not stop after 10 mins of continuous pressure, bone deformity is visible, or deep wound, trigger 108 Emergency SOS immediately.'
      ]
    };
  } else {
    response = {
      title: 'AI Health Assessment: Symptom Guidance',
      condition: `Symptom Analysis for: "${query}"`,
      urgency: 'Normal',
      color: '#00a8ff',
      firstAid: [
        'Rest comfortably and avoid strenuous physical activity.',
        'Keep well-hydrated with clean water and fresh fluids.',
        'Monitor symptoms closely over the next 2-4 hours.'
      ],
      medications: [
        'Consult the on-duty campus medical officer before taking unprescribed antibiotics or heavy analgesics.'
      ],
      warnings: [
        '⚠️ You can submit an official complaint below or use the 108 Emergency button if you require instant on-campus doctor assistance.'
      ]
    };
  }

  res.json({ success: true, diagnosis: response });
});

// ============================================================================
// 4. ADMIN & MEDICAL CONTROLS (Filtered to Last 24 Hours)
// ============================================================================

const ADMIN_KEY = 'adminsecret';

app.post('/api/admin/login', (req, res) => {
  const { key } = req.body;
  if (key === ADMIN_KEY) {
    res.json({ success: true, token: ADMIN_KEY });
  } else {
    res.status(401).json({ error: 'Invalid master developer/admin key.' });
  }
});

app.get('/api/admin/complaints', (req, res) => {
  const token = req.headers['authorization'];
  if (token !== `Bearer ${ADMIN_KEY}`) {
    return res.status(403).json({ error: 'Forbidden: Admin access only.' });
  }
  
  // Show complaints from the last 24 hours only
  const sql = `
    SELECT * FROM complaints 
    WHERE timestamp >= datetime('now', '-24 hours')
    ORDER BY emergency DESC, timestamp DESC
  `;
  db.all(sql, [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ complaints: rows });
  });
});

app.post('/api/admin/complaints/:id/status', (req, res) => {
  const token = req.headers['authorization'];
  if (token !== `Bearer ${ADMIN_KEY}`) {
    return res.status(403).json({ error: 'Forbidden' });
  }
  const { id } = req.params;
  const { status } = req.body;
  db.run('UPDATE complaints SET status = ? WHERE id = ?', [status, id], function (err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ success: true, message: 'Status updated successfully.' });
  });
});

// Public Stats (Active 24h Window)
app.get('/api/public/stats', (req, res) => {
  const sql = `
    SELECT 
      COUNT(*) AS totalComplaints,
      SUM(CASE WHEN emergency = 1 OR priority = 'Critical' THEN 1 ELSE 0 END) AS emergencies,
      SUM(CASE WHEN status = 'Resolved' THEN 1 ELSE 0 END) AS resolved
    FROM complaints
    WHERE timestamp >= datetime('now', '-24 hours')
  `;
  db.get(sql, [], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({
      totalComplaints: row.totalComplaints || 0,
      emergencies: row.emergencies || 0,
      resolved: row.resolved || 0,
      activeDoctors: 3,
      ambulanceStatus: 'Ready 24/7'
    });
  });
});

// Start Server
app.listen(PORT, () => {
  console.log(`====================================================`);
  console.log(`🏥 CampusCare Health Portal running on http://localhost:${PORT}`);
  console.log(`✨ Single Unified Portal + 24H Retention + 108 Emergency SOS`);
  console.log(`====================================================`);
});
