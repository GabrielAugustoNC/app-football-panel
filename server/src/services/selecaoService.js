const client = require('./footballDataClient');
const cache = require('../util/cache');
const { SELECAO, COMPETICOES_INTERNACIONAIS } = require('../config');

const TTL_TEAM_ID = 24 * 60 * 60 * 1000; // 24h
const TTL_JOGOS = 5 * 60 * 1000; // 5min

// Competições onde a Seleção Brasileira masculina costuma aparecer no
// catálogo da football-data.org. Tentamos nessa ordem até encontrar o time,
// pois a API não expõe uma listagem geral de "seleções nacionais".
const COMPETICOES_PARA_BUSCA = ['WC', 'CLI'];

/**
 * Localiza dinamicamente o ID do time "Brazil" na football-data.org,
 * evitando depender de um ID fixo (que pode mudar entre bases de dados
 * ou não estar acessível no plano gratuito).
 */
async function resolveSelecaoTeamId() {
  return cache.wrap('selecao:teamId', TTL_TEAM_ID, async () => {
    for (const competicao of COMPETICOES_PARA_BUSCA) {
      try {
        const data = await client.get(`/competitions/${competicao}/teams`);
        const time = (data.teams || []).find(
          (t) => t.name?.toLowerCase() === SELECAO.nomeBusca.toLowerCase()
        );
        if (time) return time.id;
      } catch (_err) {
        // segue tentando a próxima competição da lista
      }
    }
    return null;
  });
}

async function getProximosJogos(limit = 8) {
  const teamId = await resolveSelecaoTeamId();
  if (!teamId) {
    return {
      disponivel: false,
      motivo:
        'Não foi possível localizar a Seleção Brasileira no plano atual da football-data.org. ' +
        'Isso costuma ocorrer fora de janelas de Copa do Mundo/Eliminatórias, quando a seleção ' +
        'não está listada em nenhuma competição ativa da API.',
      jogos: [],
    };
  }

  return cache.wrap(`selecao:jogos:${teamId}`, TTL_JOGOS, async () => {
    const data = await client.get(`/teams/${teamId}/matches`, { status: 'SCHEDULED', limit });
    const jogos = (data.matches || []).slice(0, limit).map((match) => ({
      id: match.id,
      dataHora: match.utcDate,
      competicao: match.competition?.name || 'Amistoso',
      fase: match.stage,
      mandante: match.homeTeam?.name,
      visitante: match.awayTeam?.name,
      local: match.venue || null,
    }));
    return { disponivel: true, jogos };
  });
}

function getCompeticoesInternacionais() {
  return COMPETICOES_INTERNACIONAIS;
}

module.exports = { getProximosJogos, getCompeticoesInternacionais };
