import { useEffect, useRef, useState } from 'react'
import { Activity, CalendarDays, CheckCircle2, Clock3, FileText, FlaskConical, Mail, Search, ShieldCheck, Users, X } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Link } from 'react-router-dom'
import api from '../services/api'
import { useToast } from '../components/Toast'
import AdminReportManager from '../components/AdminReportManager'

const initialTest = { name: '', description: '', price: '', preparation: '', sampleType: '', turnaround: '', category: '' }
const initialPatient = { name: '', email: '', phone: '', age: '', gender: '', address: '' }
const sections = [
  ['overview', 'Overview', Activity], ['appointments', 'Appointments', CalendarDays],
  ['tests', 'Tests & prices', FlaskConical], ['reports', 'Reports', FileText],
  ['patients', 'Patients', Users], ['messages', 'Messages', Mail],
]
const Status = ({ children }) => <span className={`status status-${String(children).toLowerCase()}`}>{children}</span>

export default function AdminDashboard() {
  const [section, setSection] = useState('overview')
  const [overview, setOverview] = useState(null)
  const [appointments, setAppointments] = useState([])
  const [tests, setTests] = useState([])
  const [patients, setPatients] = useState([])
  const [reports, setReports] = useState([])
  const [messages, setMessages] = useState([])
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const statusFilterRef = useRef(statusFilter)
  const [sortOrder, setSortOrder] = useState('newest')
  const [page, setPage] = useState(1)
  const [pages, setPages] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [testDraft, setTestDraft] = useState(null)
  const [patientDraft, setPatientDraft] = useState(null)
  const [saving, setSaving] = useState(false)
  const notify = useToast()
  statusFilterRef.current = statusFilter

  const loadSection = async (target = section, targetPage = page, targetSort = sortOrder) => {
    setLoading(true); setError('')
    try {
      if (target === 'overview') {
        const { data } = await api.get('/admin/overview')
        setOverview(data)
      } else if (target === 'appointments') {
        const { data } = await api.get('/admin/appointments', { params: { search, status: statusFilterRef.current || undefined, page: targetPage, limit: 20, sort: targetSort } })
        setAppointments(data.appointments)
        setPages(data.pages || 1)
      } else if (target === 'tests') {
        const { data } = await api.get('/admin/tests')
        setTests(data.tests)
      } else if (target === 'patients') {
        const { data } = await api.get('/admin/patients', { params: { search, page: targetPage, limit: 20, sort: targetSort } })
        setPatients(data.patients)
        setPages(data.pages || 1)
      } else if (target === 'reports') {
        const [reportsRes, patientsRes, testsRes, appointmentsRes] = await Promise.all([
          api.get('/admin/reports'), api.get('/admin/users'), api.get('/admin/tests'), api.get('/admin/appointments', { params: { limit: 100 } }),
        ])
        setReports(reportsRes.data.reports); setPatients(patientsRes.data.users); setTests(testsRes.data.tests); setAppointments(appointmentsRes.data.appointments)
      } else if (target === 'messages') {
        const { data } = await api.get('/admin/contacts')
        setMessages(data.messages)
      }
    } catch (e) { setError(e.message) } finally { setLoading(false) }
  }
  useEffect(() => { setPage(1); setPages(1); loadSection(section, 1) }, [section])
  const searchSubmit = event => { event.preventDefault(); setPage(1); loadSection(section, 1) }
  const changePage = nextPage => { setPage(nextPage); loadSection(section, nextPage) }
  const changeSort = value => { setSortOrder(value); setPage(1); loadSection(section, 1, value) }
  const saveTest = async event => {
    event.preventDefault(); setSaving(true); setError('')
    const body = { ...testDraft, price: Number(testDraft.price) }
    try {
      if (testDraft._id) await api.patch(`/admin/tests/${testDraft._id}`, body)
      else await api.post('/admin/tests', body)
      setTestDraft(null); notify('Diagnostic test saved.'); await loadSection('tests')
    } catch (e) { setError(e.message) } finally { setSaving(false) }
  }
  const deleteTest = async test => {
    if (!window.confirm(`Remove "${test.name}" from the active test list?`)) return
    try { const { data } = await api.delete(`/admin/tests/${test._id}`); notify(data.message); await loadSection('tests') } catch (e) { notify(e.message, 'error') }
  }
  const updateAppointment = async (item, status) => {
    if (!window.confirm(`Change booking ${item.bookingId} to ${status}?`)) return
    try { await api.patch(`/admin/appointments/${item._id}`, { status }); notify('Appointment status updated.'); await loadSection('appointments') } catch (e) { notify(e.message, 'error') }
  }
  const togglePatient = async patient => {
    const account = patient.user
    const active = account.active === false
    if (!window.confirm(`${active ? 'Reactivate' : 'Deactivate'} ${account.name}’s patient account?`)) return
    try { await api.patch(`/admin/patients/${patient._id}`, { active }); notify('Patient account updated.'); await loadSection('patients') } catch (e) { notify(e.message, 'error') }
  }
  const savePatient = async event => {
    event.preventDefault(); setSaving(true); setError('')
    try {
      await api.post('/admin/patients', patientDraft)
      setPatientDraft(null)
      notify('Patient added.')
      await loadSection('patients', 1)
    } catch (e) { setError(e.message) } finally { setSaving(false) }
  }
  const updateMessage = async (message, status) => {
    try { await api.patch(`/admin/contacts/${message._id}`, { status }); notify('Message status updated.'); await loadSection('messages') } catch (e) { notify(e.message, 'error') }
  }
  const monthly = (overview?.monthly || []).map(item => ({ month: item._id, bookings: item.count }))
  const activeSection = sections.find(item => item[0] === section)

  const unreadCount = section === 'messages'
    ? messages.filter(message => message.status === 'new').length
    : (overview?.newMessages || 0)

  return <section className="page-section admin-page"><div className="container"><div className="admin-heading"><div><span className="eyebrow">PATHOCARE MANAGEMENT</span><h1>Laboratory dashboard</h1><p>Manage your bookings, tests, reports and patient support.</p></div><div className="admin-heading-actions"><div className="admin-shield"><ShieldCheck size={18} /> Secure administrator access</div><Link className="button button-outline button-small" to="/admin/settings">Website & profile settings</Link></div></div>
    <div className="admin-layout"><aside className="admin-sidebar" aria-label="Admin sections">{sections.map(([key, title, Icon]) => <button key={key} className={section === key ? 'active' : ''} onClick={() => { setSection(key); setSearch(''); setStatusFilter('') }}><Icon size={17} /> {title}{key === 'messages' && unreadCount > 0 && <span className="nav-count">{unreadCount}</span>}</button>)}</aside>
    <div className="admin-main"><div className="admin-section-heading"><div><h2>{activeSection?.[1]}</h2><p>{section === 'overview' ? 'A quick view of your laboratory activity.' : `Manage ${activeSection?.[1].toLowerCase()} and keep records up to date.`}</p></div>{['appointments', 'patients'].includes(section) && <form className="admin-search" onSubmit={searchSubmit}><Search size={16} /><input placeholder="Search..." value={search} onChange={event => setSearch(event.target.value)} /><button type="submit">Search</button></form>}</div>
    {error && <div className="alert alert-error" role="alert">{error}</div>}
    {section === 'appointments' && !loading && <HomeCollectionRequests appointments={appointments} />}
    {['appointments', 'patients'].includes(section) && <div className="admin-sort-control"><label htmlFor="admin-sort">Sort by</label><select id="admin-sort" value={sortOrder} onChange={event => changeSort(event.target.value)}><option value="newest">Most recent first</option><option value="oldest">Oldest first</option></select></div>}
    {loading ? <div className="empty-panel"><span className="spinner" />Loading management data…</div> : section === 'overview' ? <Overview data={overview} monthly={monthly} onSelect={(targetSection, nextStatus = '') => { setSearch(''); setStatusFilter(nextStatus); setSection(targetSection) }} /> : section === 'appointments' ? <div className="admin-table-wrap"><div className="table-filters"><span>{appointments.length} appointments</span><select value={statusFilter} onChange={event => { setStatusFilter(event.target.value); setTimeout(() => loadSection('appointments'), 0) }}><option value="">All statuses</option><option value="pending">Pending</option><option value="confirmed">Confirmed</option><option value="completed">Completed</option><option value="cancelled">Cancelled</option></select></div><table><thead><tr><th>Booking / patient</th><th>Test / date</th><th>Collection</th><th>Status</th><th>Update status</th></tr></thead><tbody>{appointments.map(item => <tr key={item._id}><td><strong>{item.bookingId}</strong><small>{item.patientName} · {item.phone}</small></td><td>{item.test?.name || '—'}<small>{new Date(item.date).toLocaleDateString('en-IN')} · {item.timeSlot}</small></td><td>{item.collectionType === 'home' ? 'Home collection' : 'Lab visit'}</td><td><Status>{item.status}</Status></td><td><select aria-label={`Set status for ${item.bookingId}`} value={item.status} onChange={event => updateAppointment(item, event.target.value)}><option>pending</option><option>confirmed</option><option>completed</option><option>cancelled</option></select></td></tr>)}</tbody></table>{appointments.length === 0 && <div className="empty-panel">No appointments match these filters.</div>}</div> : section === 'tests' ? <div className="admin-records"><div className="admin-records-toolbar"><span>{tests.length} tests in catalogue</span><button className="button button-primary button-small" onClick={() => setTestDraft({ ...initialTest })}>+ Add test</button></div>{testDraft && <form className="admin-editor" onSubmit={saveTest}><div className="editor-title"><h3>{testDraft._id ? 'Edit diagnostic test' : 'Add a diagnostic test'}</h3><button type="button" aria-label="Close editor" onClick={() => setTestDraft(null)}><X size={18} /></button></div><div className="form-row"><label>Test name<input value={testDraft.name} required minLength="2" maxLength="120" onChange={e => setTestDraft({ ...testDraft, name: e.target.value })} /></label><label>Price (INR)<input type="number" min="0" step="1" value={testDraft.price} required onChange={e => setTestDraft({ ...testDraft, price: e.target.value })} /></label></div><label>Description<textarea rows="2" required minLength="5" maxLength="1000" value={testDraft.description} onChange={e => setTestDraft({ ...testDraft, description: e.target.value })} /></label><div className="form-row"><label>Sample type<input required value={testDraft.sampleType} onChange={e => setTestDraft({ ...testDraft, sampleType: e.target.value })} /></label><label>Report turnaround<input required value={testDraft.turnaround} onChange={e => setTestDraft({ ...testDraft, turnaround: e.target.value })} /></label></div><div className="form-row"><label>Preparation<input value={testDraft.preparation} onChange={e => setTestDraft({ ...testDraft, preparation: e.target.value })} /></label><label>Category<input value={testDraft.category} onChange={e => setTestDraft({ ...testDraft, category: e.target.value })} /></label></div><div className="editor-actions"><button type="button" className="button button-outline" onClick={() => setTestDraft(null)}>Cancel</button><button className="button button-primary" disabled={saving}>{saving ? 'Saving…' : 'Save test'}</button></div></form>}<div className="test-admin-list">{tests.map(test => <article key={test._id}><span className="icon-tile"><FlaskConical size={18} /></span><div className="test-admin-info"><strong>{test.name}</strong><small>{test.category} · {test.sampleType} · {test.turnaround}</small></div><strong className="test-admin-price">₹{test.price.toLocaleString('en-IN')}</strong>{!test.active && <Status>archived</Status>}<button className="button button-outline button-small" onClick={() => setTestDraft({ ...test, price: String(test.price) })}>Edit</button><button className="button button-danger button-small" onClick={() => deleteTest(test)}>Remove</button></article>)}</div></div> : section === 'reports' ? <AdminReportManager reports={reports} patients={patients} tests={tests} appointments={appointments} onSaved={() => loadSection('reports')} /> : section === 'patients' ? <div className="admin-records"><div className="admin-records-toolbar"><span>{patients.length} patient profiles</span><button className="button button-primary button-small" onClick={() => setPatientDraft({ ...initialPatient })}>+ Add patient</button></div>{patientDraft && <form className="admin-editor" onSubmit={savePatient}><div className="editor-title"><h3>Add a patient</h3><button type="button" aria-label="Close patient editor" onClick={() => setPatientDraft(null)}><X size={18} /></button></div><div className="form-row"><label>Full name *<input value={patientDraft.name} required minLength="2" maxLength="100" onChange={e => setPatientDraft({ ...patientDraft, name: e.target.value })} /></label><label>Email *<input type="email" value={patientDraft.email} required onChange={e => setPatientDraft({ ...patientDraft, email: e.target.value })} /></label></div><div className="form-row"><label>Mobile number *<input type="tel" value={patientDraft.phone} required pattern="[+]?[0-9\s()-]{8,18}" onChange={e => setPatientDraft({ ...patientDraft, phone: e.target.value })} /></label><label>Age<input type="number" min="0" max="120" value={patientDraft.age} onChange={e => setPatientDraft({ ...patientDraft, age: e.target.value })} /></label></div><div className="form-row"><label>Gender<select value={patientDraft.gender} onChange={e => setPatientDraft({ ...patientDraft, gender: e.target.value })}><option value="">Not specified</option><option>Female</option><option>Male</option><option>Other</option><option>Prefer not to say</option></select></label><label>Address<input maxLength="500" value={patientDraft.address} onChange={e => setPatientDraft({ ...patientDraft, address: e.target.value })} /></label></div><div className="editor-actions"><button type="button" className="button button-outline" onClick={() => setPatientDraft(null)}>Cancel</button><button className="button button-primary" disabled={saving}>{saving ? 'Saving…' : 'Save patient'}</button></div></form>}<div className="admin-table-wrap"><table><thead><tr><th>Patient</th><th>Contact</th><th>Registered</th><th>Account</th><th>Action</th></tr></thead><tbody>{patients.map(item => <tr key={item._id}><td><strong>{item.user?.name}</strong><small>{item.user?.email}</small></td><td>{item.user?.phone}</td><td>{new Date(item.createdAt).toLocaleDateString('en-IN')}</td><td><Status>{item.user?.active === false ? 'inactive' : 'active'}</Status></td><td><button className="button button-outline button-small" onClick={() => togglePatient(item)}>{item.user?.active === false ? 'Reactivate' : 'Deactivate'}</button></td></tr>)}</tbody></table>{patients.length === 0 && <div className="empty-panel">No patient records found.</div>}</div></div> : <div className="message-list">{messages.map(message => <article className="message-item" key={message._id}><div className="message-head"><div><strong>{message.subject}</strong><small>{message.name} · {message.email}{message.phone ? ` · ${message.phone}` : ''} · {new Date(message.createdAt).toLocaleDateString('en-IN')}</small></div><select aria-label="Update message status" value={message.status} onChange={e => updateMessage(message, e.target.value)}><option>new</option><option>read</option><option>resolved</option></select></div><p>{message.message}</p></article>)}{messages.length === 0 && <div className="empty-panel"><Mail size={24} /><strong>No contact messages yet</strong></div>}</div>}
      {['appointments', 'patients'].includes(section) && pages > 1 && <div className="table-pagination"><span>Page {page} of {pages}</span><div><button className="button button-outline button-small" disabled={page <= 1 || loading} onClick={() => changePage(page - 1)}>Previous</button><button className="button button-outline button-small" disabled={page >= pages || loading} onClick={() => changePage(page + 1)}>Next</button></div></div>}
    </div></div>
  </div></section>
}

function HomeCollectionRequests({ appointments }) {
  const requests = appointments.filter(item => item.collectionType === 'home')
  return <section className="home-requests"><div className="home-requests-heading"><h3>Home collection requests</h3><span>{requests.length} in this view</span></div>{requests.length ? requests.map(request => <article key={request._id}><div className="home-request-main"><strong>{request.patientName}</strong><span>{request.bookingId} · {request.test?.name || 'Diagnostic test'}</span><small>{new Date(request.date).toLocaleDateString('en-IN')} · {request.timeSlot} · {request.phone}</small></div><div className="home-request-address"><strong>Collection address</strong><span>{request.address || 'No address provided'}</span>{request.instructions && <small>Instructions: {request.instructions}</small>}</div><Status>{request.status}</Status></article>) : <p>No home collection requests match the current search or filters.</p>}</section>
}

function Overview({ data, monthly, onSelect }) {
  if (!data) return <div className="empty-panel">Dashboard data is not available yet.</div>
  const cards = [
    ['Patients', data.patients, Users, 'Registered patient profiles', () => onSelect('patients')],
    ['Appointments', data.appointments, CalendarDays, 'All booking requests', () => onSelect('appointments')],
    ["Today’s appointments", data.todayAppointments, Clock3, 'Scheduled for today', () => onSelect('appointments')],
    ['Reports pending', data.pendingReports, FileText, 'Awaiting completion', () => onSelect('reports')],
    ['Reports completed', data.completedReports, CheckCircle2, 'Available to patients', () => onSelect('reports')],
    ['New messages', data.newMessages ?? 0, Mail, 'Unread patient inquiries', () => onSelect('messages')],
    ['Booking value estimate', `₹${Number(data.revenue).toLocaleString('en-IN')}`, Activity, 'Listed prices of confirmed bookings', () => onSelect('appointments', 'confirmed')],
  ]
  return <><div className="overview-cards">{cards.map(([label, value, Icon, note, handleClick]) => <button type="button" className="overview-card" key={label} onClick={handleClick}><span className="overview-icon"><Icon size={19} /></span><small>{label}</small><strong>{value}</strong><span>{note}</span></button>)}</div><div className="chart-card"><div><h3>Appointment activity</h3><p>Bookings created in the last six months</p></div>{monthly.length ? <div className="chart-area"><ResponsiveContainer width="100%" height="100%"><BarChart data={monthly} margin={{ top: 16, right: 12, left: -20, bottom: 0 }}><CartesianGrid stroke="#e9eff5" vertical={false} /><XAxis dataKey="month" tick={{ fontSize: 12, fill: '#77869a' }} axisLine={false} tickLine={false} /><YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#77869a' }} axisLine={false} tickLine={false} /><Tooltip /><Bar dataKey="bookings" name="Bookings" fill="#0877c9" radius={[5, 5, 0, 0]} maxBarSize={48} /></BarChart></ResponsiveContainer></div> : <div className="chart-empty">Appointment activity will appear here as bookings are received.</div>}</div></>
}
