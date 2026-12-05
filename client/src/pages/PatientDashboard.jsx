import { useEffect, useState } from 'react'
import { Activity, CalendarDays, CheckCircle2, Clock3, Download, FileText, UserRound } from 'lucide-react'
import api from '../services/api'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../components/Toast'

const dateLabel = value => new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
const statusClass = status => `status status-${status}`

export default function PatientDashboard() {
  const { user, setUser } = useAuth()
  const notify = useToast()
  const [appointments, setAppointments] = useState([])
  const [appointmentTotal, setAppointmentTotal] = useState(0)
  const [upcomingTotal, setUpcomingTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [pages, setPages] = useState(1)
  const [reports, setReports] = useState([])
  const [tab, setTab] = useState('appointments')
  const [loading, setLoading] = useState(true)
  const [downloading, setDownloading] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [profile, setProfile] = useState({ name: user.name, phone: user.phone, age: '', gender: 'Prefer not to say', address: '' })
  const load = async (targetPage = page) => {
    setLoading(true); setError('')
    try {
      const [appointmentsRes, reportsRes, meRes] = await Promise.all([api.get('/appointments/mine', { params: { page: targetPage, limit: 10 } }), api.get('/reports/mine'), api.get('/auth/me')])
      setAppointments(appointmentsRes.data.appointments)
      setAppointmentTotal(appointmentsRes.data.total)
      setUpcomingTotal(appointmentsRes.data.upcoming)
      setPages(appointmentsRes.data.pages || 1)
      setReports(reportsRes.data.reports)
      const current = meRes.data.user
      setUser(current)
      setProfile({ name: current.name, phone: current.phone, age: current.profile?.age ?? '', gender: current.profile?.gender || 'Prefer not to say', address: current.profile?.address || '' })
    } catch (e) { setError(e.message) } finally { setLoading(false) }
  }
  useEffect(() => { load(1) }, [])
  const downloadReport = async report => {
    setDownloading(report._id)
    try {
      const { data } = await api.get(`/reports/${report._id}/download`, { responseType: 'blob' })
      const url = URL.createObjectURL(data)
      const anchor = document.createElement('a')
      anchor.href = url; anchor.download = report.originalName || `${report.test?.name || 'report'}.pdf`
      document.body.appendChild(anchor); anchor.click(); anchor.remove(); URL.revokeObjectURL(url)
    } catch (e) { notify(e.message, 'error') } finally { setDownloading('') }
  }
  const saveProfile = async event => {
    event.preventDefault(); setSaving(true); setError('')
    try {
      const { data } = await api.patch('/auth/profile', { ...profile, age: Number(profile.age) })
      setUser(data.user); notify('Your profile has been updated.')
    } catch (e) { setError(e.message) } finally { setSaving(false) }
  }
  return <section className="page-section dashboard-page"><div className="container"><div className="dashboard-welcome"><div><span className="eyebrow">PATIENT PORTAL</span><h1>Good to see you, {user.name.split(' ')[0]}.</h1><p>Your appointments and reports, all in one place.</p></div><div className="dashboard-avatar">{user.name.split(' ').map(part => part[0]).slice(0, 2).join('').toUpperCase()}</div></div>
    <div className="dashboard-summary"><div><span className="summary-icon"><CalendarDays size={18} /></span><span><strong>{upcomingTotal}</strong><small>Upcoming appointments</small></span></div><div><span className="summary-icon summary-teal"><FileText size={18} /></span><span><strong>{reports.filter(r => r.status === 'ready').length}</strong><small>Reports ready</small></span></div><div><span className="summary-icon summary-purple"><Activity size={18} /></span><span><strong>{appointmentTotal}</strong><small>Total bookings</small></span></div></div>
    {error && <div className="alert alert-error" role="alert">{error}</div>}
    <div className="dashboard-tabs" role="tablist"><button className={tab === 'appointments' ? 'active' : ''} onClick={() => setTab('appointments')} role="tab">Appointments <span>{appointments.length}</span></button><button className={tab === 'reports' ? 'active' : ''} onClick={() => setTab('reports')} role="tab">My reports <span>{reports.length}</span></button><button className={tab === 'profile' ? 'active' : ''} onClick={() => setTab('profile')} role="tab">My profile</button></div>
    {loading ? <div className="empty-panel"><span className="spinner" />Loading your dashboard…</div> : tab === 'appointments' ? <div className="dashboard-content"><div className="content-heading"><div><h2>Your appointments</h2><p>Track your test bookings and appointment status.</p></div></div>{appointments.length ? <div className="appointment-list">{appointments.map(item => <article className="appointment-item" key={item._id}><span className="appointment-date"><strong>{new Date(item.date).toLocaleDateString('en-IN', { day: '2-digit' })}</strong><small>{new Date(item.date).toLocaleDateString('en-IN', { month: 'short' })}</small></span><div className="appointment-details"><strong>{item.test?.name || 'Diagnostic test'}</strong><span>Booking {item.bookingId} · {item.timeSlot}</span><small>{item.collectionType === 'home' ? 'Home collection' : 'Laboratory visit'}</small></div><span className={statusClass(item.status)}>{item.status}</span></article>)}</div> : <div className="empty-panel"><CalendarDays size={25} /><strong>No appointments yet</strong><span>Your upcoming and previous bookings will appear here.</span><a className="text-link" href="/tests">Explore available tests</a></div>}</div> : tab === 'reports' ? <div className="dashboard-content"><div className="content-heading"><div><h2>Your test reports</h2><p>Private and secure—only you can access your reports.</p></div></div>{reports.length ? <div className="report-list">{reports.map(report => <article className="report-item" key={report._id}><span className="report-icon"><FileText size={20} /></span><div className="report-details"><strong>{report.test?.name || 'Diagnostic report'}</strong><span>{report.appointment?.bookingId ? `Booking ${report.appointment.bookingId} · ` : ''}Uploaded {dateLabel(report.createdAt)}</span></div><span className={statusClass(report.status)}>{report.status === 'ready' ? 'Ready' : report.status}</span>{report.status === 'ready' ? <button className="button button-outline button-small" disabled={downloading === report._id} onClick={() => downloadReport(report)}>{downloading === report._id ? <span className="spinner" /> : <Download size={15} />} Download</button> : <span className="report-wait"><Clock3 size={15} /> In progress</span>}</article>)}</div> : <div className="empty-panel"><FileText size={25} /><strong>No reports available yet</strong><span>When your reports are ready, they will appear securely here.</span></div>}</div> : <div className="dashboard-content profile-panel"><div className="content-heading"><div><h2>Your profile</h2><p>Keep your contact details up to date.</p></div></div><form onSubmit={saveProfile} className="form-stack profile-form"><div className="form-row"><label>Full name<input value={profile.name} onChange={e => setProfile({ ...profile, name: e.target.value })} required minLength="2" maxLength="100" /></label><label>Mobile number<input value={profile.phone} onChange={e => setProfile({ ...profile, phone: e.target.value })} required type="tel" pattern="[+]?[0-9\s()-]{8,18}" /></label></div><label>Email address<input value={user.email} disabled /></label><div className="form-row"><label>Age<input type="number" min="0" max="120" required value={profile.age} onChange={e => setProfile({ ...profile, age: e.target.value })} /></label><label>Gender<select value={profile.gender} onChange={e => setProfile({ ...profile, gender: e.target.value })}><option>Female</option><option>Male</option><option>Other</option><option>Prefer not to say</option></select></label></div><label>Home address<textarea rows="3" maxLength="500" value={profile.address} onChange={e => setProfile({ ...profile, address: e.target.value })} /></label><button className="button button-primary" disabled={saving}>{saving ? 'Saving…' : <><UserRound size={16} /> Save changes</>}</button></form></div>}
    {tab === 'appointments' && !loading && pages > 1 && <div className="table-pagination"><span>Page {page} of {pages}</span><div><button className="button button-outline button-small" disabled={page <= 1} onClick={() => { setPage(page - 1); load(page - 1) }}>Previous</button><button className="button button-outline button-small" disabled={page >= pages} onClick={() => { setPage(page + 1); load(page + 1) }}>Next</button></div></div>}
  </div></section>
}
