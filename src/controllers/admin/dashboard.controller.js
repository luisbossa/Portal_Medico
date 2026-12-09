/* Resumen del panel: indicadores, estado del contenido, documentos por cargar y últimos cambios */
const Categoria = require('../../models/categoria.model');
const Protocolo = require('../../models/protocolo.model');
const Enlace = require('../../models/enlace.model');
const { TIPOS_RECURSO } = require('../../config/catalogos');

const ULTIMOS = 6;
const relativo = new Intl.RelativeTimeFormat('es', { numeric: 'auto' });
const fechaCorta = new Intl.DateTimeFormat('es-CR', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'America/Costa_Rica' });

// 'AAAA-MM-DD HH:MM:SS' en UTC (datetime('now') de SQLite) → «hace 3 horas», «ayer», «9 dic 2026»
function hace(sqlite) {
  const fecha = new Date(`${sqlite.replace(' ', 'T')}Z`);
  const seg = Math.round((fecha.getTime() - Date.now()) / 1000);
  const abs = Math.abs(seg);
  if (abs < 60) return 'hace un momento';
  if (abs < 3600) return relativo.format(Math.round(seg / 60), 'minute');
  if (abs < 86400) return relativo.format(Math.round(seg / 3600), 'hour');
  if (abs < 86400 * 7) return relativo.format(Math.round(seg / 86400), 'day');
  return fechaCorta.format(fecha);
}

function index(req, res) {
  const categorias = Categoria.findAll();
  const porCategoria = Object.fromEntries(categorias.map((c) => [c.id, c]));
  const protocolos = Protocolo.findAll().map((p) => ({
    ...p,
    categoriaInfo: porCategoria[p.categoria],
    sinCargar: p.recursos.filter((r) => r.url === '#').length
  }));

  // Protocolos con documentos sin dirección ('#'), de más a menos pendientes
  const pendientes = protocolos.filter((p) => p.sinCargar > 0).sort((a, b) => b.sinCargar - a.sinCargar);

  // Estado del contenido: qué tan completo está el portal y qué conviene revisar
  const completos = protocolos.filter((p) => p.recursos.length > 0 && p.sinCargar === 0).length;
  const recursos = protocolos.flatMap((p) => p.recursos);
  const estado = {
    completos,
    total: protocolos.length,
    avance: protocolos.length ? Math.floor((completos / protocolos.length) * 100) : 100,
    revisar: [
      { texto: 'Protocolos sin documentos', n: protocolos.filter((p) => !p.recursos.length).length, href: '/admin/protocolos' },
      { texto: 'Protocolos sin palabras clave', n: protocolos.filter((p) => !(p.claves || '').trim()).length, href: '/admin/protocolos' },
      { texto: 'Categorías sin protocolos', n: categorias.filter((c) => !c.total).length, href: '/admin/categorias' }
    ],
    tipos: TIPOS_RECURSO.map((t) => ({ nombre: t.nombre, n: recursos.filter((r) => r.tipo === t.id).length }))
  };

  // Últimos protocolos creados o editados desde el panel
  const ultimos = protocolos
    .filter((p) => p.actualizado)
    .sort((a, b) => b.actualizado.localeCompare(a.actualizado))
    .slice(0, ULTIMOS)
    .map((p) => ({ ...p, nuevo: p.creado === p.actualizado, cuando: hace(p.actualizado) }));

  const stats = { ...Protocolo.stats(), categorias: categorias.length, enlaces: Enlace.count() };
  stats.cargados = stats.documentos - stats.pendientes;
  stats.avance = stats.documentos ? Math.floor((stats.cargados / stats.documentos) * 100) : 100;

  res.render('admin/dashboard', {
    title: 'Resumen',
    section: 'resumen',
    stats,
    pendientes,
    estado,
    ultimos
  });
}

module.exports = { index };
