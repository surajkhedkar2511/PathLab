import { useState } from 'react'
import { Download, FileText, MessageCircle, Plus, Trash2, X } from 'lucide-react'
import api from '../services/api'
import { createReportPdf } from '../services/reportPdf'
import { useToast } from './Toast'

const dateValue = (date = new Date()) => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

const createReportNumber = () => `PC-${dateValue().replaceAll('-', '')}-${Math.floor(1000 + Math.random() * 9000)}`
const emptyResult = () => ({ name: '', value: '', unit: '', referenceRange: '', flag: '' })
const emptySection = () => ({ name: 'Test results', results: [emptyResult()] })

const CBC_TEMPLATE_SECTIONS = [
  {
    name: 'HEMOGLOBIN',
    results: [
      { name: 'HEMOGLOBIN', value: '', unit: 'G/dl', referenceRange: '12-18', flag: '' },
    ],
  },
  {
    name: 'RED CELL ABSOLUTE VALUES',
    results: [
      { name: 'Total RBC', value: '', unit: 'mil/cmm', referenceRange: '4.5-6.5', flag: '' },
      { name: 'HCT', value: '', unit: '%', referenceRange: '40-54', flag: '' },
      { name: 'Mean Corpuscular Volume (MCV)', value: '', unit: 'cu micron', referenceRange: '76-100', flag: '' },
      { name: 'Mean Corpuscular Hemoglobin (MCH)', value: '', unit: 'picograms', referenceRange: '32-36', flag: '' },
      { name: 'Mean Corp.Hemo.Conc(MCHC)', value: '', unit: 'g/dl', referenceRange: '32-36', flag: '' },
      { name: 'Red Cell Distribution Width (RDW-CV)', value: '', unit: '%', referenceRange: '11.6-14.0', flag: '' },
      { name: 'Red Cell Distribution Width-SD (RDW-SD)', value: '', unit: 'fL', referenceRange: '39-46', flag: '' },
    ],
  },
  {
    name: 'DIFFERENTIAL COUNT',
    results: [
      { name: 'TOTAL WBC COUNT', value: '', unit: '/cmm', referenceRange: '4000-11000', flag: '' },
      { name: 'Neutrophils Percentage', value: '', unit: '%', referenceRange: '40-70', flag: '' },
      { name: 'Lymphocytes Percentage', value: '', unit: '%', referenceRange: '20-45', flag: '' },
      { name: 'Eosinophil Percentage', value: '', unit: '%', referenceRange: '0-6', flag: '' },
      { name: 'Monocytes Percentage', value: '', unit: '%', referenceRange: '0-8', flag: '' },
    ],
  },
  {
    name: 'PERIPHERAL SMEAR EXAMINATION',
    results: [
      { name: 'Platelet Count', value: '', unit: '/cmm', referenceRange: '150000-450000', flag: '' },
      { name: 'Mean Platelet Volume (MPV)', value: '', unit: 'fL', referenceRange: '6.5-12', flag: '' },
      { name: 'Platelet Distribution Width (PDW)', value: '', unit: 'fL', referenceRange: '9.6-15.2', flag: '' },
      { name: 'Plateletcrit (PCT)', value: '', unit: '%', referenceRange: '190-390', flag: '' },
    ],
  },
]

const createCbcSections = () => CBC_TEMPLATE_SECTIONS.map(section => ({
  name: section.name,
  results: section.results.map(result => ({ ...result })),
}))

const isCbcTest = name => /\bcbc\b|complete blood count/i.test(String(name || ''))

const hasAnyEnteredResult = sections => (sections || []).some(section =>
  (section.results || []).some(result => String(result.name || '').trim() || String(result.value || '').trim()),
)

const inferFlag = (value, referenceRange) => {
  const trimmed = String(value || '').trim()
  if (!trimmed) return ''
  const numeric = Number(trimmed)
  if (!Number.isFinite(numeric)) return ''
  const match = String(referenceRange || '').match(/^\s*(\d+(?:\.\d+)?)\s*-\s*(\d+(?:\.\d+)?)\s*$/)
  if (!match) return ''
  const min = Number(match[1])
  const max = Number(match[2])
  if (numeric < min) return 'low'
  if (numeric > max) return 'high'
  return ''
}

const formatWhatsAppPhone = phone => {
  const digits = String(phone || '').replace(/\D/g, '')
  if (!digits) return ''
  if (digits.length === 10) return `91${digits}`
  return digits.length >= 10 ? digits : ''
}

const buildWhatsAppMessage = content => {
  const lines = [
    '*मोरया पॅथॉलॉजी लॅब (Morya Pathology Lab) - Laboratory Report*',
    `Patient: ${content.patientName || 'Patient'}`,
    content.reportNumber ? `Report No: ${content.reportNumber}` : '',
    content.testName ? `Test: ${content.testName}` : '',
    content.reportDate ? `Report Date: ${content.reportDate}` : '',
  ].filter(Boolean)

  const resultLines = []
  for (const section of content.sections || []) {
    const filled = (section.results || []).filter(item => String(item.value || '').trim())
    if (!filled.length) continue
    resultLines.push('', `*${section.name || 'Results'}*`)
    for (const item of filled) {
      const unit = item.unit ? ` ${item.unit}` : ''
      const flag = item.flag ? ` [${item.flag.toUpperCase()}]` : ''
      const range = item.referenceRange ? ` (Ref: ${item.referenceRange})` : ''
      resultLines.push(`• ${item.name}: ${item.value}${unit}${flag}${range}`)
    }
  }

  if (content.interpretation) {
    resultLines.push('', `Comments: ${content.interpretation}`)
  }

  return [...lines, ...resultLines].join('\n')
}

const SAVED_DOCTORS_KEY = 'pathocare_saved_doctors'
const LAST_DOCTOR_KEY = 'pathocare_last_doctor'

const getSavedDoctors = () => {
  try {
    const parsed = JSON.parse(localStorage.getItem(SAVED_DOCTORS_KEY) || '[]')
    return Array.isArray(parsed) ? parsed.filter(Boolean) : []
  } catch {
    return []
  }
}

const getLastDoctor = () => {
  try {
    return localStorage.getItem(LAST_DOCTOR_KEY) || ''
  } catch {
    return ''
  }
}

const rememberDoctor = name => {
  const trimmed = String(name || '').trim()
  if (!trimmed) return []
  try {
    localStorage.setItem(LAST_DOCTOR_KEY, trimmed)
    const next = [trimmed, ...getSavedDoctors().filter(item => item.toLowerCase() !== trimmed.toLowerCase())].slice(0, 20)
    localStorage.setItem(SAVED_DOCTORS_KEY, JSON.stringify(next))
    return next
  } catch {
    return []
  }
}

const newContent = () => ({
  reportNumber: createReportNumber(),
  testName: '',
  patientName: '',
  patientId: '',
  age: '',
  gender: '',
  referringDoctor: getLastDoctor(),
  phone: '',
  address: '',
  specimen: '',
  collectionDate: dateValue(),
  reportDate: dateValue(),
  sections: [emptySection()],
  interpretation: '',
  preparedBy: '',
})

const fileNameFor = report => `${String(report.reportNumber || 'PathoCare-report').replace(/[^a-zA-Z0-9_-]/g, '-')}.pdf`

export default function AdminReportManager({ reports, patients, tests, appointments, onSaved }) {
  const [draft, setDraft] = useState(null)
  const [editingId, setEditingId] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [savedDoctors, setSavedDoctors] = useState(() => getSavedDoctors())
  const notify = useToast()

  const startNew = () => {
    setEditingId('')
    setDraft({ patient: '', test: '', appointment: '', content: newContent() })
    setError('')
  }

  const startEdit = report => {
    const patientId = report.patient?._id || report.patient
    const patient = patients.find(item => item._id === patientId)
    const content = report.content
      ? {
          ...newContent(),
          ...report.content,
          testName: report.content.testName || report.test?.name || '',
          age: report.content.age ?? '',
          sections: report.content.sections?.length
            ? report.content.sections.map(section => ({
                name: section.name,
                results: section.results?.length ? section.results.map(result => ({ ...result })) : [emptyResult()],
              }))
            : [emptySection()],
        }
      : {
          ...newContent(),
          testName: report.test?.name || '',
          patientName: patient?.name || report.patient?.name || '',
          phone: patient?.phone || '',
        }
    setEditingId(report._id)
    setDraft({
      patient: patientId,
      test: report.test?._id || report.test || '',
      appointment: report.appointment?._id || report.appointment || '',
      content,
    })
    setError('')
  }

  const changePatient = id => {
    const patient = patients.find(item => item._id === id)
    setDraft(current => ({
      ...current,
      patient: id,
      appointment: '',
      content: {
        ...current.content,
        patientName: patient?.name || '',
        phone: patient?.phone || '',
        age: patient?.profile?.age ?? '',
        gender: patient?.profile?.gender || '',
        address: patient?.profile?.address || '',
      },
    }))
  }

  const changeAppointment = id => {
    const appointment = appointments.find(item => item._id === id)
    setDraft(current => ({
      ...current,
      appointment: id,
      content: appointment ? {
        ...current.content,
        patientName: appointment.patientName || current.content.patientName,
        phone: appointment.phone || current.content.phone,
        age: appointment.age ?? current.content.age,
        gender: appointment.gender || current.content.gender,
        address: appointment.address || current.content.address,
        collectionDate: dateValue(new Date(appointment.date)),
      } : current.content,
    }))
  }

  const updateContent = (field, value) => {
    setDraft(current => ({ ...current, content: { ...current.content, [field]: value } }))
  }

  const updateSection = (sectionIndex, field, value) => {
    setDraft(current => ({
      ...current,
      content: {
        ...current.content,
        sections: current.content.sections.map((section, index) => index === sectionIndex ? { ...section, [field]: value } : section),
      },
    }))
  }

  const updateResult = (sectionIndex, resultIndex, field, value) => {
    setDraft(current => ({
      ...current,
      content: {
        ...current.content,
        sections: current.content.sections.map((section, index) => index === sectionIndex
          ? {
              ...section,
              results: section.results.map((result, itemIndex) => {
                if (itemIndex !== resultIndex) return result
                const next = { ...result, [field]: value }
                if (field === 'value' || field === 'referenceRange') {
                  next.flag = inferFlag(next.value, next.referenceRange)
                }
                return next
              }),
            }
          : section),
      },
    }))
  }

  const loadCbcTemplate = () => {
    setDraft(current => ({
      ...current,
      content: {
        ...current.content,
        testName: current.content.testName || 'Complete Blood Count (CBC)',
        specimen: current.content.specimen || 'Whole blood (EDTA)',
        sections: createCbcSections(),
      },
    }))
    notify('CBC parameters loaded. Enter numeric values for the test.')
  }

  const triggerBlobDownload = (blob, filename) => {
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = filename
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  const sendPdfToWhatsApp = async ({ content, fallbackPatient, reportId, originalName }) => {
    const phone = formatWhatsAppPhone(content?.phone || fallbackPatient?.phone)
    if (!phone) {
      notify('Add a valid patient phone number before sending on WhatsApp.', 'error')
      return
    }
    try {
      let pdfBlob
      let filename = fileNameFor(content || {})
      if (reportId) {
        const { data } = await api.get(`/admin/reports/${reportId}/download`, { responseType: 'blob' })
        pdfBlob = data
        filename = originalName || filename
      } else {
        pdfBlob = await createReportPdf(content)
      }
      const pdfFile = new File([pdfBlob], filename, { type: 'application/pdf' })
      if (typeof navigator !== 'undefined' && navigator.canShare?.({ files: [pdfFile] })) {
        await navigator.share({ files: [pdfFile], title: filename })
        notify(`Shared ${filename}.`)
        return
      }
      triggerBlobDownload(pdfBlob, filename)
      const url = `https://wa.me/${phone}`
      const whatsappWindow = window.open(url, '_blank')
      if (whatsappWindow) whatsappWindow.opener = null
      notify(`PDF downloaded (${filename}). Drag or attach it in the opened WhatsApp chat.`)
    } catch (whatsappError) {
      if (whatsappError?.name === 'AbortError') return
      notify(whatsappError.message || 'Unable to prepare PDF for WhatsApp.', 'error')
    }
  }

  const addSection = () => updateContent('sections', [...draft.content.sections, { name: '', results: [emptyResult()] }])
  const removeSection = sectionIndex => updateContent('sections', draft.content.sections.filter((_, index) => index !== sectionIndex))
  const addResult = sectionIndex => updateSection(sectionIndex, 'results', [...draft.content.sections[sectionIndex].results, emptyResult()])
  const removeResult = (sectionIndex, resultIndex) => updateSection(
    sectionIndex,
    'results',
    draft.content.sections[sectionIndex].results.filter((_, index) => index !== resultIndex),
  )

  const previewReport = async () => {
    const preview = window.open('about:blank', '_blank')
    try {
      const url = URL.createObjectURL(await createReportPdf(draft.content))
      if (preview) preview.location.href = url
      else notify('Allow pop-ups to preview the report PDF.', 'error')
      window.setTimeout(() => URL.revokeObjectURL(url), 60000)
    } catch (previewError) {
      preview?.close()
      notify(previewError.message || 'Unable to create the report preview.', 'error')
    }
  }

  const saveReport = async event => {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      const pdf = await createReportPdf(draft.content)
      const file = new File([pdf], fileNameFor(draft.content), { type: 'application/pdf' })
      const formData = new FormData()
      formData.append('content', JSON.stringify(draft.content))
      formData.append('file', file)
      if (!editingId) {
        formData.append('patient', draft.patient)
        formData.append('test', draft.test)
        if (draft.appointment) formData.append('appointment', draft.appointment)
        await api.post('/admin/reports', formData)
      } else {
        await api.put(`/admin/reports/${editingId}`, formData)
      }
      if (draft.content.referringDoctor) {
        setSavedDoctors(rememberDoctor(draft.content.referringDoctor))
      }
      setDraft(null)
      setEditingId('')
      notify(editingId ? 'Report updated and published.' : 'Report created and published.')
      await onSaved()
    } catch (saveError) {
      setError(saveError.message)
    } finally {
      setSaving(false)
    }
  }

  const downloadReport = async report => {
    try {
      const { data } = await api.get(`/admin/reports/${report._id}/download`, { responseType: 'blob' })
      const url = URL.createObjectURL(data)
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = report.originalName || `${report.test?.name || 'report'}.pdf`
      document.body.appendChild(anchor)
      anchor.click()
      anchor.remove()
      URL.revokeObjectURL(url)
    } catch (downloadError) {
      notify(downloadError.message, 'error')
    }
  }

  const updateStatus = async (report, status) => {
    try {
      await api.patch(`/admin/reports/${report._id}`, { status })
      notify('Report status updated.')
      await onSaved()
    } catch (statusError) {
      notify(statusError.message, 'error')
    }
  }

  const matchingAppointments = appointments.filter(item =>
    item.patient?._id === draft?.patient && item.test?._id === draft?.test,
  )

  return <div className="admin-records">
    <div className="admin-records-toolbar">
      <span>{reports.length} reports · Create a results report or revise an existing one.</span>
      <button className="button button-primary button-small" onClick={startNew}><Plus size={14} /> Create report</button>
    </div>
    {draft && <form className="admin-editor report-builder" onSubmit={saveReport}>
      <div className="editor-title">
        <div><h3>{editingId ? 'Edit laboratory report' : 'Create laboratory report'}</h3><p>Enter the patient details and results. Preview the finished PDF before publishing.</p></div>
        <button type="button" aria-label="Close report editor" onClick={() => { setDraft(null); setError('') }}><X size={18} /></button>
      </div>
      {error && <div className="alert alert-error" role="alert">{error}</div>}
      {!editingId && <div className="form-row">
        <label>Patient *
          <select required value={draft.patient} onChange={event => changePatient(event.target.value)}>
            <option value="">Choose patient</option>
            {patients.map(patient => <option key={patient._id} value={patient._id}>{patient.name} · {patient.email}</option>)}
          </select>
        </label>
        <label>Diagnostic test *
          <select required value={draft.test} onChange={event => {
            const test = tests.find(item => item._id === event.target.value)
            setDraft(current => {
              const useCbcTemplate = isCbcTest(test?.name) && !hasAnyEnteredResult(current.content.sections)
              return {
                ...current,
                test: event.target.value,
                appointment: '',
                content: {
                  ...current.content,
                  testName: test?.name || '',
                  specimen: current.content.specimen || test?.sampleType || '',
                  sections: useCbcTemplate ? createCbcSections() : current.content.sections,
                },
              }
            })
          }}>
            <option value="">Choose test</option>
            {tests.map(test => <option key={test._id} value={test._id}>{test.name}</option>)}
          </select>
        </label>
      </div>}
      {!editingId && <label>Related appointment (optional)
        <select value={draft.appointment} onChange={event => changeAppointment(event.target.value)} disabled={!draft.patient || !draft.test}>
          <option value="">No appointment selected</option>
          {matchingAppointments.map(item => <option key={item._id} value={item._id}>{item.bookingId} · {new Date(item.date).toLocaleDateString('en-IN')}</option>)}
        </select>
      </label>}
      {editingId && <p className="report-edit-lock">Patient and test assignment are kept unchanged when editing an existing report.</p>}

      <div className="report-form-grid">
        <label>Report number<input required maxLength="40" value={draft.content.reportNumber} onChange={event => updateContent('reportNumber', event.target.value)} /></label>
        <label>Patient name<input required minLength="2" maxLength="100" value={draft.content.patientName} onChange={event => updateContent('patientName', event.target.value)} /></label>
        <label>Patient ID<input maxLength="40" value={draft.content.patientId} onChange={event => updateContent('patientId', event.target.value)} /></label>
        <label>Age<input type="number" min="0" max="120" value={draft.content.age} onChange={event => updateContent('age', event.target.value)} /></label>
        <label>Sex / gender<select value={draft.content.gender} onChange={event => updateContent('gender', event.target.value)}><option value="">Not specified</option><option>Female</option><option>Male</option><option>Other</option><option>Prefer not to say</option></select></label>
        <label>Referring doctor<input maxLength="120" list="saved-doctors" value={draft.content.referringDoctor} onChange={event => updateContent('referringDoctor', event.target.value)} onBlur={event => { if (event.target.value.trim()) setSavedDoctors(rememberDoctor(event.target.value)) }} placeholder="Enter doctor name" /><datalist id="saved-doctors">{savedDoctors.map(doctor => <option key={doctor} value={doctor} />)}</datalist></label>
        <label>Phone<input type="tel" maxLength="20" value={draft.content.phone} onChange={event => updateContent('phone', event.target.value)} /></label>
        <label>Specimen / sample<input maxLength="80" value={draft.content.specimen} onChange={event => updateContent('specimen', event.target.value)} placeholder="e.g. Whole blood" /></label>
        <label>Collection date<input type="date" required value={draft.content.collectionDate} onChange={event => updateContent('collectionDate', event.target.value)} /></label>
        <label>Report date<input type="date" required value={draft.content.reportDate} onChange={event => updateContent('reportDate', event.target.value)} /></label>
      </div>
      <label>Address<input maxLength="160" value={draft.content.address} onChange={event => updateContent('address', event.target.value)} /></label>

      <div className="report-results-heading"><div><h4>Test results</h4><p>Add result sections and fill in the values, units, and reference ranges.</p></div><div className="editor-actions"><button type="button" className="button button-outline button-small" onClick={loadCbcTemplate}>Load CBC template</button><button type="button" className="button button-outline button-small" onClick={addSection}><Plus size={14} /> Add section</button></div></div>
      {draft.content.sections.map((section, sectionIndex) => <fieldset className="report-section-card" key={sectionIndex}>
        <div className="report-section-title">
          <label>Section name<input required maxLength="80" value={section.name} onChange={event => updateSection(sectionIndex, 'name', event.target.value)} placeholder="e.g. Differential count" /></label>
          <button type="button" className="button button-danger button-small" disabled={draft.content.sections.length === 1} onClick={() => removeSection(sectionIndex)} aria-label="Remove result section"><Trash2 size={14} /> Remove section</button>
        </div>
        {section.results.map((result, resultIndex) => <div className="report-result-row" key={resultIndex}>
          <label>Test / parameter<input required maxLength="120" value={result.name} onChange={event => updateResult(sectionIndex, resultIndex, 'name', event.target.value)} placeholder="Test name" /></label>
          <label>Result<input required maxLength="80" value={result.value} onChange={event => updateResult(sectionIndex, resultIndex, 'value', event.target.value)} placeholder="Value" /></label>
          <label>Unit<input maxLength="40" value={result.unit} onChange={event => updateResult(sectionIndex, resultIndex, 'unit', event.target.value)} placeholder="Unit" /></label>
          <label>Reference range<input maxLength="80" value={result.referenceRange} onChange={event => updateResult(sectionIndex, resultIndex, 'referenceRange', event.target.value)} placeholder="Range" /></label>
          <label>Flag<select value={result.flag} onChange={event => updateResult(sectionIndex, resultIndex, 'flag', event.target.value)}><option value="">—</option><option value="normal">Normal</option><option value="low">Low</option><option value="high">High</option><option value="critical">Critical</option></select></label>
          <button type="button" className="report-remove-result" disabled={section.results.length === 1} onClick={() => removeResult(sectionIndex, resultIndex)} aria-label="Remove result"><Trash2 size={15} /></button>
        </div>)}
        <button type="button" className="text-link report-add-result" onClick={() => addResult(sectionIndex)}><Plus size={14} /> Add result</button>
      </fieldset>)}

      <label>Comments / interpretation<textarea rows="3" maxLength="1500" value={draft.content.interpretation} onChange={event => updateContent('interpretation', event.target.value)} placeholder="Optional laboratory comments" /></label>
      <label>Prepared by<input maxLength="120" value={draft.content.preparedBy} onChange={event => updateContent('preparedBy', event.target.value)} placeholder="Name of authorized laboratory personnel" /></label>
      <p className="report-disclaimer">Enter results and reference ranges as verified by your laboratory. Values are not automatically interpreted.</p>
      <div className="editor-actions">
        <button type="button" className="button button-outline" onClick={previewReport}><FileText size={15} /> Preview PDF</button>
        <button type="button" className="button button-outline" onClick={() => sendPdfToWhatsApp({ content: draft.content, fallbackPatient: patients.find(item => item._id === draft.patient) })}><MessageCircle size={15} /> Send PDF to WhatsApp</button>
        <button type="button" className="button button-outline" onClick={() => { setDraft(null); setError('') }}>Cancel</button>
        <button className="button button-primary" disabled={saving}>{saving ? 'Saving report…' : editingId ? 'Save changes & publish' : 'Create & publish report'}</button>
      </div>
    </form>}
    <div className="test-admin-list report-admin-list">
      {reports.map(report => <article key={report._id}>
        <span className="report-icon"><FileText size={18} /></span>
        <div className="test-admin-info"><strong>{report.test?.name || 'Report'} · {report.patient?.name}</strong><small>{report.patient?.email} · {report.content?.reportNumber || report.originalName} · {new Date(report.createdAt).toLocaleDateString('en-IN')}</small></div>
        <select aria-label={`Update status for ${report.test?.name || 'report'}`} value={report.status} onChange={event => updateStatus(report, event.target.value)}><option value="pending">pending</option><option value="processing">processing</option><option value="ready">ready</option></select>
        <button className="button button-outline button-small" onClick={() => startEdit(report)}>Edit</button>
        <button className="button button-outline button-small" onClick={() => downloadReport(report)}><Download size={14} /> PDF</button>
        <button className="button button-outline button-small" onClick={() => sendPdfToWhatsApp({ content: report.content || { patientName: report.patient?.name, testName: report.test?.name, phone: report.patient?.phone }, fallbackPatient: report.patient, reportId: report._id, originalName: report.originalName })}><MessageCircle size={14} /> WhatsApp PDF</button>
      </article>)}
      {reports.length === 0 && <div className="empty-panel"><FileText size={24} /><strong>No reports yet</strong><span>Create one for a patient and they can download it from their dashboard.</span></div>}
    </div>
  </div>
}
