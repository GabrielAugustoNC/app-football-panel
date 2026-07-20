# Central do Futebol

Portal para acompanhar clubes de **LaLiga**, **Premier League** e **Brasileirão Série A**,
além de um módulo dedicado à **Seleção Brasileira masculina** (próximos jogos e as
principais competições: Copa do Mundo, Copa América e Jogos Olímpicos).

Todos os dados de clubes e jogos são buscados em tempo real na
[football-data.org](https://www.football-data.org) — nada fica "hardcoded" nem
pré-carregado; a cada visita/atualização o backend consulta a fonte novamente
(com um cache curto em memória só para não estourar o limite de requisições).

## Stack

- **Backend:** Node.js + Express (`server/`)
- **Frontend:** HTML + CSS + JavaScript puro, sem build step (`client/`)
- **Fonte de dados:** football-data.org API v4

## Como rodar

1. Crie uma chave gratuita em https://www.football-data.org/client/register
   (plano free já cobre LaLiga, Premier League, Brasileirão e Copa do Mundo).
2. Configure o backend:
   ```bash
   cd server
   cp .env.example .env
   # edite .env e cole seu token em FOOTBALL_DATA_TOKEN
   npm install
   npm start
   ```
3. Abra http://localhost:3000 — o próprio Express já serve o frontend, não
   precisa de um segundo processo.

## Estrutura

```
server/
  src/
    config.js              # ligas, cores, competições internacionais
    index.js                # servidor Express (API + estáticos)
    services/
      footballDataClient.js # cliente HTTP com tratamento de erros/rate limit
      ligaService.js         # clubes por liga + próximos jogos por clube
      selecaoService.js      # resolve o time da Seleção e busca seus jogos
    routes/
      ligas.js, clubes.js, selecao.js
    util/cache.js            # cache em memória com TTL
client/
  index.html, styles.css, app.js
```

## Endpoints da API

| Rota | Descrição |
|---|---|
| `GET /api/ligas` | Lista as 3 ligas suportadas |
| `GET /api/ligas/:codigo/clubes` | Clubes da 1ª divisão na temporada atual (`PD`, `PL`, `BSA`) |
| `GET /api/clubes/:id/jogos?limite=5` | Próximos jogos agendados de um clube |
| `GET /api/selecao/jogos` | Próximos jogos anunciados da Seleção Brasileira |
| `GET /api/selecao/competicoes` | Copa do Mundo, Copa América e Olimpíadas (masculino) |
| `GET /api/seguidos` | Lista os clubes seguidos |
| `POST /api/seguidos` | Adiciona um clube aos seguidos (`{ id, liga, nome, nomeCurto, escudo }`) |
| `DELETE /api/seguidos/:id` | Remove um clube dos seguidos |

## Como funciona o "seguir clube"

As três ligas ficam organizadas em **abas** (LaLiga / Premier League /
Brasileirão) — só uma fica visível por vez, o que evita a tela ficar com
espaços vazios enormes quando você segue poucos clubes. Os links no topo da
página também abrem a aba correspondente.

Dentro de cada aba, você escolhe quais clubes quer acompanhar através do
botão **"Escolher clubes"**, que abre um modal com todos os clubes daquela
liga.

A lista de seguidos é salva no backend, em texto puro, no arquivo
`server/data/seguidos.txt` (um array JSON simples — sem banco de dados).
Isso alimenta:

- a **seção da liga**, que passa a mostrar só os clubes seguidos (com botão
  para abrir o modal e seguir mais);
- o **card do clube**, com o próximo jogo;
- a **fita no topo da página** ("ticker"), com o próximo compromisso de todos
  os clubes seguidos, atualizada sempre que a lista muda.

> Como é um arquivo único no servidor, os clubes seguidos são os mesmos para
> quem acessar o portal (não há login/usuários separados). Para múltiplos
> usuários seria necessário trocar por um banco de dados com autenticação.

## Limitações conhecidas da fonte de dados (importante)

- O plano **gratuito** da football-data.org cobre LaLiga, Premier League,
  Brasileirão e a Copa do Mundo — por isso essas competições funcionam sem
  custo. Caso a API responda "recurso não disponível no plano atual", é sinal
  de token ausente/inválido ou de um endpoint fora do plano contratado.
- A **Seleção Brasileira** é localizada dinamicamente (o time é procurado
  dentro do elenco de participantes da Copa do Mundo/Libertadores no
  catálogo da API), pois não existe um endpoint fixo de "seleções nacionais".
  Fora de janelas de Copa/Eliminatórias, é possível que a API não retorne o
  time; nesse caso o frontend mostra um aviso claro em vez de quebrar.
- **Copa América** e **Jogos Olímpicos** não têm cobertura estável de
  calendário na football-data.org gratuita. O módulo já está preparado para
  plugar outra fonte (ou um plano pago) bastando preencher o campo
  `codigoFootballData` de cada competição em `server/src/config.js` e ajustar
  `selecaoService.js`; enquanto isso, o card mostra a edição e o período
  previstos.

## Personalização rápida

- Cores e nomes das ligas: `server/src/config.js` → objeto `LEAGUES`.
- Competições da Seleção: `server/src/config.js` → `COMPETICOES_INTERNACIONAIS`.
- Identidade visual (paleta, tipografia, ticker): `client/styles.css`.

## Subindo para o GitHub

O repositório já vem inicializado (`git init` + primeiro commit) e com um
`.gitignore` cuidando do que **não** deve ir para o Git:

- `server/node_modules/` (reinstalado com `npm install`)
- `server/.env` (contém seu token pessoal da football-data.org — nunca versione isso)
- `server/data/*.txt` (dados locais dos clubes seguidos; cada instalação gera o seu)

Para publicar num repositório remoto:

```bash
git remote add origin git@github.com:SEU_USUARIO/central-do-futebol.git
git branch -M main
git push -u origin main
```

Se preferir HTTPS em vez de SSH, use
`https://github.com/SEU_USUARIO/central-do-futebol.git` no `git remote add`.

> Dica: depois de clonar em outra máquina, o passo a passo continua o mesmo
> da seção "Como rodar" acima — criar o `.env` a partir do `.env.example` e
> rodar `npm install`.
