import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

const metadata = {
  '/': ['PathoCare Diagnostics | Accurate Reports. Trusted Healthcare.', 'Thoughtful diagnostic care, reliable pathology tests and convenient home sample collection in Maharashtra.'],
  '/about': ['About PathoCare Diagnostics | Patient-first laboratory care', 'Learn about PathoCare Diagnostics, our patient-first approach and commitment to clear, thoughtful laboratory services.'],
  '/tests': ['Pathology Tests & Packages | PathoCare Diagnostics', 'Browse pathology tests and health packages with transparent prices, preparation guidance and report turnaround information.'],
  '/contact': ['Contact PathoCare Diagnostics | We’re here to help', 'Contact the PathoCare Diagnostics care team for help with test information, appointments and reports.'],
  '/login': ['Patient Sign In | PathoCare Diagnostics', 'Securely sign in to manage your PathoCare appointments and access available reports.'],
  '/register': ['Create a Patient Account | PathoCare Diagnostics', 'Create a secure PathoCare patient account to book appointments and access your reports.'],
  '/book': ['Book a Diagnostic Test | PathoCare Diagnostics', 'Request a laboratory appointment or home sample collection with PathoCare Diagnostics.'],
  '/dashboard': ['Patient Dashboard | PathoCare Diagnostics', 'Manage your PathoCare profile, appointments and secure diagnostic reports.'],
  '/admin': ['Laboratory Admin | PathoCare Diagnostics', 'Protected PathoCare laboratory administration dashboard.'],
  '/admin/settings': ['Admin Settings | PathoCare Diagnostics', 'Manage laboratory contact details and administrator profile.'],
}

export default function Seo() {
  const { pathname } = useLocation()
  useEffect(() => {
    const [title, description] = metadata[pathname] || ['Page not found | PathoCare Diagnostics', 'The requested PathoCare page could not be found.']
    document.title = title
    let tag = document.querySelector('meta[name="description"]')
    if (!tag) { tag = document.createElement('meta'); tag.name = 'description'; document.head.appendChild(tag) }
    tag.content = description
  }, [pathname])
  return null
}
