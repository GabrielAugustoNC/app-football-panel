require('dotenv').config();

// Códigos de competição conforme a football-data.org (v4)
// PD  = Primera División (Espanha) | PL = Premier League (Inglaterra) | BSA = Brasileirão Série A
const LEAGUES = {
  PD: {
    code: 'PD',
    slug: 'la-liga',
    nome: 'LaLiga',
    pais: 'Espanha',
    bandeira: '🇪🇸',
    corPrimaria: '#F1B92B',
    corSecundaria: '#E1000F',
  },
  PL: {
    code: 'PL',
    slug: 'premier-league',
    nome: 'Premier League',
    pais: 'Inglaterra',
    bandeira: '🏴',
    corPrimaria: '#38BDF8',
    corSecundaria: '#0B4F6C',
  },
  BSA: {
    code: 'BSA',
    slug: 'brasileirao',
    nome: 'Brasileirão Série A',
    pais: 'Brasil',
    bandeira: '🇧🇷',
    corPrimaria: '#009C3B',
    corSecundaria: '#FFDF00',
  },
};

// Código da Seleção Brasileira masculina na football-data.org é resolvido
// dinamicamente (ver services/selecaoService.js), pois a API não expõe um
// endpoint fixo de "seleções" — o time é localizado dentro das competições
// internacionais (Copa do Mundo) em que ele está inscrito.
const SELECAO = {
  nomeBusca: 'Brazil',
  apelido: 'Seleção Brasileira',
};

// Competições internacionais masculinas de interesse.
// Nem todas têm cobertura garantida no plano gratuito da football-data.org;
// quando a API não retorna dados, o front exibe um aviso e a data prevista
// estimada, em vez de quebrar a experiência.
const COMPETICOES_INTERNACIONAIS = [
  {
    id: 'copa-do-mundo',
    nome: 'Copa do Mundo FIFA 2026',
    codigoFootballData: 'WC',
    edicao: '2026',
    sede: 'Estados Unidos, México e Canadá',
    periodoPrevisto: '11 de junho a 19 de julho de 2026',
  },
  {
    id: 'copa-america',
    nome: 'Copa América',
    codigoFootballData: null, // sem cobertura estável na API gratuita
    edicao: 'próxima edição',
    sede: 'a definir pela CONMEBOL',
    periodoPrevisto: 'a confirmar pela CONMEBOL',
  },
  {
    id: 'jogos-olimpicos',
    nome: 'Jogos Olímpicos - Futebol Masculino',
    codigoFootballData: null, // sem cobertura estável na API gratuita
    edicao: 'Los Angeles 2028',
    sede: 'Los Angeles, Estados Unidos',
    periodoPrevisto: 'julho a agosto de 2028',
  },
];

module.exports = {
  FOOTBALL_DATA_BASE_URL: 'https://api.football-data.org/v4',
  FOOTBALL_DATA_TOKEN: process.env.FOOTBALL_DATA_TOKEN || '',
  PORT: process.env.PORT || 3000,
  LEAGUES,
  SELECAO,
  COMPETICOES_INTERNACIONAIS,
};
