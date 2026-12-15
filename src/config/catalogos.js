/* Opciones fijas que se eligen en los formularios del panel */

// Iconos disponibles (deben existir en views/partials/icons.ejs)
const ICONOS = [
  { id: 'i-heart', nombre: 'Corazón' },
  { id: 'i-baby', nombre: 'Bebé' },
  { id: 'i-brain', nombre: 'Cerebro' },
  { id: 'i-virus', nombre: 'Virus' },
  { id: 'i-ribbon', nombre: 'Lazo' },
  { id: 'i-stetho', nombre: 'Estetoscopio' },
  { id: 'i-pill', nombre: 'Medicamento' },
  { id: 'i-shield', nombre: 'Escudo' },
  { id: 'i-monitor', nombre: 'Monitor' },
  { id: 'i-building', nombre: 'Edificio' },
  { id: 'i-file', nombre: 'Documento' },
  { id: 'i-folder', nombre: 'Carpeta' },
  { id: 'i-table', nombre: 'Tabla' },
  { id: 'i-calc', nombre: 'Calculadora' },
  { id: 'i-image', nombre: 'Imagen' },
  { id: 'i-video', nombre: 'Video' },
  { id: 'i-link', nombre: 'Enlace' },
  { id: 'i-info', nombre: 'Información' },
  { id: 'i-home', nombre: 'Casa' },
  { id: 'i-pin', nombre: 'Ubicación' },
  // Ilustraciones de protocolos
  { id: 'i-tensiometro', nombre: 'Tensiómetro' },
  { id: 'i-glucometro', nombre: 'Glucómetro' },
  { id: 'i-rinon', nombre: 'Riñones' },
  { id: 'i-bascula', nombre: 'Báscula' },
  { id: 'i-arteria', nombre: 'Arteria' },
  { id: 'i-embarazo', nombre: 'Embarazo' },
  { id: 'i-crecimiento', nombre: 'Crecimiento' },
  { id: 'i-jeringa', nombre: 'Jeringa' },
  { id: 'i-notificacion', nombre: 'Notificación' },
  { id: 'i-mosquito', nombre: 'Mosquito' },
  { id: 'i-pulmones', nombre: 'Pulmones' },
  { id: 'i-microscopio', nombre: 'Microscopio' },
  { id: 'i-oso', nombre: 'Osito' },
  { id: 'i-nube-lluvia', nombre: 'Nube con lluvia' },
  { id: 'i-mano-corazon', nombre: 'Mano con corazón' }
];

// Ilustración inicial de cada protocolo de los datos iniciales ('' = la de su categoría)
const ICONOS_PROTOCOLO = {
  hta: 'i-tensiometro',
  dm2: 'i-glucometro',
  erc: 'i-rinon',
  obesidad: 'i-bascula',
  dislipidemia: 'i-arteria',
  prenatal: 'i-embarazo',
  crecimiento: 'i-crecimiento',
  vacunacion: 'i-jeringa',
  edo: 'i-notificacion',
  dengue: 'i-mosquito',
  ira: 'i-pulmones',
  mama: 'i-ribbon',
  cervix: 'i-microscopio',
  'cancer-infantil': 'i-oso',
  depresion: 'i-nube-lluvia',
  suicidio: 'i-mano-corazon'
};

// Colores de categoría (definidos en public/css/components.css)
const COLORES = [
  { id: 'celeste', nombre: 'Celeste' },
  { id: 'rosa', nombre: 'Rosa' },
  { id: 'ambar', nombre: 'Ámbar' },
  { id: 'verde', nombre: 'Verde' },
  { id: 'morado', nombre: 'Morado' },
  { id: 'azul', nombre: 'Azul' }
];

// Tipos de documento de un protocolo (deben coincidir con el CHECK de recursos en db/schema.sql
// y con TIPOS_RECURSO de public/js/main.js)
const TIPOS_RECURSO = [
  { id: 'protocolo', nombre: 'PDF' }, // el primer PDF de cada protocolo es el que abre «Abrir guía»
  // Tarjeta general (p. ej. enfermedades de declaración obligatoria): en vez de «Abrir guía»
  // muestra los botones «Lineamientos» y «Papelería», que despliegan estas listas
  { id: 'lineamiento', nombre: 'Lineamiento' },
  { id: 'papeleria', nombre: 'Papelería' }
];

// Temas de color del portal (los colores están en public/css/base.css y themes.css).
// Cada tema tiene tres tonos; el id del tono es el que se guarda y va en <html data-theme>.
// El tono medio usa el id de la familia, así las bases que ya tenían un tema guardado siguen igual.
// muestra: fondo, color principal y acento, para la vista previa del panel.
const tonos = (id, acento, claro, medio, oscuro) => [
  { id: `${id}-claro`, tono: 'Claro', muestra: [...claro, acento] },
  { id, tono: 'Medio', muestra: [...medio, acento] },
  { id: `${id}-oscuro`, tono: 'Oscuro', muestra: [...oscuro, acento] }
];
const TEMAS = [
  { id: 'oceano', nombre: 'Océano', tonos: tonos('oceano', '#0d9488', ['#0284c7', '#0284c7'], ['#0373b3', '#0284c7'], ['#1e3a8a', '#1d4ed8']) },
  { id: 'indigo', nombre: 'Índigo', tonos: tonos('indigo', '#db2777', ['#6366f1', '#5b5bf0'], ['#4338ca', '#4f46e5'], ['#312e81', '#4338ca']) },
  { id: 'grafito', nombre: 'Grafito', tonos: tonos('grafito', '#0891b2', ['#64748b', '#5b6b82'], ['#334155', '#475569'], ['#1e293b', '#334155']) },
  { id: 'vino', nombre: 'Vino', tonos: tonos('vino', '#ca8a04', ['#e11d48', '#e11d48'], ['#9f1239', '#be123c'], ['#881337', '#9f1239']) },
  { id: 'esmeralda', nombre: 'Esmeralda', tonos: tonos('esmeralda', '#d97706', ['#0a8463', '#0a8463'], ['#09735c', '#0b7d64'], ['#064e3b', '#047857']) }
];
const TEMA_PREDETERMINADO = 'oceano';

// Todos los tonos en una lista, con el nombre completo: «Océano», «Océano oscuro»…
const TONOS = TEMAS.flatMap((tema) => tema.tonos.map((t) => ({
  ...t,
  familia: tema.id,
  nombre: t.tono === 'Medio' ? tema.nombre : `${tema.nombre} ${t.tono.toLowerCase()}`
})));
const buscarTono = (id) => TONOS.find((t) => t.id === id) || null;

module.exports = { ICONOS, ICONOS_PROTOCOLO, COLORES, TIPOS_RECURSO, TEMAS, TONOS, TEMA_PREDETERMINADO, buscarTono };
