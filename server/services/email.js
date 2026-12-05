export function emailIsConfigured() {
  return Boolean(process.env.EMAIL_API_URL && process.env.EMAIL_API_KEY && process.env.EMAIL_FROM)
}

export async function sendAppointmentConfirmation(appointment) {
  if (!emailIsConfigured()) return false
  const date = new Date(appointment.date).toLocaleDateString('en-IN', { dateStyle: 'long' })
  const response = await fetch(process.env.EMAIL_API_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.EMAIL_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM,
      to: appointment.email,
      subject: `Appointment request received · ${appointment.bookingId}`,
      text: `Hello ${appointment.patientName},\n\nWe have received your request for ${appointment.test.name} on ${date} (${appointment.timeSlot}). Your reference is ${appointment.bookingId}. Our care team will confirm the appointment details with you.\n\nPathoCare Diagnostics`,
    }),
  })
  if (!response.ok) throw new Error(`Email provider responded with HTTP ${response.status}.`)
  return true
}
