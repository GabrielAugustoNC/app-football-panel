const express = require('express');
const ligaService = require('../services/ligaService');

const router = express.Router();

// GET /api/ligas
router.get('/', (req, res) => {
  res.json(ligaService.listLeagues());
});

// GET /api/ligas/:codigo/clubes
router.get('/:codigo/clubes', async (req, res) => {
  try {
    const resultado = await ligaService.getClubsForLeague(req.params.codigo);
    res.json(resultado);
  } catch (error) {
    res.status(400).json({ erro: error.message });
  }
});

module.exports = router;
