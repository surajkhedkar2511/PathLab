import { ArrowLeft, SearchX } from 'lucide-react'
import { Link } from 'react-router-dom'

export default function NotFoundPage() {
  return <section className="not-found"><span><SearchX size={32} /></span><span className="eyebrow">404 · PAGE NOT FOUND</span><h1>We couldn’t find that page.</h1><p>The page may have moved or the address might be incorrect.</p><Link className="button button-primary" to="/"><ArrowLeft size={16} /> Back to home</Link></section>
}
