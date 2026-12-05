import mongoose from 'mongoose'

const resultSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 120 },
  value: { type: String, required: true, trim: true, maxlength: 80 },
  unit: { type: String, trim: true, maxlength: 40, default: '' },
  referenceRange: { type: String, trim: true, maxlength: 80, default: '' },
  flag: { type: String, enum: ['', 'normal', 'low', 'high', 'critical'], default: '' },
}, { _id: false })

const sectionSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 80 },
  results: { type: [resultSchema], required: true },
}, { _id: false })

const contentSchema = new mongoose.Schema({
  reportNumber: { type: String, required: true, trim: true, maxlength: 40 },
  testName: { type: String, required: true, trim: true, maxlength: 120 },
  patientName: { type: String, required: true, trim: true, maxlength: 100 },
  patientId: { type: String, trim: true, maxlength: 40, default: '' },
  age: { type: Number, min: 0, max: 120, default: null },
  gender: { type: String, enum: ['', 'Female', 'Male', 'Other', 'Prefer not to say'], default: '' },
  referringDoctor: { type: String, trim: true, maxlength: 120, default: '' },
  phone: { type: String, trim: true, maxlength: 20, default: '' },
  address: { type: String, trim: true, maxlength: 160, default: '' },
  specimen: { type: String, trim: true, maxlength: 80, default: '' },
  collectionDate: { type: String, required: true },
  reportDate: { type: String, required: true },
  sections: { type: [sectionSchema], required: true },
  interpretation: { type: String, trim: true, maxlength: 1500, default: '' },
  preparedBy: { type: String, trim: true, maxlength: 120, default: '' },
}, { _id: false })

const reportSchema = new mongoose.Schema({
  patient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  appointment: { type: mongoose.Schema.Types.ObjectId, ref: 'Appointment', default: null },
  test: { type: mongoose.Schema.Types.ObjectId, ref: 'Test', required: true },
  content: { type: contentSchema, default: undefined },
  originalName: { type: String, required: true },
  storageName: { type: String, required: true, unique: true },
  status: { type: String, enum: ['pending', 'processing', 'ready'], default: 'ready', index: true },
  uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true })

export default mongoose.model('Report', reportSchema)
