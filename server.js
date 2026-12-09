/* Punto de entrada: prepara la base de datos y levanta el servidor */
const config = require('./src/config');
const { initDb } = require('./src/db/init');
const { closeDb } = require('./src/db/connection');

// Crea las tablas, carga los datos iniciales y el administrador la primera vez
const { seeded, adminCreated } = initDb();
if (seeded) console.log(`Base de datos creada con ${seeded.protocolos} protocolos`);
if (adminCreated) console.log(`Administrador creado: usuario "${config.admin.usuario}" (cambia la clave en /admin/cuenta)`);

// La app se carga después: el almacén de sesiones usa las tablas ya creadas
const app = require('./src/app');

const server = app.listen(config.port, () => {
  console.log(config.isIIS
    ? `${config.site.nombre} iniciado en IIS (iisnode ${process.env.IISNODE_VERSION})`
    : `${config.site.nombre} en http://localhost:${config.port}`);
});

function shutdown() {
  server.close(() => {
    closeDb();
    process.exit(0);
  });
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
