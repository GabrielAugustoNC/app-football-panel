const express = require('express');
const ligaService = require('../services/ligaService');

const router = express.Router();

// GET /api/clubes/:id/jogos
router.get('/:id/jogos', async (req, res) => {
  try {
    const limite = Number(req.query.limite) || 5;
    const jogos = await ligaService.getUpcomingMatchesForClub(req.params.id, limite);
    res.json({ jogos });
  } catch (error) {
    res.status(400).json({ erro: error.message });
  }
});

module.exports = router;
