/* Frena los intentos de adivinar la clave: 5 fallos seguidos desde la misma
   dirección bloquean el acceso durante 15 minutos (en memoria). */
const MAX_FAILURES = 5;
const WINDOW_MS = 15 * 60 * 1000;

const attempts = new Map(); // ip → { count, until }

const keyOf = (req) => req.ip || 'desconocida';

function isBlocked(req) {
  const entry = attempts.get(keyOf(req));
  if (!entry) return false;
  if (entry.until && entry.until > Date.now()) return true;
  if (entry.until) attempts.delete(keyOf(req)); // bloqueo vencido
  return false;
}

function registerFailure(req) {
  const key = keyOf(req);
  const entry = attempts.get(key) || { count: 0, until: 0 };
  entry.count += 1;
  if (entry.count >= MAX_FAILURES) entry.until = Date.now() + WINDOW_MS;
  attempts.set(key, entry);
}

function registerSuccess(req) {
  attempts.delete(keyOf(req));
}

module.exports = { isBlocked, registerFailure, registerSuccess, WINDOW_MS };
