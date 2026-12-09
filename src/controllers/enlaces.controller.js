const Enlace = require('../models/enlace.model');

function index(req, res) {
  res.render('pages/enlaces', {
    title: 'Enlaces',
    currentPage: 'enlaces',
    enlaces: Enlace.findAll()
  });
}

module.exports = { index };
