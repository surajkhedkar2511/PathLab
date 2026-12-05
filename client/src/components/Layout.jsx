import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Activity, ArrowRight, Clock3, Menu, Phone, Search, X } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useToast } from './Toast'
import api from '../services/api'

export default function Layout() {
  const { user, logout } = useAuth()
  const notify = useToast()
  const [menuOpen, setMenuOpen] = useState(false)
  const [testSearch, setTestSearch] = useState('')
  const [content, setContent] = useState({
    laboratoryName: 'PathoCare Diagnostics',
    phone: '+91 22 4000 1234',
    email: 'care@pathocare.example',
    address: '101 Wellness Avenue, Andheri East, Mumbai, Maharashtra 400069',
    openingHours: 'Monday – Saturday · 7:00 AM – 8:00 PM',
    whatsappNumber: import.meta.env.VITE_WHATSAPP_NUMBER || '919325494497',
  })
  const navigate = useNavigate()
  const location = useLocation()
  useEffect(() => {
    const loadContent = () => api.get('/content').then(({ data }) => setContent(current => ({ ...current, ...data.content }))).catch(() => notify('Laboratory contact details could not be refreshed.'))
    loadContent()
    window.addEventListener('site-content-updated', loadContent)
    return () => window.removeEventListener('site-content-updated', loadContent)
  }, [notify])
  const whatsappDigits = String(content.whatsappNumber || '').replace(/\D/g, '')
  const normalizedWhatsapp = whatsappDigits.length === 10 ? `91${whatsappDigits}` : whatsappDigits
  const whatsapp = `https://wa.me/${normalizedWhatsapp || '919325494497'}`
  const closeMenu = () => setMenuOpen(false)
  const handleLogout = async () => {
    try { await logout(); closeMenu(); navigate('/') } catch (error) { notify(error.message, 'error') }
  }

  return <>
    <div className="topbar"><div className="container topbar-inner"><span><Clock3 size={14} /> {content.openingHours}</span><span className="topbar-right">Quality diagnostics, closer to home <span className="topbar-dot">·</span> <a href={`tel:${content.phone.replace(/[^\d+]/g, '')}`}> <Phone size={13} /> {content.phone}</a></span></div></div>
    <header className="site-header"><div className="container nav-inner">
      <Link to="/" className="brand" onClick={closeMenu} aria-label={`${content.laboratoryName} home`}><span className="brand-mark"><Activity size={21} strokeWidth={2.5} /></span><span className="brand-text">{content.laboratoryName}<small>DIAGNOSTICS</small></span></Link>
      <button className="mobile-menu-btn" aria-label={menuOpen ? 'Close menu' : 'Open menu'} aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X size={22} /> : <Menu size={22} />}</button>
      <nav className={`main-nav ${menuOpen ? 'open' : ''}`} aria-label="Main navigation">
        <NavLink to="/" end onClick={closeMenu}>Home</NavLink><NavLink to="/about" onClick={closeMenu}>About us</NavLink><NavLink to="/tests" onClick={closeMenu}>Tests & packages</NavLink><NavLink to="/contact" onClick={closeMenu}>Contact</NavLink>
        {user ? <><Link className="nav-account" to={user.role === 'admin' ? '/admin' : '/dashboard'} onClick={closeMenu}>{user.role === 'admin' ? 'Admin panel' : 'My dashboard'}</Link><button className="nav-logout" onClick={handleLogout}>Sign out</button></> : <Link className="nav-account" to="/login" onClick={closeMenu}>Sign in</Link>}
        <Link className="button button-primary nav-book" to={user?.role === 'patient' ? '/book' : user ? '/login' : '/login'} onClick={closeMenu}>Book a test <ArrowRight size={16} /></Link>
      </nav>
    </div></header>
    <main>{location.pathname === '/' && <form className="home-test-search-band" onSubmit={event => { event.preventDefault(); navigate(`/tests${testSearch.trim() ? `?search=${encodeURIComponent(testSearch.trim())}` : ''}`) }}><div className="container"><label htmlFor="home-test-search"><Search size={17} /> <span>Looking for a test?</span></label><input id="home-test-search" value={testSearch} onChange={event => setTestSearch(event.target.value)} placeholder="Search tests and packages" /><button className="button button-primary button-small">Search tests <ArrowRight size={14} /></button></div></form>}<Outlet /></main>
    <footer className="site-footer"><div className="container footer-grid">
      <div className="footer-about"><Link to="/" className="brand footer-brand"><span className="brand-mark"><Activity size={21} strokeWidth={2.5} /></span><span className="brand-text">{content.laboratoryName}<small>DIAGNOSTICS</small></span></Link><p>{content.tagline} Here for your health, every step of the way.</p><a className="footer-whatsapp" href={whatsapp} target="_blank" rel="noreferrer">Chat with us on WhatsApp <ArrowRight size={14} /></a></div>
      <div><h3>Explore</h3><Link to="/about">About PathoCare</Link><Link to="/tests">Tests & packages</Link><Link to="/contact">Contact our team</Link><Link to="/login">Patient login</Link></div>
      <div><h3>Patient care</h3><Link to="/book">Book a collection</Link><Link to="/dashboard">View your reports</Link><a href={`tel:${content.phone.replace(/[^\d+]/g, '')}`}>Call {content.phone}</a><a href={whatsapp} target="_blank" rel="noreferrer">WhatsApp support</a></div>
      <div><h3>Visit us</h3><p>{content.address}</p><p>{content.openingHours}</p><a href={`mailto:${content.email}`}>{content.email}</a></div>
    </div><div className="container footer-bottom"><span>© {new Date().getFullYear()} {content.laboratoryName}. All rights reserved.</span><span>Patient information is handled with care and confidentiality.</span></div></footer>
    <a className="floating-whatsapp" href={whatsapp} target="_blank" rel="noreferrer" aria-label="Contact us on WhatsApp"><Phone size={19} /></a>
  </>
}
