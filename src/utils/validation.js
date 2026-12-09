/* Limpieza y validación de los datos que llegan de los formularios del panel */

const str = (value) => (typeof value === 'string' ? value.trim() : '');

// Lista de valores de un campo repetido (name="campo[]")
const list = (value) => (Array.isArray(value) ? value : value === undefined ? [] : [value]).map(str);

// Identificador legible a partir de un texto: "Control prenatal" → "control-prenatal"
function slugify(text) {
  return str(text)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const isSlug = (value) => SLUG_RE.test(value);

// Solo se aceptan: '#' (pendiente), rutas del portal (/docs/…) y direcciones http(s)
function isSafeUrl(url) {
  if (url === '#') return true;
  if (url.startsWith('/') && !url.startsWith('//')) return true;
  return /^https?:\/\/[^\s]+$/i.test(url);
}

function toInt(value, fallback = 0) {
  const n = Number.parseInt(str(value), 10);
  return Number.isFinite(n) ? n : fallback;
}

/* Acumula errores por campo: v.required('titulo', valor, 'Escribe un título') */
class Validator {
  constructor() { this.errors = {}; }
  add(field, message) { if (!this.errors[field]) this.errors[field] = message; }
  required(field, value, message) { if (!value) this.add(field, message); return this; }
  max(field, value, max) { if (value.length > max) this.add(field, `Máximo ${max} caracteres.`); return this; }
  get ok() { return Object.keys(this.errors).length === 0; }
}

module.exports = { str, list, slugify, isSlug, isSafeUrl, toInt, Validator };
