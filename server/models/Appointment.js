import mongoose from 'mongoose'

const appointmentSchema = new mongoose.Schema({
  bookingId: { type: String, required: true, unique: true, index: true },
  patient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  test: { type: mongoose.Schema.Types.ObjectId, ref: 'Test', required: true },
  patientName: { type: String, required: true, trim: true, maxlength: 100 },
  phone: { type: String, required: true, trim: true },
  email: { type: String, required: true, trim: true, lowercase: true },
  age: { type: Number, required: true, min: 0, max: 120 },
  gender: { type: String, required: true },
  date: { type: Date, required: true, index: true },
  timeSlot: { type: String, enum: ['07:00 - 09:00', '09:00 - 11:00', '11:00 - 13:00', '13:00 - 15:00', '15:00 - 17:00'], required: true },
  collectionType: { type: String, enum: ['home', 'lab'], required: true },
  address: { type: String, trim: true, maxlength: 500, default: '' },
  instructions: { type: String, trim: true, maxlength: 1000, default: '' },
  status: { type: String, enum: ['pending', 'confirmed', 'completed', 'cancelled'], default: 'pending', index: true },
}, { timestamps: true })

appointmentSchema.index({ date: 1, status: 1 })

export default mongoose.model('Appointment', appointmentSchema)
