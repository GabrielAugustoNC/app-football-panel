const axios = require('axios');
const { FOOTBALL_DATA_BASE_URL, FOOTBALL_DATA_TOKEN } = require('../config');

if (!FOOTBALL_DATA_TOKEN) {
  console.warn(
    '[aviso] FOOTBALL_DATA_TOKEN não configurado. Defina-o no arquivo .env ' +
    '(veja .env.example) com uma chave gratuita de https://www.football-data.org/client/register'
  );
}

const http = axios.create({
  baseURL: FOOTBALL_DATA_BASE_URL,
  timeout: 10_000,
  headers: FOOTBALL_DATA_TOKEN ? { 'X-Auth-Token': FOOTBALL_DATA_TOKEN } : {},
});

/**
 * Executa uma requisição GET contra a football-data.org, normalizando erros
 * comuns (token ausente, rate limit, competição fora do plano) em mensagens
 * claras para o restante da aplicação.
 */
async function get(path, params = {}) {
  try {
    const { data } = await http.get(path, { params });
    return data;
  } catch (error) {
    if (error.response) {
      const { status, data } = error.response;
      if (status === 429) {
        throw new Error('Limite de requisições da football-data.org atingido. Tente novamente em instantes.');
      }
      if (status === 403) {
        throw new Error('Este recurso não está disponível no plano atual da football-data.org (ou o token é inválido).');
      }
      if (status === 404) {
        throw new Error(`Recurso não encontrado na football-data.org: ${path}`);
      }
      throw new Error(data?.message || `Erro ${status} ao consultar football-data.org (${path})`);
    }
    throw new Error(`Falha de rede ao consultar football-data.org: ${error.message}`);
  }
}

module.exports = { get };
