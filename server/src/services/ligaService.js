const client = require('./footballDataClient');
const cache = require('../util/cache');
const { LEAGUES } = require('../config');

const TTL_CLUBES = 6 * 60 * 60 * 1000; // 6h: elenco de clubes muda pouco
const TTL_JOGOS = 5 * 60 * 1000; // 5min: próximos jogos podem ser remarcados

function getLeagueOrThrow(code) {
  const liga = LEAGUES[code?.toUpperCase()];
  if (!liga) {
    const validos = Object.keys(LEAGUES).join(', ');
    throw new Error(`Liga desconhecida "${code}". Use um destes códigos: ${validos}`);
  }
  return liga;
}

function listLeagues() {
  return Object.values(LEAGUES);
}

/**
 * Busca os clubes da primeira divisão de uma liga na temporada vigente.
 * A football-data.org já resolve "temporada atual" automaticamente quando
 * nenhum parâmetro `season` é enviado, então sempre refletimos o ano corrente.
 */
async function getClubsForLeague(code) {
  const liga = getLeagueOrThrow(code);
  return cache.wrap(`clubes:${liga.code}`, TTL_CLUBES, async () => {
    const data = await client.get(`/competitions/${liga.code}/teams`);
    const temporada = data.season
      ? { inicio: data.season.startDate, fim: data.season.endDate, rodadaAtual: data.season.currentMatchday }
      : null;

    const clubes = (data.teams || [])
      .map((time) => ({
        id: time.id,
        nome: time.name,
        nomeCurto: time.shortName || time.tla || time.name,
        sigla: time.tla,
        escudo: time.crest,
        cores: time.clubColors,
        estadio: time.venue,
        fundacao: time.founded,
      }))
      .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));

    return { liga, temporada, clubes };
  });
}

/**
 * Retorna os próximos jogos agendados de um clube específico, em qualquer
 * competição (liga, copas nacionais, competições continentais).
 */
async function getUpcomingMatchesForClub(teamId, limit = 5) {
  return cache.wrap(`jogos:${teamId}`, TTL_JOGOS, async () => {
    const data = await client.get(`/teams/${teamId}/matches`, {
      status: 'SCHEDULED',
      limit,
    });
    return (data.matches || []).slice(0, limit).map(mapMatch);
  });
}

function mapMatch(match) {
  return {
    id: match.id,
    dataHora: match.utcDate,
    status: match.status,
    rodada: match.matchday,
    fase: match.stage,
    competicao: match.competition
      ? { nome: match.competition.name, codigo: match.competition.code, emblema: match.competition.emblem }
      : null,
    mandante: {
      nome: match.homeTeam?.name,
      sigla: match.homeTeam?.tla,
      escudo: match.homeTeam?.crest,
    },
    visitante: {
      nome: match.awayTeam?.name,
      sigla: match.awayTeam?.tla,
      escudo: match.awayTeam?.crest,
    },
    local: match.venue || null,
  };
}

module.exports = {
  listLeagues,
  getClubsForLeague,
  getUpcomingMatchesForClub,
  getLeagueOrThrow,
};
