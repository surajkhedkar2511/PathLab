import { Router } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { randomUUID } from 'node:crypto'
import { existsSync } from 'node:fs'
import { mkdir, unlink, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import multer from 'multer'
import { z } from 'zod'
import User from '../models/User.js'
import Patient from '../models/Patient.js'
import Test from '../models/Test.js'
import Appointment from '../models/Appointment.js'
import Report from '../models/Report.js'
import ContactMessage from '../models/ContactMessage.js'
import SiteContent from '../models/SiteContent.js'
import { authenticate, requireRole } from '../middleware/auth.js'
import { validate } from '../middleware/validate.js'
import { emailIsConfigured, sendAppointmentConfirmation } from '../services/email.js'

const router = Router()
const uploadDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'uploads')
const patientOnly = [authenticate, requireRole('patient')]
const adminOnly = [authenticate, requireRole('admin')]
const emailSchema = z.string().email().max(254).transform(value => value.toLowerCase().trim())
const phoneSchema = z.string().trim().regex(/^[+]?[\d\s()-]{8,18}$/, 'Enter a valid phone number.')
const passwordSchema = z.string().min(10).refine(value => Buffer.byteLength(value, 'utf8') <= 72, 'Password must be 72 bytes or fewer.')
const escapeRegex = value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const registerSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: emailSchema,
  phone: phoneSchema,
  password: passwordSchema,
  age: z.coerce.number().int().min(0).max(120).optional(),
  gender: z.enum(['Female', 'Male', 'Other', 'Prefer not to say']).optional(),
})
const loginSchema = z.object({ email: emailSchema, password: z.string().min(1).max(128) })
const testSchema = z.object({
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().min(5).max(1000),
  price: z.coerce.number().min(0).max(1000000),
  preparation: z.string().trim().max(500).default('No special preparation required.'),
  sampleType: z.string().trim().min(2).max(80),
  turnaround: z.string().trim().min(2).max(80),
  category: z.string().trim().max(80).default('General'),
})
const appointmentSchema = z.object({
  test: z.string().regex(/^[a-f\d]{24}$/i, 'Choose a valid test.'),
  patientName: z.string().trim().min(2).max(100),
  phone: phoneSchema,
  email: emailSchema,
  age: z.coerce.number().int().min(0).max(120),
  gender: z.enum(['Female', 'Male', 'Other', 'Prefer not to say']),
  date: z.string().refine(value => !Number.isNaN(Date.parse(value)) && new Date(value) >= new Date(new Date().setHours(0, 0, 0, 0)), 'Choose today or a future date.'),
  timeSlot: z.enum(['07:00 - 09:00', '09:00 - 11:00', '11:00 - 13:00', '13:00 - 15:00', '15:00 - 17:00']),
  collectionType: z.enum(['home', 'lab']),
  address: z.string().trim().max(160).default(''),
  instructions: z.string().trim().max(1000).default(''),
}).refine(value => value.collectionType !== 'home' || value.address.length >= 8, {
  message: 'Enter the complete address for home collection.',
  path: ['address'],
}).refine(value => {
  const start = new Date(`${value.date}T${value.timeSlot.slice(0, 5)}:00`)
  return start > new Date()
}, {
  message: 'Choose a future appointment time.',
  path: ['timeSlot'],
})
const contactSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: emailSchema,
  phone: z.string().trim().max(20).default(''),
  subject: z.string().trim().min(3).max(150),
  message: z.string().trim().min(10).max(2000),
})
const reportDateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(value => {
  const date = new Date(`${value}T00:00:00.000Z`)
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value
})
const reportContentSchema = z.object({
  reportNumber: z.string().trim().min(1).max(40),
  testName: z.string().trim().min(2).max(120),
  patientName: z.string().trim().min(2).max(100),
  patientId: z.string().trim().max(40).default(''),
  age: z.preprocess(value => value === '' || value === null ? undefined : value, z.coerce.number().int().min(0).max(120).optional()),
  gender: z.enum(['', 'Female', 'Male', 'Other', 'Prefer not to say']).default(''),
  referringDoctor: z.string().trim().max(120).default(''),
  phone: z.string().trim().max(20).default(''),
  address: z.string().trim().max(500).default(''),
  specimen: z.string().trim().max(80).default(''),
  collectionDate: reportDateSchema,
  reportDate: reportDateSchema,
  sections: z.array(z.object({
    name: z.string().trim().min(1).max(80),
    results: z.array(z.object({
      name: z.string().trim().min(1).max(120),
      value: z.string().trim().min(1).max(80),
      unit: z.string().trim().max(40).default(''),
      referenceRange: z.string().trim().max(80).default(''),
      flag: z.enum(['', 'normal', 'low', 'high', 'critical']).default(''),
    })).min(1).max(50),
  })).min(1).max(20),
  interpretation: z.string().trim().max(1500).default(''),
  preparedBy: z.string().trim().max(120).default(''),
})
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: (Number(process.env.UPLOAD_MAX_MB) || 10) * 1024 * 1024, files: 1 },
  fileFilter: (req, file, callback) => {
    if (file.mimetype !== 'application/pdf' || !file.originalname.toLowerCase().endsWith('.pdf')) {
      return callback(Object.assign(new Error('Only PDF reports are accepted.'), { status: 400 }))
    }
    callback(null, true)
  },
})
const cookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict',
  maxAge: 24 * 60 * 60 * 1000,
  path: '/',
})
const parseReportContent = value => {
  if (!value) return { data: undefined }
  let content
  try {
    content = JSON.parse(value)
  } catch {
    return { error: 'Report details are invalid. Please review the report and try again.' }
  }
  const parsed = reportContentSchema.safeParse(content)
  return parsed.success
    ? { data: parsed.data }
    : { error: 'Complete the report details and provide at least one result before saving.' }
}
const publicUser = user => ({
  id: user._id,
  name: user.name,
  email: user.email,
  phone: user.phone,
  role: user.role,
})
const pagination = req => ({
  page: Math.max(1, Number.parseInt(req.query.page, 10) || 1),
  limit: Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 20)),
})

router.get('/health', (req, res) => res.json({ status: 'ok' }))

router.post('/auth/register', validate(registerSchema), async (req, res) => {
  const { name, email, phone, password, age, gender } = req.body
  const existing = await User.exists({ email })
  if (existing) return res.status(409).json({ message: 'An account with this email already exists.' })
  const user = await User.create({ name, email, phone, password: await bcrypt.hash(password, 12), role: 'patient' })
  await Patient.create({ user: user._id, age, gender })
  const token = jwt.sign({ sub: user._id.toString() }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '1d' })
  res.cookie('pathocare_token', token, cookieOptions()).status(201).json({ user: publicUser(user) })
})

router.post('/auth/login', validate(loginSchema), async (req, res) => {
  const user = await User.findOne({ email: req.body.email }).select('+password')
  if (!user || !user.active || !(await bcrypt.compare(req.body.password, user.password))) {
    return res.status(401).json({ message: 'Email or password is incorrect.' })
  }
  const token = jwt.sign({ sub: user._id.toString() }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '1d' })
  res.cookie('pathocare_token', token, cookieOptions()).json({ user: publicUser(user) })
})

router.post('/auth/logout', (req, res) => {
  res.clearCookie('pathocare_token', { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'strict', path: '/' })
  res.json({ message: 'Signed out successfully.' })
})

router.get('/auth/me', authenticate, async (req, res) => {
  let profile = null
  if (req.user.role === 'patient') profile = await Patient.findOne({ user: req.user._id }).select('age gender address')
  res.json({ user: { ...publicUser(req.user), profile } })
})

router.patch('/auth/profile', ...patientOnly, async (req, res) => {
  const schema = z.object({
    name: z.string().trim().min(2).max(100),
    phone: phoneSchema,
    age: z.coerce.number().int().min(0).max(120),
    gender: z.enum(['Female', 'Male', 'Other', 'Prefer not to say']),
    address: z.string().trim().max(500).default(''),
  })
  const parsed = schema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ message: parsed.error.issues[0].message })
  const { name, phone, age, gender, address } = parsed.data
  const user = await User.findByIdAndUpdate(req.user._id, { name, phone }, { new: true, runValidators: true })
  const profile = await Patient.findOneAndUpdate({ user: user._id }, { age, gender, address }, { new: true, upsert: true })
  res.json({ user: { ...publicUser(user), profile: { age: profile.age, gender: profile.gender, address: profile.address } } })
})

router.get('/tests', async (req, res) => {
  const filter = { active: true }
  if (req.query.search) filter.$text = { $search: String(req.query.search).slice(0, 100) }
  const tests = await Test.find(filter).sort({ name: 1 }).limit(100).lean()
  res.json({ tests })
})

router.get('/stats/public', async (req, res) => {
  const [testCount, patientCount, completedCount] = await Promise.all([
    Test.countDocuments({ active: true }),
    Patient.countDocuments(),
    Appointment.countDocuments({ status: 'completed' }),
  ])
  res.json({ tests: testCount, patients: patientCount, appointments: completedCount })
})

router.get('/content', async (req, res) => {
  const content = await SiteContent.findOneAndUpdate(
    { key: 'main' },
    { $setOnInsert: { key: 'main' } },
    { new: true, upsert: true, setDefaultsOnInsert: true },
  ).select('-_id -key -__v')
  res.json({ content })
})

router.post('/appointments', ...patientOnly, validate(appointmentSchema), async (req, res) => {
  const test = await Test.findOne({ _id: req.body.test, active: true })
  if (!test) return res.status(404).json({ message: 'This test is no longer available. Please choose another test.' })
  const appointment = await Appointment.create({
    ...req.body,
    date: new Date(req.body.date),
    email: req.body.email,
    patient: req.user._id,
    bookingId: `PC-${Date.now().toString(36).toUpperCase()}-${randomUUID().slice(0, 6).toUpperCase()}`,
  })
  await appointment.populate('test', 'name price')
  if (emailIsConfigured()) {
    sendAppointmentConfirmation(appointment).catch(error => console.error('Appointment confirmation email failed:', error.message))
  }
  res.status(201).json({ appointment })
})

router.get('/appointments/mine', ...patientOnly, async (req, res) => {
  const { page, limit } = pagination(req)
  const start = new Date()
  start.setHours(0, 0, 0, 0)
  const [appointments, total, upcoming] = await Promise.all([
    Appointment.find({ patient: req.user._id }).populate('test', 'name price').sort({ date: -1 }).skip((page - 1) * limit).limit(limit),
    Appointment.countDocuments({ patient: req.user._id }),
    Appointment.countDocuments({ patient: req.user._id, date: { $gte: start }, status: { $ne: 'cancelled' } }),
  ])
  res.json({ appointments, page, pages: Math.ceil(total / limit), total, upcoming })
})

router.get('/reports/mine', ...patientOnly, async (req, res) => {
  const reports = await Report.find({ patient: req.user._id }).populate('test', 'name').populate('appointment', 'bookingId date').sort({ createdAt: -1 }).select('-storageName -content')
  res.json({ reports })
})

router.get('/reports/:id/download', ...patientOnly, async (req, res) => {
  const report = await Report.findOne({ _id: req.params.id, patient: req.user._id, status: 'ready' })
  if (!report) return res.status(404).json({ message: 'This report is unavailable or not ready yet.' })
  const filePath = path.join(uploadDirectory, report.storageName)
  if (!existsSync(filePath)) return res.status(404).json({ message: 'The report file is unavailable. Please contact the laboratory.' })
  res.setHeader('Content-Type', 'application/pdf')
  res.download(filePath, report.originalName)
})

router.post('/contact', validate(contactSchema), async (req, res) => {
  await ContactMessage.create(req.body)
  res.status(201).json({ message: 'Thank you. Your message has been received.' })
})

router.get('/admin/overview', ...adminOnly, async (req, res) => {
  const start = new Date()
  start.setHours(0, 0, 0, 0)
  const [patients, appointments, todayAppointments, pendingReports, completedReports, newMessages, revenue, monthly] = await Promise.all([
    Patient.countDocuments(),
    Appointment.countDocuments(),
    Appointment.countDocuments({ date: { $gte: start }, status: { $ne: 'cancelled' } }),
    Report.countDocuments({ status: { $in: ['pending', 'processing'] } }),
    Report.countDocuments({ status: 'ready' }),
    ContactMessage.countDocuments({ status: 'new' }),
    Appointment.aggregate([
      { $match: { status: { $in: ['confirmed', 'completed'] } } },
      { $lookup: { from: 'tests', localField: 'test', foreignField: '_id', as: 'testInfo' } },
      { $unwind: '$testInfo' },
      { $group: { _id: null, total: { $sum: '$testInfo.price' } } },
    ]),
    Appointment.aggregate([{ $match: { createdAt: { $gte: new Date(Date.now() - 180 * 86400000) }, status: { $ne: 'cancelled' } } }, { $group: { _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } }, count: { $sum: 1 } } }, { $sort: { _id: 1 } }]),
  ])
  res.json({ patients, appointments, todayAppointments, pendingReports, completedReports, newMessages, revenue: revenue[0]?.total || 0, monthly })
})

router.patch('/admin/profile', ...adminOnly, async (req, res) => {
  const parsed = z.object({ name: z.string().trim().min(2).max(100), phone: phoneSchema }).safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ message: parsed.error.issues[0]?.message || 'Enter a valid administrator profile.' })
  const user = await User.findByIdAndUpdate(req.user._id, parsed.data, { new: true, runValidators: true })
  res.json({ user: publicUser(user) })
})

router.get('/admin/content', ...adminOnly, async (req, res) => {
  const content = await SiteContent.findOneAndUpdate(
    { key: 'main' },
    { $setOnInsert: { key: 'main' } },
    { new: true, upsert: true, setDefaultsOnInsert: true },
  ).select('-_id -key -__v')
  res.json({ content })
})

router.patch('/admin/content', ...adminOnly, async (req, res) => {
  const schema = z.object({
    laboratoryName: z.string().trim().min(2).max(100),
    tagline: z.string().trim().min(2).max(160),
    phone: z.string().trim().min(8).max(30),
    email: emailSchema,
    address: z.string().trim().min(8).max(500),
    openingHours: z.string().trim().min(3).max(160),
    whatsappNumber: z.string().trim().regex(/^\d{8,20}$/, 'Enter the WhatsApp number in international digits only.'),
    mapQuery: z.string().trim().min(2).max(200),
  })
  const parsed = schema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ message: parsed.error.issues[0]?.message || 'Check the website contact details.' })
  const content = await SiteContent.findOneAndUpdate(
    { key: 'main' },
    { $set: parsed.data, $setOnInsert: { key: 'main' } },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true },
  ).select('-_id -key -__v')
  res.json({ content })
})

router.get('/admin/patients', ...adminOnly, async (req, res) => {
  const { page, limit } = pagination(req)
  const search = String(req.query.search || '').slice(0, 100)
  const literalSearch = escapeRegex(search)
  const userIds = search ? (await User.find({ role: 'patient', $or: [{ name: { $regex: literalSearch, $options: 'i' } }, { email: { $regex: literalSearch, $options: 'i' } }, { phone: { $regex: literalSearch, $options: 'i' } }] }).select('_id')).map(item => item._id) : null
  const filter = userIds ? { user: { $in: userIds } } : {}
  const [patients, total] = await Promise.all([
    Patient.find(filter).populate('user', 'name email phone active createdAt').sort({ createdAt: req.query.sort === 'oldest' ? 1 : -1 }).skip((page - 1) * limit).limit(limit),
    Patient.countDocuments(filter),
  ])
  res.json({ patients, page, pages: Math.ceil(total / limit), total })
})

const adminCreatePatientSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: emailSchema,
  phone: phoneSchema,
  age: z.preprocess(value => value === '' || value === null || value === undefined ? undefined : value, z.coerce.number().int().min(0).max(120).optional()),
  gender: z.enum(['', 'Female', 'Male', 'Other', 'Prefer not to say']).optional().transform(value => value || undefined),
  address: z.string().trim().max(500).default(''),
})

router.post('/admin/patients', ...adminOnly, validate(adminCreatePatientSchema), async (req, res) => {
  const { name, email, phone, age, gender, address } = req.body
  const existing = await User.findOne({ email })
  if (existing) return res.status(409).json({ message: 'An account with this email already exists.' })
  const passwordHash = await bcrypt.hash(randomUUID(), 12)
  const user = await User.create({ name, email, phone, password: passwordHash, role: 'patient' })
  const patient = await Patient.create({ user: user._id, age, gender, address })
  const populated = await Patient.findById(patient._id).populate('user', 'name email phone active createdAt')
  res.status(201).json({ patient: populated })
})

router.patch('/admin/patients/:id', ...adminOnly, async (req, res) => {
  const parsed = z.object({ active: z.boolean() }).safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ message: 'Provide a valid account status.' })
  const patient = await Patient.findById(req.params.id)
  if (!patient) return res.status(404).json({ message: 'Patient not found.' })
  await User.findByIdAndUpdate(patient.user, { active: parsed.data.active })
  res.json({ message: 'Patient account updated.' })
})

router.get('/admin/appointments', ...adminOnly, async (req, res) => {
  const { page, limit } = pagination(req)
  const filter = {}
  if (['pending', 'confirmed', 'completed', 'cancelled'].includes(req.query.status)) filter.status = req.query.status
  const search = String(req.query.search || '').slice(0, 100)
  if (search) {
    const literalSearch = escapeRegex(search)
    filter.$or = [{ bookingId: { $regex: literalSearch, $options: 'i' } }, { patientName: { $regex: literalSearch, $options: 'i' } }, { phone: { $regex: literalSearch, $options: 'i' } }]
  }
  const [appointments, total] = await Promise.all([
    Appointment.find(filter).populate('test', 'name price').populate('patient', 'email').sort({ date: req.query.sort === 'oldest' ? 1 : -1 }).skip((page - 1) * limit).limit(limit),
    Appointment.countDocuments(filter),
  ])
  res.json({ appointments, page, pages: Math.ceil(total / limit), total })
})

router.patch('/admin/appointments/:id', ...adminOnly, async (req, res) => {
  const parsed = z.object({ status: z.enum(['pending', 'confirmed', 'completed', 'cancelled']) }).safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ message: 'Choose a valid appointment status.' })
  const appointment = await Appointment.findByIdAndUpdate(req.params.id, { status: parsed.data.status }, { new: true, runValidators: true })
  if (!appointment) return res.status(404).json({ message: 'Appointment not found.' })
  res.json({ appointment })
})

router.get('/admin/tests', ...adminOnly, async (req, res) => {
  const tests = await Test.find().sort({ name: 1 })
  res.json({ tests })
})

router.post('/admin/tests', ...adminOnly, validate(testSchema), async (req, res) => {
  res.status(201).json({ test: await Test.create(req.body) })
})

router.patch('/admin/tests/:id', ...adminOnly, async (req, res) => {
  const parsed = testSchema.partial().safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ message: parsed.error.issues[0].message })
  const test = await Test.findByIdAndUpdate(req.params.id, parsed.data, { new: true, runValidators: true })
  if (!test) return res.status(404).json({ message: 'Test not found.' })
  res.json({ test })
})

router.delete('/admin/tests/:id', ...adminOnly, async (req, res) => {
  const test = await Test.findById(req.params.id)
  if (!test) return res.status(404).json({ message: 'Test not found.' })
  const inUse = await Appointment.exists({ test: test._id })
  if (inUse) {
    test.active = false
    await test.save()
    return res.json({ message: 'Test is used by existing appointments and has been archived.' })
  }
  await test.deleteOne()
  res.json({ message: 'Test deleted.' })
})

router.get('/admin/reports', ...adminOnly, async (req, res) => {
  const reports = await Report.find().populate('patient', 'name email phone').populate('test', 'name').populate('appointment', 'bookingId date').sort({ createdAt: -1 }).select('-storageName')
  res.json({ reports })
})

router.post('/admin/reports', ...adminOnly, upload.single('file'), async (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'Select a PDF report to upload.' })
  if (req.file.buffer.subarray(0, 5).toString() !== '%PDF-') return res.status(400).json({ message: 'The uploaded file is not a valid PDF.' })
  const content = parseReportContent(req.body.content)
  if (content.error) return res.status(400).json({ message: content.error })
  const parsed = z.object({
    patient: z.string().regex(/^[a-f\d]{24}$/i),
    test: z.string().regex(/^[a-f\d]{24}$/i),
    appointment: z.string().regex(/^[a-f\d]{24}$/i).optional().or(z.literal('')),
  }).safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ message: 'Choose a valid patient and test.' })
  const patient = await Patient.findOne({ user: parsed.data.patient })
  const test = await Test.findById(parsed.data.test)
  if (!patient || !test) return res.status(404).json({ message: 'Patient or test not found.' })
  let appointment = null
  if (parsed.data.appointment) {
    appointment = await Appointment.findOne({ _id: parsed.data.appointment, patient: patient.user, test: test._id })
    if (!appointment) return res.status(400).json({ message: 'The appointment must belong to this patient and test.' })
  }
  const storageName = `${randomUUID()}.pdf`
  const filePath = path.join(uploadDirectory, storageName)
  await mkdir(uploadDirectory, { recursive: true })
  await writeFile(filePath, req.file.buffer, { flag: 'wx' })
  try {
    const report = await Report.create({
      patient: patient.user, appointment: appointment?._id || null, test: test._id,
      originalName: path.basename(req.file.originalname).slice(0, 180), storageName,
      content: content.data, uploadedBy: req.user._id, status: 'ready',
    })
    res.status(201).json({ report: await report.populate([{ path: 'patient', select: 'name email' }, { path: 'test', select: 'name' }]) })
  } catch (error) {
    await unlink(filePath).catch(() => { })
    throw error
  }
})

router.put('/admin/reports/:id', ...adminOnly, upload.single('file'), async (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'Generate the updated PDF before saving this report.' })
  if (req.file.buffer.subarray(0, 5).toString() !== '%PDF-') return res.status(400).json({ message: 'The uploaded file is not a valid PDF.' })
  const content = parseReportContent(req.body.content)
  if (content.error || !content.data) return res.status(400).json({ message: content.error || 'Report details are required.' })
  const report = await Report.findById(req.params.id)
  if (!report) return res.status(404).json({ message: 'Report not found.' })

  const storageName = `${randomUUID()}.pdf`
  const filePath = path.join(uploadDirectory, storageName)
  await mkdir(uploadDirectory, { recursive: true })
  await writeFile(filePath, req.file.buffer, { flag: 'wx' })
  const previousStorageName = report.storageName
  report.storageName = storageName
  report.originalName = path.basename(req.file.originalname).slice(0, 180)
  report.content = content.data
  report.status = 'ready'
  try {
    await report.save()
  } catch (error) {
    await unlink(filePath).catch(() => { })
    throw error
  }
  await unlink(path.join(uploadDirectory, previousStorageName)).catch(error => {
    if (error.code !== 'ENOENT') console.error('Unable to remove the replaced report file:', error.message)
  })
  res.json({ report: await report.populate([{ path: 'patient', select: 'name email' }, { path: 'test', select: 'name' }]) })
})

router.patch('/admin/reports/:id', ...adminOnly, async (req, res) => {
  const parsed = z.object({ status: z.enum(['pending', 'processing', 'ready']) }).safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ message: 'Choose a valid report status.' })
  const report = await Report.findByIdAndUpdate(req.params.id, { status: parsed.data.status }, { new: true, runValidators: true }).select('-storageName')
  if (!report) return res.status(404).json({ message: 'Report not found.' })
  res.json({ report })
})

router.get('/admin/reports/:id/download', ...adminOnly, async (req, res) => {
  const report = await Report.findById(req.params.id)
  if (!report) return res.status(404).json({ message: 'Report not found.' })
  const filePath = path.join(uploadDirectory, report.storageName)
  if (!existsSync(filePath)) return res.status(404).json({ message: 'The report file is unavailable.' })
  res.setHeader('Content-Type', 'application/pdf')
  res.download(filePath, report.originalName)
})

router.get('/admin/contacts', ...adminOnly, async (req, res) => {
  const messages = await ContactMessage.find().sort({ createdAt: -1 }).limit(200)
  res.json({ messages })
})

router.patch('/admin/contacts/:id', ...adminOnly, async (req, res) => {
  const parsed = z.object({ status: z.enum(['new', 'read', 'resolved']) }).safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ message: 'Choose a valid message status.' })
  const message = await ContactMessage.findByIdAndUpdate(req.params.id, { status: parsed.data.status }, { new: true })
  if (!message) return res.status(404).json({ message: 'Message not found.' })
  res.json({ message })
})

router.get('/admin/users', ...adminOnly, async (req, res) => {
  const users = await User.find({ role: 'patient' }).select('name email phone active').sort({ name: 1 }).limit(500).lean()
  const profiles = await Patient.find({ user: { $in: users.map(user => user._id) } }).select('user age gender address').lean()
  const profilesByUser = new Map(profiles.map(profile => [profile.user.toString(), profile]))
  res.json({ users: users.map(user => ({ ...user, profile: profilesByUser.get(user._id.toString()) || null })) })
})

router.get('/admin/export', ...adminOnly, async (req, res) => {
  const [appointments, tests] = await Promise.all([
    Appointment.find().populate('test', 'name price').sort({ createdAt: -1 }).limit(5000).lean(),
    Test.find().select('name price active').lean(),
  ])
  res.json({ appointments: appointments.map(({ bookingId, patientName, date, status, collectionType, test }) => ({ bookingId, patientName, date, status, collectionType, test })), tests })
})

export default router
