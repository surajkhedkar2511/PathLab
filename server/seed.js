import './config/env.js'
import bcrypt from 'bcryptjs'
import { connectDatabase } from './config/db.js'
import User from './models/User.js'
import Admin from './models/Admin.js'
import Test from './models/Test.js'

const tests = [
  ['Complete Blood Count (CBC)', 'A comprehensive evaluation of red blood cells, white blood cells and platelets.', 450, 'No fasting required.', 'Whole blood (EDTA)', 'Same day', 'Haematology'],
  ['Blood Sugar (Fasting)', 'Measures fasting blood glucose to help assess blood sugar levels.', 150, 'Fast for 8–10 hours; water is permitted.', 'Fluoride plasma', 'Same day', 'Diabetes'],
  ['HbA1c', 'Estimates average blood glucose over the previous two to three months.', 500, 'No fasting required.', 'Whole blood (EDTA)', 'Same day', 'Diabetes'],
  ['Lipid Profile', 'Measures cholesterol and triglycerides for a detailed lipid assessment.', 650, 'Fast for 9–12 hours unless advised otherwise.', 'Serum', 'Same day', 'Heart health'],
  ['Liver Function Test (LFT)', 'Evaluates key enzymes and proteins associated with liver function.', 700, 'Fasting may be advised by your clinician.', 'Serum', 'Within 24 hours', 'Organ health'],
  ['Kidney Function Test (KFT)', 'Assesses markers commonly used to evaluate kidney function.', 750, 'Follow your clinician’s instructions.', 'Serum', 'Within 24 hours', 'Organ health'],
  ['Thyroid Profile', 'Measures thyroid hormones to support assessment of thyroid function.', 550, 'No fasting required.', 'Serum', 'Within 24 hours', 'Hormones'],
  ['Vitamin D', 'Measures 25-hydroxy vitamin D levels in the blood.', 900, 'No fasting required.', 'Serum', 'Within 24 hours', 'Vitamins'],
  ['Vitamin B12', 'Measures vitamin B12 levels to support nutritional assessment.', 800, 'No fasting required.', 'Serum', 'Within 24 hours', 'Vitamins'],
  ['Urine Routine', 'Routine physical, chemical and microscopic examination of urine.', 200, 'A clean-catch midstream sample is recommended.', 'Urine', 'Same day', 'Urinalysis'],
  ['Complete Health Checkup', 'A curated collection of common screening tests for a broad health overview.', 2499, 'Fasting for 8–10 hours is recommended.', 'Blood and urine', 'Within 48 hours', 'Health packages'],
].map(([name, description, price, preparation, sampleType, turnaround, category]) => ({
  name, description, price, preparation, sampleType, turnaround, category,
}))

await connectDatabase()
if (!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD) {
  throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD before seeding the administrator.')
}
const email = process.env.ADMIN_EMAIL.toLowerCase().trim()
let admin = await User.findOne({ email })
if (!admin) {
  admin = await User.create({
    name: process.env.ADMIN_NAME || 'PathoCare Administrator',
    email,
    phone: '+910000000000',
    password: await bcrypt.hash(process.env.ADMIN_PASSWORD, 12),
    role: 'admin',
  })
} else if (admin.role !== 'admin') {
  admin.role = 'admin'
  await admin.save()
}
await Admin.updateOne({ user: admin._id }, { user: admin._id }, { upsert: true })
await Test.bulkWrite(tests.map(test => ({ updateOne: { filter: { name: test.name }, update: { $setOnInsert: test }, upsert: true } })))
console.log(`Seed complete. Admin: ${email}; ${tests.length} diagnostic tests are available.`)
process.exit(0)
