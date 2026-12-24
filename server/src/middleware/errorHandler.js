export function errorHandler(err, _req, res, _next) {
  if (err?.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({ ok: false, error: 'Image must be 5MB or smaller.' });
  }
  const status = err?.status || err?.statusCode || 500;
  const message = status >= 500 ? 'Internal server error' : err.message || 'Request failed';
  if (status >= 500) {
    console.error('[API Error]', err.message);
  }
  res.status(status).json({ ok: false, error: message });
}
