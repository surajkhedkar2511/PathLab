const pageWidth = 210
const margin = 12
const contentWidth = pageWidth - margin * 2
const LAB_NAME_MARATHI = 'मोरया पॅथॉलॉजी लॅब'
const colors = {
  navy: [23, 43, 77],
  blue: [8, 119, 201],
  teal: [19, 184, 166],
  text: [45, 59, 76],
  muted: [104, 119, 139],
  line: [218, 227, 235],
  mist: [242, 247, 251],
}

const formatDate = value => {
  if (!value) return '—'
  const [year, month, day] = value.split('-')
  return year && month && day ? `${day}/${month}/${year}` : value
}

const renderMarathiTitleImage = text => {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  const scale = 4
  const width = 420
  const height = 44
  canvas.width = width * scale
  canvas.height = height * scale
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  ctx.scale(scale, scale)
  ctx.clearRect(0, 0, width, height)
  ctx.fillStyle = '#ffffff'
  ctx.font = 'bold 26px "Nirmala UI", "Noto Sans Devanagari", "Mangal", sans-serif'
  ctx.textBaseline = 'middle'
  ctx.fillText(text, 0, height / 2)
  return { dataUrl: canvas.toDataURL('image/png'), widthMm: 86, heightMm: 9 }
}

export async function createReportPdf(report) {
  const { jsPDF } = await import('jspdf')
  const doc = new jsPDF({ format: 'a4', unit: 'mm' })
  let y = 10

  doc.setFillColor(...colors.navy)
  doc.roundedRect(margin, y, contentWidth, 20, 2, 2, 'F')
  doc.setFillColor(...colors.teal)
  doc.rect(margin, y, 2, 20, 'F')

  const marathiTitle = renderMarathiTitleImage(LAB_NAME_MARATHI)
  if (marathiTitle) {
    doc.addImage(marathiTitle.dataUrl, 'PNG', margin + 6, y + 2.5, marathiTitle.widthMm, marathiTitle.heightMm)
  } else {
    doc.setFont('helvetica', 'bold')
    doc.setTextColor(255, 255, 255)
    doc.setFontSize(14)
    doc.text('MORYA PATHOLOGY LAB', margin + 6, y + 9)
  }

  doc.setFont('helvetica', 'normal')
  doc.setTextColor(220, 232, 245)
  doc.setFontSize(7.5)
  doc.text('LABORATORY TEST REPORT', margin + 6, y + 15.5)
  doc.setTextColor(255, 255, 255)
  doc.setFontSize(7.5)
  doc.text(`Report No. ${report.reportNumber || '—'}`, pageWidth - margin - 4, y + 7.5, { align: 'right' })
  doc.text(`Report date: ${formatDate(report.reportDate)}`, pageWidth - margin - 4, y + 14.5, { align: 'right' })
  y += 23

  const infoHeight = 38
  doc.setFillColor(...colors.mist)
  doc.setDrawColor(...colors.line)
  doc.roundedRect(margin, y, contentWidth, infoHeight, 1.5, 1.5, 'FD')
  const leftX = margin + 4
  const rightX = margin + 96
  const rowY = [y + 6, y + 14.5, y + 23, y + 31.5]
  const info = [
    [leftX, rowY[0], 'PATIENT', report.patientName || '—'],
    [leftX, rowY[1], 'AGE / SEX', [report.age, report.gender].filter(Boolean).join(' / ') || '—'],
    [leftX, rowY[2], 'REFERRED BY', report.referringDoctor || '—'],
    [leftX, rowY[3], 'CONTACT', report.phone || '—'],
    [rightX, rowY[0], 'PATIENT ID', report.patientId || '—'],
    [rightX, rowY[1], 'COLLECTION DATE', formatDate(report.collectionDate)],
    [rightX, rowY[2], 'ADDRESS', report.address || '—'],
    [rightX, rowY[3], 'SPECIMEN', report.specimen || '—'],
  ]
  for (const [x, textY, label, value] of info) {
    doc.setFont('helvetica', 'bold')
    doc.setTextColor(...colors.muted)
    doc.setFontSize(6)
    doc.text(label, x, textY)
    doc.setFont('helvetica', 'normal')
    doc.setTextColor(...colors.text)
    doc.setFontSize(7.5)
    const valueLines = doc.splitTextToSize(String(value), x === leftX ? 84 : 84)
    doc.text(valueLines.slice(0, 1), x, textY + 3.2)
  }
  y += infoHeight + 3

  doc.setFont('helvetica', 'bold')
  doc.setTextColor(...colors.blue)
  doc.setFontSize(8.5)
  doc.text(`TEST / PANEL: ${report.testName || 'Laboratory results'}`, margin, y + 2.5)
  y += 6

  const columns = {
    test: margin + 3,
    value: margin + 110,
    unit: margin + 137,
    range: margin + 160,
  }

  doc.setFillColor(...colors.navy)
  doc.rect(margin, y, contentWidth, 6.5, 'F')
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(6.8)
  doc.setTextColor(255, 255, 255)
  doc.text('TEST / PARAMETER', columns.test, y + 4.4)
  doc.text('RESULT', columns.value, y + 4.4)
  doc.text('UNIT', columns.unit, y + 4.4)
  doc.text('REFERENCE RANGE', columns.range, y + 4.4)
  y += 6.5

  const sections = report.sections || []
  const totalSections = sections.length
  const totalResults = sections.reduce((sum, section) => sum + (section.results?.length || 0), 0)
  const reservedBottom = report.interpretation ? 38 : 24
  const availableTableHeight = Math.max(80, 282 - reservedBottom - y)
  const estimatedNaturalHeight = totalSections * 6 + totalResults * 6.4
  const scaleFactor = estimatedNaturalHeight > availableTableHeight ? availableTableHeight / estimatedNaturalHeight : 1
  const sectionHeight = Math.max(4.5, 6 * scaleFactor)
  const baseRowHeight = Math.max(4.4, 6.2 * scaleFactor)
  const bodyFontSize = scaleFactor < 0.85 ? 6.5 : 7.2
  const sectionFontSize = scaleFactor < 0.85 ? 6.5 : 7.2

  for (const section of sections) {
    doc.setFillColor(...colors.mist)
    doc.rect(margin, y, contentWidth, sectionHeight, 'F')
    doc.setFont('helvetica', 'bold')
    doc.setTextColor(...colors.blue)
    doc.setFontSize(sectionFontSize)
    doc.text(section.name || 'Results', margin + 3, y + sectionHeight * 0.68)
    y += sectionHeight

    for (const result of section.results || []) {
      const nameLines = doc.splitTextToSize(result.name || '—', 102)
      const value = `${result.value || '—'}${result.flag ? ` (${result.flag.toUpperCase()})` : ''}`
      const valueLines = doc.splitTextToSize(value, 24)
      const unitLines = doc.splitTextToSize(result.unit || '—', 20)
      const rangeLines = doc.splitTextToSize(result.referenceRange || '—', 28)
      const lineCount = Math.max(nameLines.length, valueLines.length, unitLines.length, rangeLines.length, 1)
      const rowHeight = Math.max(baseRowHeight, lineCount * 3.4 + 2)

      doc.setDrawColor(...colors.line)
      doc.line(margin, y + rowHeight, pageWidth - margin, y + rowHeight)
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(bodyFontSize)
      doc.setTextColor(...colors.text)
      doc.text(nameLines, columns.test, y + rowHeight * 0.66)
      const flagColor = result.flag === 'high' || result.flag === 'critical'
        ? [174, 66, 57]
        : result.flag === 'low' ? [177, 119, 25] : colors.text
      doc.setTextColor(...flagColor)
      doc.setFont('helvetica', result.flag ? 'bold' : 'normal')
      doc.text(valueLines, columns.value, y + rowHeight * 0.66)
      doc.setFont('helvetica', 'normal')
      doc.setTextColor(...colors.text)
      doc.text(unitLines, columns.unit, y + rowHeight * 0.66)
      doc.text(rangeLines, columns.range, y + rowHeight * 0.66)
      y += rowHeight
    }
  }

  if (report.interpretation) {
    const summaryLines = doc.splitTextToSize(report.interpretation, contentWidth - 4).slice(0, 3)
    y += 3
    doc.setFont('helvetica', 'bold')
    doc.setTextColor(...colors.navy)
    doc.setFontSize(7.5)
    doc.text('COMMENTS', margin, y + 2.5)
    doc.setFont('helvetica', 'normal')
    doc.setTextColor(...colors.text)
    doc.setFontSize(7)
    doc.text(summaryLines, margin, y + 6.5)
    y += summaryLines.length * 3.5 + 7
  }

  y = Math.min(y + 4, 268)
  doc.setDrawColor(...colors.line)
  doc.line(margin, y, pageWidth - margin, y)
  doc.setFont('helvetica', 'normal')
  doc.setTextColor(...colors.muted)
  doc.setFontSize(6.8)
  doc.text('End of report', pageWidth / 2, y + 4, { align: 'center' })
  doc.setFont('helvetica', 'bold')
  doc.setTextColor(...colors.text)
  doc.text(report.preparedBy || 'Authorized laboratory personnel', pageWidth - margin, y + 10, { align: 'right' })
  doc.setFont('helvetica', 'normal')
  doc.setTextColor(...colors.muted)
  doc.text('Prepared by', pageWidth - margin, y + 13.5, { align: 'right' })

  doc.setDrawColor(...colors.line)
  doc.line(margin, 286, pageWidth - margin, 286)
  doc.setFont('helvetica', 'normal')
  doc.setTextColor(...colors.muted)
  doc.setFontSize(6.5)
  doc.text('Morya Pathology Lab  •  Confidential patient information', margin, 291)
  doc.text('Page 1 of 1', pageWidth - margin, 291, { align: 'right' })

  return doc.output('blob')
}
