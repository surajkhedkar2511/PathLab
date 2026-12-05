export function notFound(req, res) {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.path}` })
}

export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error)
  if (error.name === 'ValidationError') return res.status(400).json({ message: error.message })
  if (error.name === 'CastError' || error.type === 'entity.parse.failed') return res.status(400).json({ message: 'The request contains invalid data.' })
  if (error.type === 'entity.too.large') return res.status(413).json({ message: 'The request body is too large.' })
  if (error.code === 11000) return res.status(409).json({ message: 'This record already exists.' })
  if (error.name === 'MulterError') return res.status(400).json({ message: error.message })
  if (error.status === 400) return res.status(400).json({ message: error.message })
  console.error(error)
  res.status(500).json({ message: 'An unexpected server error occurred.' })
}
