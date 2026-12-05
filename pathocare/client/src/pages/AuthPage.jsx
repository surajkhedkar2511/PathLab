import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { ArrowLeft, ArrowRight, Activity, Eye, EyeOff, ShieldCheck } from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import api from '../services/api'

export default function AuthPage({ register = false }) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const { setUser } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const { register: field, handleSubmit, formState: { errors } } = useForm()

  const submit = async values => {
    setBusy(true); setError('')
    try {
      const { data } = await api.post(register ? '/auth/register' : '/auth/login', values)
      setUser(data.user)
      const destination = location.state?.from?.pathname || (data.user.role === 'admin' ? '/admin' : '/dashboard')
      navigate(destination, { replace: true })
    } catch (e) { setError(e.message) } finally { setBusy(false) }
  }

  return <section className="auth-page"><div className="container auth-layout"><div className="auth-aside"><Link to="/" className="back-link"><ArrowLeft size={16} /> Back to PathoCare</Link><span className="auth-symbol"><Activity size={27} /></span><span className="eyebrow">YOUR HEALTH, IN GOOD HANDS</span><h1>{register ? 'A simpler way to manage your care.' : 'Welcome back to PathoCare.'}</h1><p>{register ? 'Create your secure patient account to book appointments and access reports in one place.' : 'Sign in to manage your bookings and securely access your available reports.'}</p><div className="auth-assurance"><ShieldCheck size={18} /><span>Your personal health information is protected.</span></div></div><div className="auth-card"><span className="eyebrow">{register ? 'PATIENT REGISTRATION' : 'PATIENT & ADMIN LOGIN'}</span><h2>{register ? 'Create your account' : 'Sign in to your account'}</h2><p className="auth-intro">{register ? 'A few details are all we need to get started.' : 'Enter your email and password to continue.'}</p>{error && <div className="alert alert-error" role="alert">{error}</div>}<form onSubmit={handleSubmit(submit)} className="form-stack">
    {register && <label>Full name<input {...field('name', { required: 'Please enter your full name.', minLength: { value: 2, message: 'Please enter at least 2 characters.' }, maxLength: 100 })} placeholder="Your full name" autoComplete="name" />{errors.name && <small className="field-error">{errors.name.message}</small>}</label>}
    <label>Email address<input {...field('email', { required: 'Please enter your email.', pattern: { value: /^\S+@\S+\.\S+$/, message: 'Enter a valid email address.' } })} type="email" placeholder="you@example.com" autoComplete="email" />{errors.email && <small className="field-error">{errors.email.message}</small>}</label>
    {register && <label>Mobile number<input {...field('phone', { required: 'Please enter your mobile number.', pattern: { value: /^[+]?[\d\s()-]{8,18}$/, message: 'Enter a valid mobile number.' } })} type="tel" placeholder="+91 98765 43210" autoComplete="tel" />{errors.phone && <small className="field-error">{errors.phone.message}</small>}</label>}
    {register && <div className="form-row"><label>Age<input {...field('age', { required: 'Please enter your age.', valueAsNumber: true, min: { value: 0, message: 'Enter a valid age.' }, max: { value: 120, message: 'Enter a valid age.' } })} type="number" placeholder="Age" />{errors.age && <small className="field-error">{errors.age.message}</small>}</label><label>Gender<select {...field('gender', { required: true })}><option value="">Select</option><option>Female</option><option>Male</option><option>Other</option><option>Prefer not to say</option></select>{errors.gender && <small className="field-error">Please choose a gender.</small>}</label></div>}
    <label>Password<div className="password-input-wrap"><input {...field('password', { required: 'Please enter your password.', minLength: register ? { value: 10, message: 'Use at least 10 characters.' } : undefined, maxLength: { value: 128, message: 'Password is too long.' } })} type={showPassword ? 'text' : 'password'} placeholder={register ? 'At least 10 characters' : 'Your password'} autoComplete={register ? 'new-password' : 'current-password'} /><button type="button" className="password-toggle" onClick={() => setShowPassword(value => !value)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? <EyeOff size={16} /> : <Eye size={16} />}</button></div>{errors.password && <small className="field-error">{errors.password.message}</small>}</label>
    <button className="button button-primary button-full" disabled={busy}>{busy ? <><span className="spinner spinner-white" /> Please wait…</> : <>{register ? 'Create patient account' : 'Sign in'} <ArrowRight size={17} /></>}</button></form><div className="auth-switch">{register ? <>Already have an account? <Link to="/login">Sign in</Link></> : <>New to PathoCare? <Link to="/register">Create a patient account</Link></>}</div><p className="auth-privacy"><ShieldCheck size={14} /> Your account information is kept private.</p></div></div></section>
}
