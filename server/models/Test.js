import mongoose from 'mongoose'

const testSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 120 },
  description: { type: String, required: true, trim: true, maxlength: 1000 },
  price: { type: Number, required: true, min: 0 },
  preparation: { type: String, trim: true, default: 'No special preparation required.' },
  sampleType: { type: String, required: true, trim: true, maxlength: 80 },
  turnaround: { type: String, required: true, trim: true, maxlength: 80 },
  category: { type: String, trim: true, default: 'General' },
  active: { type: Boolean, default: true, index: true },
}, { timestamps: true })

testSchema.index({ name: 'text', description: 'text', category: 'text' })

export default mongoose.model('Test', testSchema)
