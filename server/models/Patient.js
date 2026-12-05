import mongoose from 'mongoose'

const patientSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
  age: { type: Number, min: 0, max: 120 },
  gender: { type: String, enum: ['Female', 'Male', 'Other', 'Prefer not to say'], default: 'Prefer not to say' },
  address: { type: String, trim: true, maxlength: 500, default: '' },
}, { timestamps: true })

export default mongoose.model('Patient', patientSchema)
