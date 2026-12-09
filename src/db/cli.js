/* Uso:
     npm run db:init    crea las tablas y carga los datos si la base está vacía
     npm run db:reset   borra todo (también usuarios y sesiones) y vuelve a cargar los datos iniciales */
const config = require('../config');
const { initDb } = require('./init');
const { closeDb } = require('./connection');

const command = process.argv[2] || 'init';

if (!['init', 'reset'].includes(command)) {
  console.error(`Comando desconocido: ${command}. Usa "init" o "reset".`);
  process.exit(1);
}

try {
  const { seeded, adminCreated } = initDb({ reset: command === 'reset' });
  if (seeded) {
    console.log(`Base de datos lista en ${config.db.file}`);
    console.log(`  ${seeded.categorias} categorías, ${seeded.protocolos} protocolos, ${seeded.enlaces} enlaces`);
  } else {
    console.log(`La base de datos ya tenía datos: ${config.db.file} (usa "npm run db:reset" para recargarla)`);
  }
  if (adminCreated) console.log(`  Administrador: usuario "${config.admin.usuario}"`);
} finally {
  closeDb();
}
