const express = require('express');
const seguidosService = require('../services/seguidosService');

const router = express.Router();

// GET /api/seguidos
router.get('/', (req, res) => {
  res.json(seguidosService.lerTodos());
});

// POST /api/seguidos  { id, liga, nome, nomeCurto, escudo }
router.post('/', (req, res) => {
  const clube = req.body;
  if (!clube || !clube.id) {
    return res.status(400).json({ erro: 'Clube inválido: é necessário informar ao menos o id.' });
  }
  res.json(seguidosService.adicionar(clube));
});

// DELETE /api/seguidos/:id
router.delete('/:id', (req, res) => {
  res.json(seguidosService.remover(req.params.id));
});

module.exports = router;
