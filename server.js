require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const rateLimit = require('express-rate-limit');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// Rate limiting for auth
const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 20, // Limit each IP to 20 auth requests per windowMs
    message: { error: 'Too many requests, please try again later.' }
});

// Configure MongoDB
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/clinic-db')
  .then(() => console.log('Connected to MongoDB'))
  .catch(err => console.error('MongoDB connection error:', err));

// =========================================
// MONGODB MODELS
// =========================================

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  phone: { type: String },
  role: { type: String, enum: ['patient', 'receptionist', 'doctor'], required: true },
  clinicId: { type: mongoose.Schema.Types.ObjectId, ref: 'Clinic' },
  isVerified: { type: Boolean, default: false }
});

const User = mongoose.model('User', userSchema);

const clinicSchema = new mongoose.Schema({
  name: { type: String, required: true },
  address: { type: String, required: true },
  phone: { type: String, required: true },
  doctorName: { type: String, required: true },
  specialty: { type: String, default: 'General Practitioner' },
  registeredAt: { type: Date, default: Date.now }
});

const Clinic = mongoose.model('Clinic', clinicSchema);

const otpSchema = new mongoose.Schema({
  phone: { type: String, required: true },
  otp: { type: String, required: true },
  createdAt: { type: Date, default: Date.now, expires: 300 } // Auto-delete after 5 mins
});

const Otp = mongoose.model('Otp', otpSchema);

const appointmentSchema = new mongoose.Schema({
  patientId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  clinicId: { type: mongoose.Schema.Types.ObjectId, ref: 'Clinic', required: true },
  name: { type: String, required: true },
  phone: { type: String, required: true },
  problem: { type: String, required: true },
  status: { type: String, enum: ['pending', 'approved', 'active', 'completed', 'rejected'], default: 'pending' },
  tokenNumber: { type: Number },
  notes: { type: String },
  createdAt: { type: Date, default: Date.now }
});

const Appointment = mongoose.model('Appointment', appointmentSchema);

// =========================================
// AUTH MIDDLEWARE
// =========================================

const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  
  if (!token) return res.status(401).json({ error: 'Access denied. No token provided.' });

  jwt.verify(token, process.env.JWT_SECRET || 'fallback_secret', (err, user) => {
    if (err) return res.status(403).json({ error: 'Invalid token.' });
    req.user = user;
    next();
  });
};

const requireRole = (roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Forbidden: Insufficient privileges.' });
    }
    next();
  };
};

// =========================================
// AUTH APIs
// =========================================

app.post('/api/login', authLimiter, async (req, res) => {
  const { email, password, role } = req.body;
  try {
    const user = await User.findOne({ email, role });
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials or role.' });
    }

    if (!user.isVerified) {
      return res.status(403).json({ error: 'Account is not verified. Please complete OTP verification first.' });
    }

    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
      return res.status(401).json({ error: 'Invalid credentials or role.' });
    }

    const token = jwt.sign(
      { id: user._id, email: user.email, role: user.role, name: user.name, clinicId: user.clinicId },
      process.env.JWT_SECRET || 'fallback_secret',
      { expiresIn: '12h' }
    );

    res.json({
      success: true,
      token,
      user: { id: user._id, name: user.name, email: user.email, role: user.role, clinicId: user.clinicId }
    });
  } catch (error) {
    res.status(500).json({ error: 'Server error during login.' });
  }
});

// POST register patient
app.post('/api/register-patient', authLimiter, async (req, res) => {
  const { name, email, password, phone } = req.body;
  if (!name || !email || !password || !phone) {
    return res.status(400).json({ error: 'All fields are required.' });
  }
  
  try {
    const exists = await User.findOne({ email });
    if (exists) {
      if (exists.isVerified) {
        return res.status(409).json({ error: 'An account with this email already exists.' });
      } else {
        // Delete the unverified "draft" account so they can retry
        await User.deleteOne({ email });
        // Also clean up any lingering OTPs for their phone
        await Otp.deleteMany({ phone });
      }
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = new User({
      name, email, password: hashedPassword, phone, role: 'patient', clinicId: null, isVerified: false
    });

    await newUser.save();

    // Generate and save OTP
    const generatedOtp = Math.floor(100000 + Math.random() * 900000).toString();
    const newOtp = new Otp({ phone, otp: generatedOtp });
    await newOtp.save();

    console.log(`\n[Twilio SMS SIMULATION] To: ${phone} | message: "Your ClinicCare OTP is: ${generatedOtp}"\n`);

    res.json({ success: true, phone, message: 'OTP sent to mobile number', user: { id: newUser._id, name: newUser.name, email: newUser.email, role: newUser.role } });
  } catch (error) {
    res.status(500).json({ error: 'Failed to register patient.' });
  }
});

// POST register clinic
app.post('/api/register-clinic', authLimiter, async (req, res) => {
  const { clinicName, address, phone, doctorName, specialty, doctorEmail, doctorPassword, adminName, adminEmail, adminPassword } = req.body;
  if (!clinicName || !address || !phone || !doctorName || !doctorEmail || !doctorPassword || !adminName || !adminEmail || !adminPassword) {
    return res.status(400).json({ error: 'All fields are required.' });
  }
  
  try {
    const existingAdmin = await User.findOne({ email: adminEmail });
    if (existingAdmin) {
      if (existingAdmin.isVerified) {
        return res.status(409).json({ error: 'An account with the receptionist email already exists.' });
      } else {
        await User.deleteMany({ clinicId: existingAdmin.clinicId });
        await Clinic.deleteOne({ _id: existingAdmin.clinicId });
      }
    }

    const existingDoctor = await User.findOne({ email: doctorEmail });
    if (existingDoctor) {
      if (existingDoctor.isVerified) {
        return res.status(409).json({ error: 'An account with the doctor email already exists.' });
      } else {
        await User.deleteMany({ clinicId: existingDoctor.clinicId });
        await Clinic.deleteOne({ _id: existingDoctor.clinicId });
      }
    }

    // Clean up OTPs
    await Otp.deleteMany({ phone });

    const newClinic = new Clinic({
      name: clinicName, address, phone, doctorName, specialty: specialty || 'General Practitioner'
    });
    await newClinic.save();

    const hashedPassword = await bcrypt.hash(adminPassword, 10);
    const adminUser = new User({
      name: adminName, email: adminEmail, password: hashedPassword, role: 'receptionist', clinicId: newClinic._id, phone, isVerified: false
    });
    await adminUser.save();

    // Create the doctor entry using user-provided credentials
    const doctorPass = await bcrypt.hash(doctorPassword, 10);
    const doctorUser = new User({
      name: doctorName, email: doctorEmail, password: doctorPass, role: 'doctor', clinicId: newClinic._id, phone, isVerified: false
    });
    await doctorUser.save();

    // Generate and save OTP
    const generatedOtp = Math.floor(100000 + Math.random() * 900000).toString();
    const newOtp = new Otp({ phone, otp: generatedOtp });
    await newOtp.save();

    console.log(`\n[Twilio SMS SIMULATION] To: ${phone} (Clinic) | message: "Your ClinicCare OTP is: ${generatedOtp}"\n`);

    res.json({
      success: true,
      phone,
      message: 'OTP sent to mobile number',
      clinic: newClinic,
      admin: { id: adminUser._id, name: adminUser.name, email: adminUser.email, role: adminUser.role },
      doctorEmail: doctorUser.email
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to register clinic.' });
  }
});

// POST verify OTP
app.post('/api/verify-otp', async (req, res) => {
  const { phone, otp } = req.body;
  if (!phone || !otp) {
    return res.status(400).json({ error: 'Phone and OTP are required.' });
  }

  try {
    const otpRecord = await Otp.findOne({ phone, otp });
    if (!otpRecord) {
      return res.status(400).json({ error: 'Invalid or expired OTP.' });
    }

    // Update all users with this phone number to be verified
    const result = await User.updateMany({ phone }, { $set: { isVerified: true } });
    
    if (result.matchedCount === 0) {
      return res.status(404).json({ error: 'No associated user found.' });
    }

    // Delete OTP after successful verification
    await Otp.deleteMany({ phone });

    res.json({ success: true, message: 'Phone number verified successfully.' });
  } catch (error) {
    res.status(500).json({ error: 'Verification failed.' });
  }
});

// GET clinics list
app.get('/api/clinics', async (req, res) => {
  try {
    const allClinics = await Clinic.find().lean();
    
    // Add current queue info for each clinic
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    const enrichedClinics = await Promise.all(allClinics.map(async (c) => {
      const queueCount = await Appointment.countDocuments({ clinicId: c._id, status: 'approved', createdAt: { $gte: startOfDay } });
      const currentActive = await Appointment.findOne({ clinicId: c._id, status: 'active', createdAt: { $gte: startOfDay } });
      
      return {
        ...c,
        queueLength: queueCount,
        currentTokenNumber: currentActive ? currentActive.tokenNumber : null,
        estimatedWaitTime: queueCount * 15 // Roughly 15 mins per pending patient
      };
    }));

    res.json(enrichedClinics);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch clinics.' });
  }
});

// =========================================
// QUEUE APIs (Protected)
// =========================================

const getClinicState = async (clinicId) => {
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  const pendingRequests = await Appointment.find({ clinicId, status: 'pending', createdAt: { $gte: startOfDay } }).sort('createdAt');
  const queue = await Appointment.find({ clinicId, status: 'approved', createdAt: { $gte: startOfDay } }).sort('tokenNumber');
  const currentToken = await Appointment.findOne({ clinicId, status: 'active', createdAt: { $gte: startOfDay } });
  
  // Find highest token number for today
  const highestToken = await Appointment.findOne({ clinicId, createdAt: { $gte: startOfDay }, tokenNumber: { $exists: true } }).sort('-tokenNumber');
  const tokenCounter = highestToken ? highestToken.tokenNumber + 1 : 1;

  // Retrieve my appointments
  return {
    pendingRequests: pendingRequests.map(a => ({ id: a._id, name: a.name, phone: a.phone, problem: a.problem, userId: a.patientId })),
    queue: queue.map(a => ({ id: a._id, name: a.name, phone: a.phone, problem: a.problem, tokenNumber: a.tokenNumber, userId: a.patientId })),
    currentToken: currentToken ? { id: currentToken._id, name: currentToken.name, phone: currentToken.phone, problem: currentToken.problem, tokenNumber: currentToken.tokenNumber, userId: currentToken.patientId } : null,
    tokenCounter
  };
};

app.get('/api/state', authenticateToken, async (req, res) => {
  try {
    let state = { pendingRequests: [], queue: [], currentToken: null, tokenCounter: 1 };
    
    if (req.user.role === 'receptionist' || req.user.role === 'doctor') {
      state = await getClinicState(req.user.clinicId);
    } else {
      // Patient view: get their appointments and their currently queued token if exists for any clinic.
      const appointments = await Appointment.find({ patientId: req.user.id })
        .populate('clinicId', 'name address')
        .sort('-createdAt');
      
      const activeCount = appointments.filter(a => a.status === 'approved' || a.status === 'active' || a.status === 'pending').length;
      
      // Let's attach general queue info for the clinic they are visiting recently if any active.
      let clinicState = null;
      if (appointments.length > 0 && activeCount > 0) {
          const recentClinicId = appointments[0].clinicId._id;
          clinicState = await getClinicState(recentClinicId);
      }
      
      return res.json({ ...(clinicState || state), myAppointments: appointments.map(a => ({
        id: a._id, name: a.name, phone: a.phone, problem: a.problem, status: a.status, tokenNumber: a.tokenNumber,
        clinicName: a.clinicId ? a.clinicId.name : 'Unknown Clinic', notes: a.notes, createdAt: a.createdAt
      })) });
    }
    
    res.json(state);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch state' });
  }
});

app.post('/api/request-token', authenticateToken, requireRole(['patient']), async (req, res) => {
  const { clinicId, name, phone, problem } = req.body;
  if (!name || !phone || !problem || !clinicId) {
    return res.status(400).json({ error: 'Missing required fields' });
  }
  
  try {
    const newAppointment = new Appointment({
      patientId: req.user.id,
      clinicId,
      name, phone, problem,
      status: 'pending'
    });
    await newAppointment.save();
    res.json({ success: true, request: { id: newAppointment._id } });
  } catch (error) {
    res.status(500).json({ error: 'Failed to request token' });
  }
});

app.post('/api/approve-token', authenticateToken, requireRole(['receptionist']), async (req, res) => {
  const { id } = req.body;
  try {
    const appointment = await Appointment.findOne({ _id: id, clinicId: req.user.clinicId, status: 'pending' });
    if (!appointment) return res.status(404).json({ error: 'Request not found' });

    const state = await getClinicState(req.user.clinicId);
    
    appointment.status = 'approved';
    appointment.tokenNumber = state.tokenCounter;
    await appointment.save();

    res.json({ success: true, token: { id: appointment._id, tokenNumber: appointment.tokenNumber } });
  } catch (error) {
    res.status(500).json({ error: 'Failed to approve token' });
  }
});

app.post('/api/cancel-token', authenticateToken, requireRole(['patient']), async (req, res) => {
  const { id } = req.body;
  try {
    // Only allow patients to cancel their own appointments if they are still pending or approved
    const appointment = await Appointment.findOne({ _id: id, patientId: req.user.id });
    if (!appointment) return res.status(404).json({ error: 'Appointment not found' });
    
    if (appointment.status === 'active' || appointment.status === 'completed') {
      return res.status(400).json({ error: 'Cannot cancel an active or completed appointment.' });
    }

    appointment.status = 'rejected'; // Reusing 'rejected' status to mean "Cancelled by patient"
    await appointment.save();
    
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Failed to cancel appointment.' });
  }
});

app.post('/api/reject-token', authenticateToken, requireRole(['receptionist', 'doctor']), async (req, res) => {
  const { id } = req.body;
  try {
    const appointment = await Appointment.findOne({ _id: id, clinicId: req.user.clinicId });
    if (!appointment) return res.status(404).json({ error: 'Request not found' });

    appointment.status = 'rejected';
    await appointment.save();
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Failed to reject token' });
  }
});

app.post('/api/call-next', authenticateToken, requireRole(['receptionist']), async (req, res) => {
  try {
    const currentActive = await Appointment.findOne({ clinicId: req.user.clinicId, status: 'active' });
    if (currentActive) {
      currentActive.status = 'completed';
      await currentActive.save();
    }

    const state = await getClinicState(req.user.clinicId);
    if (state.queue.length === 0) {
      return res.status(400).json({ error: 'Queue is empty' });
    }

    const nextTokenId = state.queue[0].id;
    const appointment = await Appointment.findById(nextTokenId);
    appointment.status = 'active';
    await appointment.save();

    res.json({ success: true, currentToken: { id: appointment._id, tokenNumber: appointment.tokenNumber } });
  } catch (error) {
    res.status(500).json({ error: 'Failed to call next token' });
  }
});

app.post('/api/complete-consultation', authenticateToken, requireRole(['doctor']), async (req, res) => {
  const { notes } = req.body;
  try {
    const appointment = await Appointment.findOne({ clinicId: req.user.clinicId, status: 'active' });
    if (!appointment) {
      return res.status(400).json({ error: 'No active consultation' });
    }
    
    appointment.status = 'completed';
    if (notes) appointment.notes = notes;
    await appointment.save();
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Failed to complete consultation' });
  }
});

app.post('/api/reset', authenticateToken, requireRole(['receptionist', 'doctor']), async (req, res) => {
  try {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    
    await Appointment.updateMany(
      { clinicId: req.user.clinicId, createdAt: { $gte: startOfDay } },
      { $set: { status: 'rejected' } } // Mark everything as rejected/cancelled for reset
    );
    
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Failed to reset queue' });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Clinic Backend Server running on http://localhost:${PORT}`);
});
