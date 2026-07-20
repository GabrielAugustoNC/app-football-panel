const API = '/api';

const formatadorData = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit',
});

// Estado em memória do front
let seguidos = new Map(); // id -> clube (espelha o arquivo txt do backend)
const clubesPorLiga = new Map(); // code da liga -> { liga, clubes }
const secoesPorLiga = new Map(); // code da liga -> elemento <section>

// ---------- Utilidades de fetch ----------
async function buscarJson(url, opcoes) {
  const resp = await fetch(url, opcoes);
  const dados = await resp.json();
  if (!resp.ok) throw new Error(dados.erro || 'Falha ao buscar dados.');
  return dados;
}

function formatarData(iso) {
  if (!iso) return '—';
  return formatadorData.format(new Date(iso));
}

// ---------- Clubes seguidos (persistidos no backend em arquivo txt) ----------
async function carregarSeguidos() {
  const lista = await buscarJson(`${API}/seguidos`);
  seguidos = new Map(lista.map((c) => [String(c.id), c]));
}

function isSeguido(clubeId) {
  return seguidos.has(String(clubeId));
}

async function seguir(clube) {
  seguidos.set(String(clube.id), clube);
  await buscarJson(`${API}/seguidos`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(clube),
  });
}

async function deixarDeSeguir(clubeId) {
  seguidos.delete(String(clubeId));
  await buscarJson(`${API}/seguidos/${clubeId}`, { method: 'DELETE' });
}

// ---------- Renderização das ligas ----------
async function renderizarLigas() {
  const container = document.getElementById('ligasContainer');
  const tabsContainer = document.getElementById('ligaTabs');
  const ligas = await buscarJson(`${API}/ligas`);

  ligas.forEach((liga, indice) => {
    const template = document.getElementById('tpl-liga-section');
    const secao = template.content.cloneNode(true).querySelector('.liga-section');
    secao.id = `liga-${liga.code}`;
    secao.style.setProperty('--liga-cor', liga.corPrimaria);
    if (indice !== 0) secao.classList.add('liga-section--oculta');

    secao.querySelector('.liga-section__eyebrow').textContent = `${liga.bandeira} ${liga.pais} · ${liga.code}`;
    secao.querySelector('.liga-section__title').textContent = liga.nome;
    secao.querySelector('.liga-section__seguidos').innerHTML = '<p class="skeleton">Carregando clubes da temporada atual…</p>';

    secao.querySelector('.btn-adicionar').addEventListener('click', () => abrirModalClubes(liga));

    secoesPorLiga.set(liga.code, secao);
    container.appendChild(secao);

    const aba = document.createElement('button');
    aba.type = 'button';
    aba.className = 'liga-tab';
    aba.textContent = `${liga.bandeira} ${liga.nome}`;
    aba.style.setProperty('--tab-cor', liga.corPrimaria);
    aba.setAttribute('role', 'tab');
    aba.setAttribute('aria-selected', String(indice === 0));
    aba.dataset.liga = liga.code;
    aba.addEventListener('click', () => selecionarLiga(liga.code));
    tabsContainer.appendChild(aba);
  });

  for (const liga of ligas) {
    const secao = secoesPorLiga.get(liga.code);
    try {
      const resultado = await buscarJson(`${API}/ligas/${liga.code}/clubes`);
      clubesPorLiga.set(liga.code, resultado);
      const temporada = resultado.temporada;
      secao.querySelector('.liga-section__temporada').textContent = temporada
        ? `Temporada ${temporada.inicio?.slice(0, 4)}/${temporada.fim?.slice(0, 4)} · rodada atual ${temporada.rodadaAtual ?? '—'}`
        : '';
      renderizarSeguidosDaLiga(liga.code);
    } catch (erro) {
      secao.querySelector('.liga-section__seguidos').innerHTML = `<p class="liga-section__erro">${erro.message}</p>`;
    }
  }

  atualizarTicker();
}

/** Mostra a seção da liga escolhida e esconde as demais (comportamento de abas). */
function selecionarLiga(codigoLiga) {
  document.querySelectorAll('#ligaTabs .liga-tab').forEach((botao) => {
    botao.setAttribute('aria-selected', String(botao.dataset.liga === codigoLiga));
  });
  secoesPorLiga.forEach((secao, codigo) => {
    secao.classList.toggle('liga-section--oculta', codigo !== codigoLiga);
  });
}

/** Renderiza, dentro da seção da liga, apenas os clubes que o usuário segue. */
function renderizarSeguidosDaLiga(codigoLiga) {
  const secao = secoesPorLiga.get(codigoLiga);
  const info = clubesPorLiga.get(codigoLiga);
  if (!secao || !info) return;

  const grid = secao.querySelector('.liga-section__seguidos');
  const vazio = secao.querySelector('.liga-section__vazio');

  const clubesSeguidos = info.clubes.filter((c) => isSeguido(c.id));

  if (clubesSeguidos.length === 0) {
    grid.innerHTML = '';
    vazio.hidden = false;
    return;
  }

  vazio.hidden = true;
  grid.innerHTML = '';
  clubesSeguidos.forEach((clube) => grid.appendChild(criarCardClube(clube, info.liga, codigoLiga)));
}

function criarCardClube(clube, liga, codigoLiga) {
  const template = document.getElementById('tpl-clube-card');
  const card = template.content.cloneNode(true).querySelector('.clube-card');

  card.querySelector('.clube-card__escudo').src = clube.escudo || '';
  card.querySelector('.clube-card__escudo').alt = clube.nome;
  card.querySelector('.clube-card__nome').textContent = clube.nomeCurto || clube.nome;

  const botaoSeguir = card.querySelector('.clube-card__seguir');
  const painelProximo = card.querySelector('.clube-card__proximo');
  botaoSeguir.setAttribute('aria-pressed', String(isSeguido(clube.id)));
  botaoSeguir.title = isSeguido(clube.id) ? 'Deixar de seguir' : 'Seguir clube';

  const atualizarProximo = async () => {
    if (!isSeguido(clube.id)) {
      painelProximo.hidden = true;
      return;
    }
    painelProximo.hidden = false;
    painelProximo.querySelector('.clube-card__proximo-confronto').textContent = 'Carregando…';
    painelProximo.querySelector('.clube-card__proximo-data').textContent = '';
    try {
      const { jogos } = await buscarJson(`${API}/clubes/${clube.id}/jogos?limite=1`);
      const proximo = jogos[0];
      if (!proximo) {
        painelProximo.querySelector('.clube-card__proximo-confronto').textContent = 'Sem jogos agendados no momento';
        painelProximo.querySelector('.clube-card__proximo-data').textContent = '';
        return;
      }
      painelProximo.querySelector('.clube-card__proximo-confronto').textContent =
        `${proximo.mandante.sigla || proximo.mandante.nome} x ${proximo.visitante.sigla || proximo.visitante.nome}`;
      painelProximo.querySelector('.clube-card__proximo-data').textContent =
        `${formatarData(proximo.dataHora)} · ${proximo.competicao?.nome || ''}`;
    } catch (erro) {
      painelProximo.querySelector('.clube-card__proximo-confronto').textContent = 'Não foi possível carregar';
      painelProximo.querySelector('.clube-card__proximo-data').textContent = erro.message;
    }
  };

  botaoSeguir.addEventListener('click', async () => {
    const clubeParaSalvar = { id: clube.id, liga: codigoLiga, nome: clube.nome, nomeCurto: clube.nomeCurto, escudo: clube.escudo };
    if (isSeguido(clube.id)) {
      await deixarDeSeguir(clube.id);
    } else {
      await seguir(clubeParaSalvar);
    }
    botaoSeguir.setAttribute('aria-pressed', String(isSeguido(clube.id)));
    botaoSeguir.title = isSeguido(clube.id) ? 'Deixar de seguir' : 'Seguir clube';
    await atualizarProximo();
    renderizarSeguidosDaLiga(codigoLiga);
    atualizarTicker();
  });

  atualizarProximo();
  return card;
}

// ---------- Modal "escolher clubes" ----------
function abrirModalClubes(liga) {
  const modal = document.getElementById('modalClubes');
  const info = clubesPorLiga.get(liga.code);

  modal.style.setProperty('--liga-cor', liga.corPrimaria);
  document.getElementById('modalClubesEyebrow').textContent = `${liga.bandeira} ${liga.pais} · ${liga.code}`;
  document.getElementById('modalClubesTitulo').textContent = `Escolher clubes — ${liga.nome}`;

  const grid = document.getElementById('modalClubesGrid');
  grid.innerHTML = '';

  if (!info) {
    grid.innerHTML = '<p class="liga-section__erro">Clubes ainda não carregados. Tente novamente em instantes.</p>';
  } else {
    info.clubes.forEach((clube) => grid.appendChild(criarCardClube(clube, liga, liga.code)));
  }

  modal.showModal();
}

function configurarModal() {
  const modal = document.getElementById('modalClubes');
  modal.querySelector('.modal-clubes__fechar').addEventListener('click', () => modal.close());
  modal.addEventListener('click', (evento) => {
    // fecha ao clicar fora da área do próprio dialog (no backdrop)
    const areaConteudo = modal.getBoundingClientRect();
    const dentro =
      evento.clientY >= areaConteudo.top &&
      evento.clientY <= areaConteudo.bottom &&
      evento.clientX >= areaConteudo.left &&
      evento.clientX <= areaConteudo.right;
    if (!dentro) modal.close();
  });
}

// ---------- Ticker (assinatura visual) ----------
async function atualizarTicker() {
  const track = document.getElementById('tickerTrack');
  const lista = Array.from(seguidos.values());
  if (lista.length === 0) {
    track.innerHTML = '<span class="ticker__empty">Siga um clube em qualquer liga abaixo para ver o próximo jogo dele aqui ⚽</span>';
    return;
  }

  const itens = await Promise.all(
    lista.map(async (clube) => {
      try {
        const { jogos } = await buscarJson(`${API}/clubes/${clube.id}/jogos?limite=1`);
        const proximo = jogos[0];
        if (!proximo) return `<span class="ticker-item"><b>${clube.nomeCurto}</b> · sem jogos agendados</span>`;
        return `<span class="ticker-item"><b>${clube.nomeCurto}</b> ${proximo.mandante.sigla || ''} x ${proximo.visitante.sigla || ''} — ${formatarData(proximo.dataHora)}</span>`;
      } catch {
        return `<span class="ticker-item"><b>${clube.nomeCurto}</b> · indisponível no momento</span>`;
      }
    })
  );
  track.innerHTML = itens.join('<span aria-hidden="true">•</span>');
}

// ---------- Seleção Brasileira ----------
async function renderizarSelecao() {
  const listaJogos = document.getElementById('selecaoJogos');
  const gridCompeticoes = document.getElementById('selecaoCompeticoes');

  try {
    const resultado = await buscarJson(`${API}/selecao/jogos`);
    if (!resultado.disponivel) {
      listaJogos.innerHTML = `<li class="aviso">${resultado.motivo}</li>`;
    } else if (resultado.jogos.length === 0) {
      listaJogos.innerHTML = '<li class="aviso">Nenhum jogo anunciado no momento.</li>';
    } else {
      listaJogos.innerHTML = resultado.jogos
        .map(
          (jogo) => `
        <li class="jogo-item">
          <div>
            <p class="jogo-item__confronto">${jogo.mandante} x ${jogo.visitante}</p>
            <p class="jogo-item__competicao">${jogo.competicao}${jogo.local ? ' · ' + jogo.local : ''}</p>
          </div>
          <div class="jogo-item__data">${formatarData(jogo.dataHora)}</div>
        </li>`
        )
        .join('');
    }
  } catch (erro) {
    listaJogos.innerHTML = `<li class="aviso">${erro.message}</li>`;
  }

  try {
    const competicoes = await buscarJson(`${API}/selecao/competicoes`);
    gridCompeticoes.innerHTML = competicoes
      .map(
        (c) => `
      <article class="competicao-card">
        <p class="competicao-card__nome">${c.nome} · ${c.edicao}</p>
        <p class="competicao-card__meta">${c.sede}</p>
        <p class="competicao-card__periodo">${c.periodoPrevisto}</p>
      </article>`
      )
      .join('');
  } catch (erro) {
    gridCompeticoes.innerHTML = `<p class="aviso">${erro.message}</p>`;
  }
}

// ---------- Boot ----------
(async function iniciar() {
  configurarModal();
  document.querySelectorAll('[data-tab-liga]').forEach((link) => {
    link.addEventListener('click', () => selecionarLiga(link.dataset.tabLiga));
  });
  await carregarSeguidos();
  renderizarLigas();
  renderizarSelecao();
})();
