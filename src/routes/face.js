'use strict';
const express = require('express');
module.exports = function createFace() {
  const router = express.Router();
  router.use((req, res) => res.status(403).json({
    message: 'Penyimpanan biometrik dinonaktifkan di demo online. Gunakan uji kamera lokal di browser.'
  }));
  return router;
};
