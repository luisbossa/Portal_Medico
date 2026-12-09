/* Ajustes generales del portal (tabla clave → valor).
   El tema se consulta en cada página, así que se guarda en memoria y solo se
   vuelve a leer de la base al cambiarlo (la app corre en un único proceso). */
const { prepare } = require('../db/connection');
const { TEMA_PREDETERMINADO, buscarTono } = require('../config/catalogos');

const esTema = (id) => Boolean(buscarTono(id));
let temaActual = null;

const Ajuste = {
  get(clave, porDefecto = null) {
    const row = prepare('SELECT valor FROM ajustes WHERE clave = ?').get(clave);
    return row ? row.valor : porDefecto;
  },

  set(clave, valor) {
    prepare(`
      INSERT INTO ajustes (clave, valor) VALUES (?, ?)
      ON CONFLICT (clave) DO UPDATE SET valor = excluded.valor
    `).run(clave, String(valor));
  },

  tema() {
    if (temaActual === null) {
      const guardado = Ajuste.get('tema');
      temaActual = esTema(guardado) ? guardado : TEMA_PREDETERMINADO;
    }
    return temaActual;
  },

  setTema(id) {
    if (!esTema(id)) throw new Error(`Tema desconocido: ${id}`);
    Ajuste.set('tema', id);
    temaActual = id;
  },

  esTema
};

module.exports = Ajuste;
