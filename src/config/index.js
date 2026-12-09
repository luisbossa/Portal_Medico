/* Configuración central: variables de entorno, rutas y datos del sitio */
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const ROOT = path.resolve(__dirname, '..', '..');

// .env es opcional: si no existe se usan los valores por defecto
try {
  process.loadEnvFile(path.join(ROOT, '.env'));
} catch (err) {
  if (err.code !== 'ENOENT') throw err;
}

const env = process.env.NODE_ENV || 'development';

// Secreto que firma la cookie de sesión. Si no se define SESSION_SECRET se genera
// uno y se guarda en data/ para que las sesiones sobrevivan a un reinicio.
function sessionSecret() {
  if (process.env.SESSION_SECRET) return process.env.SESSION_SECRET;
  const file = path.join(ROOT, 'data', '.session-secret');
  try {
    return fs.readFileSync(file, 'utf8').trim();
  } catch {
    const secret = crypto.randomBytes(32).toString('hex');
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, secret, { mode: 0o600 });
    return secret;
  }
}

module.exports = {
  env,
  isProduction: env === 'production',
  // En IIS (iisnode) PORT es una tubería con nombre (\\.\pipe\...), no un número:
  // se pasa tal cual a listen(). Fuera de IIS es el puerto TCP.
  port: process.env.PORT || 3000,
  // iisnode define IISNODE_VERSION en el proceso que lanza
  isIIS: Boolean(process.env.IISNODE_VERSION),

  paths: {
    root: ROOT,
    public: path.join(ROOT, 'public'),
    views: path.join(ROOT, 'src', 'views')
  },

  db: {
    file: path.resolve(ROOT, process.env.DB_PATH || 'data/portal.db')
  },

  session: {
    secret: sessionSecret(),
    maxAgeMs: 8 * 60 * 60 * 1000 // 8 horas (una jornada)
  },

  // Administrador que se crea la primera vez (luego la clave se cambia en /admin/cuenta)
  admin: {
    usuario: process.env.ADMIN_USER || 'admin',
    clave: process.env.ADMIN_PASSWORD || 'admin123'
  },

  // Días que un protocolo creado o editado en el panel se marca como «Nuevo» o «Actualizado»
  novedadDias: 14,

  site: {
    nombre: 'Portal de Médicos',
    clinica: 'Clínica de Naranjo',
    descripcion: 'Protocolos y guías de atención para el personal médico de la Clínica de Naranjo, CCSS.',
    edusUrl: 'https://www.ccss.sa.cr/edus/'
  }
};
