import { useEffect, useState } from 'react'
import { ArrowLeft, Settings, ShieldCheck, UserRound } from 'lucide-react'
import { Link } from 'react-router-dom'
import api from '../services/api'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../components/Toast'

const emptyContent = { laboratoryName: '', tagline: '', phone: '', email: '', address: '', openingHours: '', whatsappNumber: '', mapQuery: '' }

export default function AdminSettingsPage() {
  const { user, setUser } = useAuth()
  const notify = useToast()
  const [content, setContent] = useState(emptyContent)
  const [profile, setProfile] = useState({ name: user.name, phone: user.phone })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => {
    Promise.all([api.get('/admin/content'), api.get('/auth/me')])
      .then(([contentResponse, userResponse]) => {
        setContent(contentResponse.data.content)
        setProfile({ name: userResponse.data.user.name, phone: userResponse.data.user.phone })
      })
      .catch(e => setError(e.message))
      .finally(() => setLoading(false))
  }, [])
  const saveContent = async event => {
    event.preventDefault(); setSaving(true); setError('')
    try {
      const { data } = await api.patch('/admin/content', content)
      setContent(data.content)
      window.dispatchEvent(new Event('site-content-updated'))
      notify('Website contact details updated.')
    } catch (e) { setError(e.message) } finally { setSaving(false) }
  }
  const saveProfile = async event => {
    event.preventDefault(); setSaving(true); setError('')
    try {
      const { data } = await api.patch('/admin/profile', profile)
      setUser(data.user)
      notify('Administrator profile updated.')
    } catch (e) { setError(e.message) } finally { setSaving(false) }
  }
  return <section className="page-section admin-page"><div className="container"><div className="admin-heading"><div><Link to="/admin" className="back-link"><ArrowLeft size={15} /> Back to dashboard</Link><span className="eyebrow">ADMINISTRATION</span><h1>Website & profile settings</h1><p>Update public laboratory contact details and your administrator profile.</p></div><div className="admin-shield"><ShieldCheck size={18} /> Secure administrator access</div></div>{error && <div className="alert alert-error" role="alert">{error}</div>}{loading ? <div className="empty-panel"><span className="spinner" />Loading settings…</div> : <div className="settings-grid"><form className="admin-editor website-editor" onSubmit={saveContent}><span className="icon-tile"><Settings size={19} /></span><h2>Public website details</h2><p>These details appear on the public contact page, header and footer. Replace sample information before launch.</p><div className="form-row"><label>Laboratory name<input value={content.laboratoryName} onChange={e => setContent({ ...content, laboratoryName: e.target.value })} required minLength="2" maxLength="100" /></label><label>Tagline<input value={content.tagline} onChange={e => setContent({ ...content, tagline: e.target.value })} required maxLength="160" /></label></div><div className="form-row"><label>Phone<input value={content.phone} onChange={e => setContent({ ...content, phone: e.target.value })} required minLength="8" maxLength="30" /></label><label>Contact email<input type="email" value={content.email} onChange={e => setContent({ ...content, email: e.target.value })} required /></label></div><label>Laboratory address<textarea rows="2" value={content.address} onChange={e => setContent({ ...content, address: e.target.value })} required maxLength="500" /></label><div className="form-row"><label>Opening hours<input value={content.openingHours} onChange={e => setContent({ ...content, openingHours: e.target.value })} required maxLength="160" /></label><label>Google Maps search location<input value={content.mapQuery} onChange={e => setContent({ ...content, mapQuery: e.target.value })} required maxLength="200" /></label></div><label>WhatsApp number (international digits only)<input inputMode="numeric" value={content.whatsappNumber} onChange={e => setContent({ ...content, whatsappNumber: e.target.value })} required pattern="[0-9]{8,20}" /></label><div className="editor-actions"><button className="button button-primary" disabled={saving}>{saving ? 'Saving…' : 'Save website details'}</button></div></form><form className="admin-editor profile-form" onSubmit={saveProfile}><span className="icon-tile icon-teal"><UserRound size={19} /></span><h2>Administrator profile</h2><p>Update your administrator display name and contact phone.</p><label>Display name<input value={profile.name} onChange={e => setProfile({ ...profile, name: e.target.value })} required minLength="2" maxLength="100" /></label><label>Contact phone<input value={profile.phone} onChange={e => setProfile({ ...profile, phone: e.target.value })} required pattern="[+]?[0-9\s()-]{8,18}" /></label><label>Administrator email<input value={user.email} disabled /></label><div className="editor-actions"><button className="button button-primary" disabled={saving}>{saving ? 'Saving…' : 'Save profile'}</button></div></form></div>}</div></section>
}
