/* Mensajes de una sola vez entre una acción y la página siguiente
   (por ejemplo "Protocolo guardado" después de redirigir a la lista). */
function flash(req, res, next) {
  res.locals.flash = req.session.flash || null;
  delete req.session.flash;

  req.flash = (type, message) => {
    req.session.flash = { type, message };
  };
  next();
}

module.exports = flash;
