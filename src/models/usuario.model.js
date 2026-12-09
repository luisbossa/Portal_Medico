const { prepare } = require('../db/connection');

const Usuario = {
  findByUsuario(usuario) {
    return prepare('SELECT id, usuario, clave FROM usuarios WHERE usuario = ?').get(usuario) || null;
  },

  findById(id) {
    return prepare('SELECT id, usuario, clave FROM usuarios WHERE id = ?').get(id) || null;
  },

  updateClave(id, claveHash) {
    prepare('UPDATE usuarios SET clave = ? WHERE id = ?').run(claveHash, id);
  }
};

module.exports = Usuario;
