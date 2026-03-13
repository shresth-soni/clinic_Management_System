const express = require('express');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// =========================================
// IN-MEMORY DATA STORES
// =========================================

// Pre-seeded staff users (receptionist & doctor)
let users = [
  { id: 1, name: 'Pradumn Singh', email: 'pradumn@gmail.com', password: '1234', role: 'receptionist', clinicId: 1 },
  { id: 2, name: 'Dr. Shresth Soni', email: 'shresth@gmail.com', password: '1234', role: 'doctor', clinicId: 1 }
];

let clinics = [
  { id: 1, name: 'City Wellness Clinic', address: '12, MG Road, Indore', phone: '9999900000', doctorName: 'Dr. Shresth Soni', registeredAt: new Date().toISOString() }
];

// Clinic token queue state
let clinicState = {
  pendingRequests: [],
  queue: [],
  currentToken: null,
  tokenCounter: 1
};

let userIdCounter = 3;
let clinicIdCounter = 2;

// =========================================
// AUTH APIs
// =========================================

// POST login (replaces the hardcoded USERS object in frontend)
app.post('/api/login', (req, res) => {
  const { email, password, role } = req.body;
  const user = users.find(u => u.email === email && u.password === password);
  if (!user) {
    return res.status(401).json({ error: 'Cannot find user.' });
  }
  if (user.role !== role) {
    return res.status(401).json({ error: 'Cannot find user.' });
  }
  // Return user info (no real JWT for Phase 2 – just session)
  res.json({
    success: true,
    user: { id: user.id, name: user.name, email: user.email, role: user.role, clinicId: user.clinicId }
  });
});

// POST register patient
app.post('/api/register-patient', (req, res) => {
  const { name, email, password, phone } = req.body;
  if (!name || !email || !password || !phone) {
    return res.status(400).json({ error: 'All fields are required.' });
  }
  const exists = users.find(u => u.email === email);
  if (exists) {
    return res.status(409).json({ error: 'An account with this email already exists.' });
  }
  const newUser = {
    id: userIdCounter++,
    name, email, password, phone,
    role: 'patient',
    clinicId: null
  };
  users.push(newUser);
  res.json({ success: true, user: { id: newUser.id, name: newUser.name, email: newUser.email, role: newUser.role } });
});

// POST register clinic
app.post('/api/register-clinic', (req, res) => {
  const { clinicName, address, phone, doctorName, adminName, adminEmail, adminPassword } = req.body;
  if (!clinicName || !address || !phone || !doctorName || !adminName || !adminEmail || !adminPassword) {
    return res.status(400).json({ error: 'All fields are required.' });
  }
  const existingAdmin = users.find(u => u.email === adminEmail);
  if (existingAdmin) {
    return res.status(409).json({ error: 'An account with this email already exists.' });
  }

  const newClinic = {
    id: clinicIdCounter++,
    name: clinicName,
    address,
    phone,
    doctorName,
    registeredAt: new Date().toISOString()
  };
  clinics.push(newClinic);

  // Register the admin/receptionist as a user for this clinic
  const adminUser = {
    id: userIdCounter++,
    name: adminName,
    email: adminEmail,
    password: adminPassword,
    role: 'receptionist',
    clinicId: newClinic.id
  };
  users.push(adminUser);

  res.json({ success: true, clinic: newClinic, admin: { id: adminUser.id, name: adminUser.name, email: adminUser.email, role: adminUser.role } });
});

// GET clinics list
app.get('/api/clinics', (req, res) => {
  res.json(clinics);
});

// =========================================
// QUEUE APIs
// =========================================

app.get('/api/state', (req, res) => {
  res.json(clinicState);
});

app.post('/api/request-token', (req, res) => {
  const { name, phone, problem, requester } = req.body;
  if (!name || !phone || !problem) {
    return res.status(400).json({ error: 'Missing required fields' });
  }
  const newRequest = {
    id: Date.now(),
    name, phone, problem,
    requester: requester || 'Unknown'
  };
  clinicState.pendingRequests.push(newRequest);
  res.json({ success: true, request: newRequest });
});

app.post('/api/approve-token', (req, res) => {
  const { id } = req.body;
  const requestIndex = clinicState.pendingRequests.findIndex(r => r.id === id);
  if (requestIndex === -1) {
    return res.status(404).json({ error: 'Request not found' });
  }
  const request = clinicState.pendingRequests[requestIndex];
  const newToken = { ...request, tokenNumber: clinicState.tokenCounter };
  clinicState.queue.push(newToken);
  clinicState.pendingRequests.splice(requestIndex, 1);
  clinicState.tokenCounter++;
  res.json({ success: true, token: newToken });
});

app.post('/api/call-next', (req, res) => {
  if (clinicState.queue.length === 0) {
    return res.status(400).json({ error: 'Queue is empty' });
  }
  clinicState.currentToken = clinicState.queue.shift();
  res.json({ success: true, currentToken: clinicState.currentToken });
});

app.post('/api/complete-consultation', (req, res) => {
  if (!clinicState.currentToken) {
    return res.status(400).json({ error: 'No active consultation' });
  }
  clinicState.currentToken = null;
  res.json({ success: true });
});

app.post('/api/reset', (req, res) => {
  clinicState = { pendingRequests: [], queue: [], currentToken: null, tokenCounter: 1 };
  res.json({ success: true });
});

const PORT = 3000;
app.listen(PORT, () => {
  console.log(`Clinic Backend Server running on http://localhost:${PORT}`);
});
