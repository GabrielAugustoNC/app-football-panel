const path = require('path');
const express = require('express');
const cors = require('cors');
const { PORT } = require('./config');

const ligasRouter = require('./routes/ligas');
const clubesRouter = require('./routes/clubes');
const selecaoRouter = require('./routes/selecao');
const seguidosRouter = require('./routes/seguidos');

const app = express();

app.use(cors());
app.use(express.json());

app.use('/api/ligas', ligasRouter);
app.use('/api/clubes', clubesRouter);
app.use('/api/selecao', selecaoRouter);
app.use('/api/seguidos', seguidosRouter);

app.get('/api/saude', (req, res) => res.json({ status: 'ok' }));

// Front-end estático (client/) — permite rodar tudo com um único comando.
const clientDir = path.join(__dirname, '..', '..', 'client');
app.use(express.static(clientDir));
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api/')) return next();
  res.sendFile(path.join(clientDir, 'index.html'));
});

app.use((error, req, res, next) => {
  console.error(error);
  res.status(500).json({ erro: 'Erro interno no servidor.' });
});

app.listen(PORT, () => {
  console.log(`Central do Futebol rodando em http://localhost:${PORT}`);
});
