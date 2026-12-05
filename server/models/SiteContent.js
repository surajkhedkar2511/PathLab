import mongoose from 'mongoose'

const siteContentSchema = new mongoose.Schema({
  key: { type: String, unique: true, default: 'main' },
  laboratoryName: { type: String, default: 'PathoCare Diagnostics', trim: true, maxlength: 100 },
  tagline: { type: String, default: 'Accurate Reports. Trusted Healthcare.', trim: true, maxlength: 160 },
  phone: { type: String, default: '+91 22 4000 1234', trim: true, maxlength: 30 },
  email: { type: String, default: 'care@pathocare.example', trim: true, lowercase: true, maxlength: 254 },
  address: { type: String, default: '101 Wellness Avenue, Andheri East, Mumbai, Maharashtra 400069', trim: true, maxlength: 500 },
  openingHours: { type: String, default: 'Monday – Saturday · 7:00 AM – 8:00 PM', trim: true, maxlength: 160 },
  whatsappNumber: { type: String, default: () => process.env.WHATSAPP_NUMBER || '919876543210', trim: true, maxlength: 20 },
  mapQuery: { type: String, default: 'Andheri East, Mumbai', trim: true, maxlength: 200 },
}, { timestamps: true })

export default mongoose.model('SiteContent', siteContentSchema)
