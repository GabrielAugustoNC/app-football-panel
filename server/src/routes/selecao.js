const express = require('express');
const selecaoService = require('../services/selecaoService');

const router = express.Router();

// GET /api/selecao/jogos
router.get('/jogos', async (req, res) => {
  try {
    const resultado = await selecaoService.getProximosJogos(Number(req.query.limite) || 8);
    res.json(resultado);
  } catch (error) {
    res.status(500).json({ erro: error.message });
  }
});

// GET /api/selecao/competicoes
router.get('/competicoes', (req, res) => {
  res.json(selecaoService.getCompeticoesInternacionais());
});

module.exports = router;
