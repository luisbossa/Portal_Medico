-- Esquema de la base de datos del Portal de Médicos

CREATE TABLE IF NOT EXISTS categorias (
  id      TEXT PRIMARY KEY,                 -- clave corta: cronicas, materno…
  nombre  TEXT NOT NULL,
  icono   TEXT NOT NULL DEFAULT 'i-file',   -- id del icono en partials/icons.ejs
  color   TEXT NOT NULL DEFAULT 'celeste',  -- paleta definida en components.css
  orden   INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS protocolos (
  id            TEXT PRIMARY KEY,           -- se usa en favoritos y en /api/protocolos/:id
  titulo        TEXT NOT NULL,
  categoria_id  TEXT NOT NULL REFERENCES categorias(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  claves        TEXT NOT NULL DEFAULT '',   -- palabras extra para el buscador (siglas, CIE-10…)
  icono         TEXT NOT NULL DEFAULT '',   -- ilustración de la tarjeta ('' = la de su categoría)
  orden         INTEGER NOT NULL DEFAULT 0,
  creado        TEXT,                       -- fecha de alta desde el panel (NULL = datos iniciales)
  actualizado   TEXT                        -- última edición desde el panel; marca «Nuevo» / «Actualizado»
);
CREATE INDEX IF NOT EXISTS idx_protocolos_categoria ON protocolos (categoria_id, orden);

CREATE TABLE IF NOT EXISTS recursos (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  protocolo_id  TEXT NOT NULL REFERENCES protocolos(id) ON UPDATE CASCADE ON DELETE CASCADE,
  tipo          TEXT NOT NULL CHECK (tipo IN ('protocolo', 'pdf', 'tabla', 'video', 'lineamiento', 'papeleria')),
  texto         TEXT NOT NULL,
  url           TEXT NOT NULL DEFAULT '#',  -- '#' = documento aún no cargado
  orden         INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_recursos_protocolo ON recursos (protocolo_id, orden);

CREATE TABLE IF NOT EXISTS enlaces (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  titulo       TEXT NOT NULL,
  descripcion  TEXT NOT NULL DEFAULT '',
  url          TEXT NOT NULL DEFAULT '#',
  icono        TEXT NOT NULL DEFAULT 'i-link',
  boton        TEXT NOT NULL DEFAULT 'Abrir sitio',
  orden        INTEGER NOT NULL DEFAULT 0
);

-- Administradores del panel (/admin). La clave se guarda con scrypt, nunca en texto plano.
CREATE TABLE IF NOT EXISTS usuarios (
  id       INTEGER PRIMARY KEY AUTOINCREMENT,
  usuario  TEXT NOT NULL UNIQUE,
  clave    TEXT NOT NULL,
  creado   TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Sesiones del panel (express-session)
CREATE TABLE IF NOT EXISTS sesiones (
  sid    TEXT PRIMARY KEY,
  data   TEXT NOT NULL,
  expira INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_sesiones_expira ON sesiones (expira);

-- Ajustes generales del portal (clave → valor), por ejemplo el tema de color
CREATE TABLE IF NOT EXISTS ajustes (
  clave  TEXT PRIMARY KEY,
  valor  TEXT NOT NULL
);
