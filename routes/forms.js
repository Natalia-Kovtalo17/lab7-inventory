const express = require('express');
const path = require('path');
const { methodNotAllowed } = require('../methodNotAllowed');

const router = express.Router();

// Віддає HTML-файл із папки views
function sendView(name) {
  return (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'views', name));
  };
}

router.route('/register').get(sendView('register.html')).all(methodNotAllowed(['GET']));

router.route('/search').get(sendView('search.html')).all(methodNotAllowed(['GET']));

module.exports = router;