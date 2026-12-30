const { Schema, model } = require('mongoose');
const ref = { type: Schema.Types.ObjectId, ref: 'User', required: true };

exports.User = model('User', new Schema({
  healthId: { type: String, unique: true }, name: { type: String, required: true },
  phone: { type: String, required: true, unique: true },
  role: { type: String, enum: ['patient', 'doctor'], default: 'patient' }
}, { timestamps: true }));

exports.Record = model('Record', new Schema({
  patientId: ref, visitDate: { type: Date, default: Date.now }, hospital: { type: String, required: true },
  diagnosis: { type: String, required: true }, prescriptions: [String]
}));

exports.Token = model('Token', new Schema({
  patientId: ref, hospital: String, department: String, tokenNo: Number, date: String,
  status: { type: String, enum: ['waiting', 'serving', 'done'], default: 'waiting' }
}));

exports.Counter = model('Counter', new Schema({ _id: String, seq: Number }));
