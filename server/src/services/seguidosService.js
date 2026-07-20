const fs = require('fs');
const path = require('path');

// Persistência bem simples: um arquivo texto com um array JSON dos clubes
// seguidos. Sem banco de dados — é só ler, alterar em memória e regravar.
const ARQUIVO = path.join(__dirname, '..', '..', 'data', 'seguidos.txt');

function garantirArquivo() {
  if (!fs.existsSync(path.dirname(ARQUIVO))) {
    fs.mkdirSync(path.dirname(ARQUIVO), { recursive: true });
  }
  if (!fs.existsSync(ARQUIVO)) {
    fs.writeFileSync(ARQUIVO, '[]', 'utf-8');
  }
}

function lerTodos() {
  garantirArquivo();
  try {
    const conteudo = fs.readFileSync(ARQUIVO, 'utf-8').trim();
    return conteudo ? JSON.parse(conteudo) : [];
  } catch (_err) {
    return [];
  }
}

function salvarTodos(lista) {
  garantirArquivo();
  fs.writeFileSync(ARQUIVO, JSON.stringify(lista, null, 2), 'utf-8');
}

function adicionar(clube) {
  const lista = lerTodos();
  if (!lista.some((c) => String(c.id) === String(clube.id))) {
    lista.push(clube);
    salvarTodos(lista);
  }
  return lista;
}

function remover(clubeId) {
  const lista = lerTodos().filter((c) => String(c.id) !== String(clubeId));
  salvarTodos(lista);
  return lista;
}

module.exports = { lerTodos, adicionar, remover };
