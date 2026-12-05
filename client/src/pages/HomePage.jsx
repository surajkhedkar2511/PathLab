import { useEffect, useState } from 'react'
import { Activity, ArrowRight, BadgeCheck, CalendarCheck, ChevronDown, Clock3, FlaskConical, HeartHandshake, Home, Microscope, ShieldCheck, Star, UsersRound } from 'lucide-react'
import { Link } from 'react-router-dom'
import api from '../services/api'
import SectionHeading from '../components/SectionHeading'
import { useAuth } from '../context/AuthContext'

const topTests = [
  { name: 'Complete Blood Count', short: 'CBC', price: 450, icon: Activity },
  { name: 'Thyroid Profile', short: 'T3, T4 & TSH', price: 550, icon: FlaskConical },
  { name: 'Lipid Profile', short: 'Cholesterol', price: 650, icon: HeartHandshake },
  { name: 'Vitamin D', short: '25-OH Vitamin D', price: 900, icon: Star },
]
const faqs = [
  ['Do I need to book an appointment?', 'We recommend booking ahead to help us prepare for your visit. You can book online in just a few steps, or call our care team.'],
  ['Can you collect samples at home?', 'Yes. Choose “Home collection” when booking and provide your complete address. Our team will confirm your collection window.'],
  ['How do I access my reports?', 'Sign in to your secure patient dashboard. When your report is ready, you can view its status and download the PDF directly.'],
  ['How should I prepare for my test?', 'Preparation varies by test. Check the individual test details when booking and follow any specific instructions from your healthcare professional.'],
]

export default function HomePage() {
  const { user } = useAuth()
  const [stats, setStats] = useState(null)
  const [catalog, setCatalog] = useState([])
  const [openFaq, setOpenFaq] = useState(0)
  useEffect(() => {
    Promise.all([api.get('/stats/public'), api.get('/tests')])
      .then(([statsResponse, testsResponse]) => {
        setStats(statsResponse.data)
        setCatalog(testsResponse.data.tests)
      })
      .catch(() => {})
  }, [])
  const bookLink = user?.role === 'patient' ? '/book' : '/login'
  const popularTests = topTests.map(test => {
    const current = catalog.find(item => item.name.toLowerCase().startsWith(test.short === 'CBC' ? 'complete blood count' : test.name.toLowerCase()))
    return current ? { ...test, ...current } : test
  })
  return <>
    <section className="hero"><div className="hero-photo" aria-hidden="true" /><div className="hero-shade" /><div className="container hero-content"><div className="hero-copy"><span className="hero-kicker"><span className="live-dot" /> YOUR HEALTH, IN GOOD HANDS</span><h1>Your health,<br /><span>our priority.</span></h1><p>Reliable diagnostic care, thoughtful people and accurate results to help you make informed decisions about your health.</p><div className="hero-actions"><Link className="button button-primary button-large" to={bookLink}>Book a test <ArrowRight size={18} /></Link><Link className="button button-light button-large" to={user?.role === 'patient' ? '/dashboard' : '/login'}>View your reports</Link></div><div className="hero-assurance"><span><ShieldCheck size={17} /> Care you can count on</span><span><BadgeCheck size={17} /> Clear, timely reporting</span></div></div></div><div className="hero-note"><span className="hero-note-icon"><Clock3 size={18} /></span><span><strong>Here when you need us</strong><small>Convenient hours · Home collection</small></span></div></section>
    <section className="trust-strip"><div className="container trust-grid"><div><strong>Patient-first</strong><span>Care at every step</span></div><div><strong>Clear process</strong><span>From booking to report</span></div><div><strong>Convenient access</strong><span>Lab visits or home collection</span></div><div><strong>Private by design</strong><span>Your reports, securely yours</span></div></div></section>
    <section className="section section-mist"><div className="container"><div className="section-row"><SectionHeading eyebrow="POPULAR TESTS" title="Start with the right test." description="Explore frequently requested tests, with clear preparation and turnaround details." /><Link className="text-link section-link" to="/tests">Browse all tests <ArrowRight size={16} /></Link></div><div className="test-card-grid">{popularTests.filter(test => !catalog.length || test._id).map(test => <article className="home-test-card" key={test._id || test.short}><span className="icon-tile"><test.icon size={21} /></span><span className="test-card-tag">{test.short}</span><h3>{test.name}</h3><p>Clear information and straightforward booking.</p><div className="test-card-foot"><strong>₹{test.price.toLocaleString('en-IN')}</strong><Link to={bookLink} aria-label={`Book ${test.name}`}><ArrowRight size={18} /></Link></div></article>)}</div></div></section>
    <section className="section"><div className="container split-section"><div className="split-image-wrap"><img className="split-image" src="https://images.unsplash.com/photo-1579154204601-01588f351e67?auto=format&fit=crop&w=1000&q=85" alt="Laboratory professional carefully handling a diagnostic sample" loading="lazy" /><div className="image-badge"><span><Microscope size={22} /></span><strong>Careful work.<br />Clear communication.</strong></div></div><div className="split-copy"><SectionHeading eyebrow="WHY PATHOCARE" title="Good care goes beyond the test." description="We bring dependable laboratory services closer to you, with a team that values your time, privacy and peace of mind." /><ul className="check-list"><li><BadgeCheck size={19} /><span><strong>People who listen</strong><small>Friendly support to help you understand what comes next.</small></span></li><li><ShieldCheck size={19} /><span><strong>Your privacy matters</strong><small>Personal reports are available only in your secure account.</small></span></li><li><Clock3 size={19} /><span><strong>Convenience that fits</strong><small>Choose a lab appointment or request a home sample collection.</small></span></li></ul><Link className="text-link" to="/about">Get to know us <ArrowRight size={16} /></Link></div></div></section>
    <section className="home-collection"><div className="container collection-inner"><div className="collection-icon"><Home size={25} /></div><div><span className="eyebrow">HOME SAMPLE COLLECTION</span><h2>Care that comes to you.</h2><p>Choose a convenient time and our team will arrange a sample collection at your address.</p></div><Link className="button button-white" to={bookLink}>Request home collection <ArrowRight size={16} /></Link></div></section>
    <section className="section"><div className="container"><div className="section-row"><SectionHeading eyebrow="OUR SERVICES" title="Support for every step." description="Simple, convenient diagnostic services—designed around you." /></div><div className="service-grid"><article className="service-card"><span className="icon-tile"><FlaskConical size={22} /></span><h3>Pathology testing</h3><p>Explore a growing selection of routine tests and health packages.</p><Link to="/tests" className="text-link">Explore tests <ArrowRight size={15} /></Link></article><article className="service-card"><span className="icon-tile icon-teal"><Home size={22} /></span><h3>Home collection</h3><p>Request a sample collection from the comfort of your home.</p><Link to={bookLink} className="text-link">Book collection <ArrowRight size={15} /></Link></article><article className="service-card"><span className="icon-tile icon-blue-light"><CalendarCheck size={22} /></span><h3>Digital reports</h3><p>Sign in securely to check report status and download available reports.</p><Link to={user?.role === 'patient' ? '/dashboard' : '/login'} className="text-link">Patient sign in <ArrowRight size={15} /></Link></article></div></div></section>
    <section className="stats-band"><div className="container stats-inner"><div><span className="eyebrow">CARE THAT KEEPS MOVING FORWARD</span><h2>Every detail matters.</h2><p>We’re committed to making diagnostic care feel more human, more accessible and easier to navigate.</p></div><div className="stat-items"><div><strong>{stats?.tests ?? '—'}</strong><small>Active tests & packages</small></div><div><strong>{stats?.patients ?? '—'}</strong><small>Registered patients</small></div><div><strong>{stats?.appointments ?? '—'}</strong><small>Completed appointments</small></div></div></div></section>
    <section className="section section-mist"><div className="container"><SectionHeading eyebrow="PATIENT VOICES" title="Your experience matters." description="We welcome feedback from our patients and share personal stories only with permission." centered /><div className="testimonial"><div className="patient-quote"><span><HeartHandshake size={18} /></span><div><strong>We’re here to listen.</strong><small>Your feedback helps us improve the care experience.</small></div></div><p>Have a question or want to share feedback? Our care team would be glad to hear from you.</p><Link className="text-link" to="/contact">Get in touch with our team <ArrowRight size={15} /></Link></div></div></section>
    <section className="section"><div className="container faq-layout"><div><SectionHeading eyebrow="GOOD TO KNOW" title="A few helpful answers." description="Need something else? Our care team is just a call away." /><a className="text-link" href="tel:+912240001234">Talk to our team <ArrowRight size={16} /></a></div><div className="faq-list">{faqs.map(([question, answer], i) => <div className={`faq-item ${openFaq === i ? 'faq-open' : ''}`} key={question}><button onClick={() => setOpenFaq(openFaq === i ? -1 : i)} aria-expanded={openFaq === i}><span>{question}</span><ChevronDown size={18} /></button>{openFaq === i && <p>{answer}</p>}</div>)}</div></div></section>
    <section className="final-cta"><div className="container final-cta-inner"><div><span className="eyebrow">LET’S TAKE THE NEXT STEP</span><h2>Here for your health.</h2><p>Find a test, book a visit or ask us a question. We’re happy to help.</p></div><div className="final-cta-actions"><Link className="button button-primary" to={bookLink}>Book a test <ArrowRight size={16} /></Link><Link className="button button-outline" to="/contact">Contact us</Link></div></div></section>
  </>
}
