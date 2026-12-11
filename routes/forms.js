const express = require('express');
const path = require('path');
const { methodNotAllowed } = require('../methodNotAllowed');

const router = express.Router();

router
  .route('/register')
  .get((req, res) => {
    res.sendFile(path.join(__dirname, '..', 'views', 'register.html'));
  })
  .all(methodNotAllowed(['GET']));

module.exports = router;