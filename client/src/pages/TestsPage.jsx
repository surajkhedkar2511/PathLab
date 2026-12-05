import { useEffect, useMemo, useState } from 'react'
import { ArrowRight, Clock3, FlaskConical, Search, ShieldCheck } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useSearchParams } from 'react-router-dom'
import api from '../services/api'
import { useAuth } from '../context/AuthContext'

export default function TestsPage() {
  const [tests, setTests] = useState([])
  const [searchParams] = useSearchParams()
  const [search, setSearch] = useState(searchParams.get('search') || '')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const { user } = useAuth()
  useEffect(() => {
    api.get('/tests').then(({ data }) => setTests(data.tests)).catch(e => setError(e.message)).finally(() => setLoading(false))
  }, [])
  const shown = useMemo(() => tests.filter(test => `${test.name} ${test.description} ${test.category}`.toLowerCase().includes(search.toLowerCase())), [tests, search])
  const bookLink = user?.role === 'patient' ? '/book' : '/login'
  return <section className="page-section"><div className="container"><div className="page-hero"><span className="eyebrow">TESTS & HEALTH PACKAGES</span><h1>Find the right test for you.</h1><p>Clear pricing, preparation guidance and turnaround information. If you have questions, our team is here to help.</p></div><div className="test-search-wrap"><Search size={19} /><input type="search" aria-label="Search diagnostic tests" value={search} onChange={event => setSearch(event.target.value)} placeholder="Search tests, e.g. thyroid or blood sugar" /><span>{shown.length} tests</span></div>
    {loading ? <div className="empty-panel"><span className="spinner" />Loading available tests…</div> : error ? <div className="alert alert-error">{error}</div> : shown.length ? <div className="catalog-grid">{shown.map(test => <article className="catalog-card" key={test._id}><div className="catalog-top"><span className="icon-tile"><FlaskConical size={20} /></span><span className="test-card-tag">{test.category}</span></div><h2>{test.name}</h2><p>{test.description}</p><div className="catalog-meta"><div><span>Sample type</span><strong>{test.sampleType}</strong></div><div><span>Report turnaround</span><strong><Clock3 size={14} /> {test.turnaround}</strong></div></div><div className="prep-note"><ShieldCheck size={16} /><span><b>Preparation:</b> {test.preparation}</span></div><div className="catalog-footer"><strong>₹{test.price.toLocaleString('en-IN')}</strong><Link to={bookLink} className="button button-primary">Book now <ArrowRight size={15} /></Link></div></article>)}</div> : <div className="empty-panel"><Search size={24} /><strong>No tests match your search</strong><span>Try a different name or browse all tests.</span></div>}
    <div className="catalog-help"><div><strong>Need help choosing a test?</strong><span>Our care team can help you with test information and booking.</span></div><a href="tel:+912240001234" className="button button-outline">Call +91 22 4000 1234</a></div>
  </div></section>
}
