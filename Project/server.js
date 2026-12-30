const path = require('path');
const http = require('http');
const crypto = require('crypto');
const express = require('express');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const { Server } = require('socket.io');
const { User, Record, Token, Counter } = require('./models');

const PORT = process.env.PORT || 5000;
const SECRET = process.env.JWT_SECRET || crypto.randomBytes(32).toString('hex');
const DOCTOR_CODE = process.env.DOCTOR_CODE || 'DOC123';

const app = express();
const server = http.createServer(app);
const io = new Server(server);
const otps = new Map();
app.use(express.json());
app.use(express.static(path.join(__dirname, '../frontend')));

const wrap = fn => (req, res, next) => fn(req, res).catch(next);
const text = v => (typeof v === 'string' ? v.trim() : '');
const fail = (res, code, error) => res.status(code).json({ error });
const today = () => new Date().toLocaleDateString('en-CA');

function auth(req, res, next) {
  const t = req.headers.authorization?.split(' ')[1];
  try { req.user = jwt.verify(t, SECRET); next(); }
  catch { fail(res, 401, 'Unauthorized'); }
}
const doctor = (req, res, next) => req.user.role === 'doctor' ? next() : fail(res, 403, 'Doctors only');

// Module 1: Health ID and login
app.post('/api/auth/register', wrap(async (req, res) => {
  const name = text(req.body.name), phone = text(req.body.phone), code = text(req.body.doctorCode);
  if (!name || !/^\d{10}$/.test(phone)) return fail(res, 400, 'Enter a name and 10-digit phone');
  if (code && code !== DOCTOR_CODE) return fail(res, 403, 'Wrong doctor code');
  if (await User.exists({ phone })) return fail(res, 409, 'Phone already registered');
  const healthId = 'SS-' + crypto.randomInt(1e9, 1e10);
  await User.create({ name, phone, healthId, role: code ? 'doctor' : 'patient' });
  res.status(201).json({ healthId });
}));

app.post('/api/auth/send-otp', wrap(async (req, res) => {
  const phone = text(req.body.phone);
  if (!(await User.exists({ phone }))) return fail(res, 404, 'Phone not registered');
  const otp = String(crypto.randomInt(100000, 1000000));
  otps.set(phone, { otp, expires: Date.now() + 300000, tries: 0 });
  res.json({ demoOtp: otp }); // demo only: a real app sends this by SMS
}));

app.post('/api/auth/verify-otp', wrap(async (req, res) => {
  const phone = text(req.body.phone), entry = otps.get(phone);
  if (!entry || entry.expires < Date.now() || ++entry.tries > 5) return fail(res, 401, 'OTP expired, send a new one');
  if (entry.otp !== text(req.body.otp)) return fail(res, 401, 'Wrong OTP');
  otps.delete(phone);
  const u = await User.findOne({ phone });
  const user = { id: u.id, name: u.name, role: u.role, healthId: u.healthId };
  res.json({ token: jwt.sign(user, SECRET, { expiresIn: '2h' }), user });
}));

// Module 2: Health timeline
app.get('/api/records', auth, wrap(async (req, res) => {
  res.json(await Record.find({ patientId: req.user.id }).sort({ visitDate: -1 }));
}));

app.post('/api/records', auth, doctor, wrap(async (req, res) => {
  const patient = await User.findOne({ healthId: text(req.body.healthId), role: 'patient' });
  const hospital = text(req.body.hospital), diagnosis = text(req.body.diagnosis);
  if (!patient) return fail(res, 404, 'Patient Health ID not found');
  if (!hospital || !diagnosis) return fail(res, 400, 'Hospital and diagnosis are required');
  const prescriptions = text(req.body.prescriptions).split(',').map(s => s.trim()).filter(Boolean);
  res.status(201).json(await Record.create({ patientId: patient.id, hospital, diagnosis, prescriptions }));
}));

// Module 3: Smart token and queue
app.post('/api/tokens', auth, wrap(async (req, res) => {
  if (req.user.role !== 'patient') return fail(res, 403, 'Patients only');
  const hospital = text(req.body.hospital), department = text(req.body.department), date = today();
  if (!hospital || !department) return fail(res, 400, 'Select hospital and department');
  const counter = await Counter.findByIdAndUpdate(`${hospital}|${department}|${date}`,
    { $inc: { seq: 1 } }, { new: true, upsert: true }); // atomic: no duplicate numbers
  const token = await Token.create({ patientId: req.user.id, hospital, department, date, tokenNo: counter.seq });
  io.emit('queue:update');
  res.status(201).json(token);
}));

app.get('/api/tokens', auth, wrap(async (req, res) => {
  const filter = req.user.role === 'doctor' ? { date: today() } : { date: today(), patientId: req.user.id };
  const list = await Token.find(filter).sort({ hospital: 1, department: 1, tokenNo: 1 }).populate('patientId', 'name healthId').lean();
  for (const t of list) {
    t.ahead = await Token.countDocuments({ hospital: t.hospital, department: t.department, date: t.date,
      status: { $ne: 'done' }, tokenNo: { $lt: t.tokenNo } });
  }
  res.json(list);
}));

app.patch('/api/tokens/:id', auth, doctor, wrap(async (req, res) => {
  const t = await Token.findByIdAndUpdate(req.params.id, { status: text(req.body.status) },
    { new: true, runValidators: true });
  if (!t) return fail(res, 404, 'Token not found');
  io.emit('queue:update');
  res.json(t);
}));

app.use((err, req, res, next) => { console.error(err); fail(res, 500, 'Server error'); });

(async () => {
  let uri = process.env.MONGO_URI;
  if (!uri) { // no MongoDB given: start a temporary one (data resets on restart)
    console.log('Starting temporary MongoDB (first run downloads it)...');
    const { MongoMemoryServer } = require('mongodb-memory-server');
    uri = (await MongoMemoryServer.create()).getUri('swasthsetu');
  }
  await mongoose.connect(uri);
  server.listen(PORT, () => console.log(`Open http://localhost:${PORT} in Chrome`));
})().catch(e => { console.error(e.message); process.exit(1); });
