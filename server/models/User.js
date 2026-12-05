import mongoose from 'mongoose'

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
  phone: { type: String, required: true, trim: true, match: /^[+]?[\d\s()-]{8,18}$/ },
  password: { type: String, required: true, select: false },
  role: { type: String, enum: ['patient', 'admin'], default: 'patient', index: true },
  active: { type: Boolean, default: true },
}, { timestamps: true })

export default mongoose.model('User', userSchema)
