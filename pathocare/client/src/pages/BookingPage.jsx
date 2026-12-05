import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { ArrowRight, CalendarCheck, CheckCircle2, Home, MapPin } from 'lucide-react'
import { Link } from 'react-router-dom'
import api from '../services/api'
import { useAuth } from '../context/AuthContext'

const slots = ['07:00 - 09:00', '09:00 - 11:00', '11:00 - 13:00', '13:00 - 15:00', '15:00 - 17:00']
const today = new Date().toISOString().slice(0, 10)

export default function BookingPage() {
  const { user } = useAuth()
  const [tests, setTests] = useState([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [confirmed, setConfirmed] = useState(null)
  const { register, handleSubmit, watch, formState: { errors } } = useForm({ defaultValues: { patientName: user?.name || '', email: user?.email || '', phone: user?.phone || '', collectionType: 'lab' } })
  const collectionType = watch('collectionType')
  useEffect(() => { api.get('/tests').then(({ data }) => setTests(data.tests)).catch(e => setError(e.message)).finally(() => setLoading(false)) }, [])

  const submit = async values => {
    setBusy(true); setError('')
    try {
      const { data } = await api.post('/appointments', values)
      setConfirmed(data.appointment)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (e) { setError(e.message) } finally { setBusy(false) }
  }
  if (confirmed) return <section className="page-section"><div className="container"><div className="success-card"><span className="success-icon"><CheckCircle2 size={32} /></span><span className="eyebrow">BOOKING RECEIVED</span><h1>We’ll take it from here.</h1><p>Your appointment request has been saved. Our team will confirm your collection details with you.</p><div className="booking-reference"><span>Booking reference</span><strong>{confirmed.bookingId}</strong></div><div className="success-details"><span><CalendarCheck size={17} /> {new Date(confirmed.date).toLocaleDateString('en-IN', { dateStyle: 'long' })} · {confirmed.timeSlot}</span><span>{confirmed.test?.name}</span><span>{confirmed.collectionType === 'home' ? 'Home collection' : 'Laboratory visit'}</span></div><div className="success-actions"><Link className="button button-primary" to="/dashboard">Go to my dashboard <ArrowRight size={16} /></Link><button className="button button-outline" onClick={() => setConfirmed(null)}>Book another test</button></div></div></div></section>
  return <section className="page-section"><div className="container booking-layout"><div className="booking-intro"><span className="eyebrow">APPOINTMENT BOOKING</span><h1>A few details, then we’ll take it from here.</h1><p>Choose your test and a convenient time. We’ll confirm your appointment with you.</p><div className="booking-steps"><div><span>1</span><p><strong>Choose your test</strong><small>Check the preparation instructions.</small></p></div><div><span>2</span><p><strong>Pick a time</strong><small>Choose a lab visit or home collection.</small></p></div><div><span>3</span><p><strong>We’ll be in touch</strong><small>We’ll confirm your booking details.</small></p></div></div></div><div className="booking-form-card"><h2>Appointment details</h2><p className="form-subtitle">Fields marked with * are required.</p>{error && <div className="alert alert-error" role="alert">{error}</div>}{loading ? <div className="empty-panel"><span className="spinner" />Loading available tests…</div> : tests.length === 0 ? <div className="alert alert-info">No tests are currently available to book. Please check back soon.</div> : <form onSubmit={handleSubmit(submit)} className="form-stack">
    <label>Select a diagnostic test *<select {...register('test', { required: 'Please select a test.' })}><option value="">Choose a test</option>{tests.map(test => <option value={test._id} key={test._id}>{test.name} — ₹{test.price.toLocaleString('en-IN')}</option>)}</select>{errors.test && <small className="field-error">{errors.test.message}</small>}</label>
    <div className="form-row"><label>Patient full name *<input {...register('patientName', { required: 'Please enter the patient name.', minLength: { value: 2, message: 'Enter at least 2 characters.' }, maxLength: 100 })} />{errors.patientName && <small className="field-error">{errors.patientName.message}</small>}</label><label>Mobile number *<input {...register('phone', { required: 'Please enter a mobile number.', pattern: { value: /^[+]?[\d\s()-]{8,18}$/, message: 'Enter a valid mobile number.' } })} type="tel" />{errors.phone && <small className="field-error">{errors.phone.message}</small>}</label></div>
    <div className="form-row"><label>Email address *<input {...register('email', { required: 'Please enter an email.', pattern: { value: /^\S+@\S+\.\S+$/, message: 'Enter a valid email.' } })} type="email" />{errors.email && <small className="field-error">{errors.email.message}</small>}</label><label>Age *<input {...register('age', { required: 'Please enter age.', valueAsNumber: true, min: { value: 0, message: 'Enter a valid age.' }, max: { value: 120, message: 'Enter a valid age.' } })} type="number" min="0" max="120" />{errors.age && <small className="field-error">{errors.age.message}</small>}</label></div>
    <label>Gender *<select {...register('gender', { required: 'Please select a gender.' })}><option value="">Select gender</option><option>Female</option><option>Male</option><option>Other</option><option>Prefer not to say</option></select>{errors.gender && <small className="field-error">{errors.gender.message}</small>}</label>
    <div className="form-row"><label>Appointment date *<input {...register('date', { required: 'Choose a date.', validate: value => value >= today || 'Choose today or a future date.' })} type="date" min={today} />{errors.date && <small className="field-error">{errors.date.message}</small>}</label><label>Preferred time *<select {...register('timeSlot', { required: 'Choose a time slot.' })}><option value="">Select a time</option>{slots.map(slot => <option key={slot}>{slot}</option>)}</select>{errors.timeSlot && <small className="field-error">{errors.timeSlot.message}</small>}</label></div>
    <fieldset className="collection-choice"><legend>How would you like to provide your sample? *</legend><label className={`choice-card ${collectionType === 'lab' ? 'selected' : ''}`}><input {...register('collectionType')} value="lab" type="radio" /><MapPin size={19} /><span><strong>Visit our lab</strong><small>Convenient laboratory appointment</small></span></label><label className={`choice-card ${collectionType === 'home' ? 'selected' : ''}`}><input {...register('collectionType')} value="home" type="radio" /><Home size={19} /><span><strong>Home collection</strong><small>We’ll collect your sample at home</small></span></label></fieldset>
    {collectionType === 'home' && <label>Complete collection address *<textarea {...register('address', { required: collectionType === 'home' ? 'Please provide your collection address.' : false, minLength: { value: 8, message: 'Please enter a complete address.' }, maxLength: 500 })} rows="3" placeholder="Flat, building, street, locality, city and PIN code" />{errors.address && <small className="field-error">{errors.address.message}</small>}</label>}
    <label>Additional instructions <textarea {...register('instructions', { maxLength: { value: 1000, message: 'Please keep instructions under 1000 characters.' } })} rows="3" placeholder="Anything you would like our team to know?" />{errors.instructions && <small className="field-error">{errors.instructions.message}</small>}</label>
    <button className="button button-primary button-full" disabled={busy}>{busy ? <><span className="spinner spinner-white" /> Saving your appointment…</> : <>Request appointment <ArrowRight size={16} /></>}</button><p className="form-privacy">Your booking details are visible only to you and authorized laboratory staff.</p>
  </form>}</div></div></section>
}
