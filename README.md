A portal for following clubs from **La Liga**, the **Premier League**, and the **Brasileirão Série A**,
plus a section dedicated to the **Brazilian men's national team** (covering upcoming matches
and major tournaments: the World Cup, Copa América, and the Olympic Games).

All club and match data is fetched in real-time from
[football-data.org](https://www.football-data.org) — nothing is hardcoded or
pre-loaded; the backend queries the source anew with every visit/refresh
(utilizing a short-lived in-memory cache to avoid exceeding request limits).

## Stack

- **Backend:** Node.js + Express (`server/`)
- **Frontend:** HTML + CSS + vanilla JavaScript, with no build step (`client/`)
- **Data Source:** football-data.org API v4

## How to run

1. Obtain a free API key at https://www.football-data.org/client/register
(the free tier covers La Liga, the Premier League, the Brasileirão, and the World Cup).
2. Set up the backend:
```bash
cd server
cp .env.example .env
# edit .env and paste your token into FOOTBALL_DATA_TOKEN
npm install
npm start
```
3. Open http://localhost:3000 — the Express server handles the frontend as well,
so no separate process is required. ## Structure

```
server/
src/
config.js              # leagues, colors, international competitions
index.js                # Express server (API + static files)
services/
footballDataClient.js # HTTP client with error handling/rate limiting
ligaService.js         # clubs by league + upcoming matches per club
selecaoService.js      # handles the national team and fetches its matches
routes/
ligas.js, clubes.js, selecao.js
util/cache.js            # in-memory cache with TTL
client/
index.html, styles.css, app.js
```

## API Endpoints

| Route | Description |
|---|---|
| `GET /api/ligas` | Lists the 3 supported leagues |
| `GET /api/ligas/:codigo/clubes` | First-division clubs for the current season (`PD`, `PL`, `BSA`) |
| `GET /api/clubes/:id/jogos?limite=5` | Upcoming scheduled matches for a specific club |
| `GET /api/selecao/jogos` | Upcoming scheduled matches for the Brazilian national team |
| `GET /api/selecao/competicoes` | World Cup, Copa América, and the Olympics (men's) |
| `GET /api/seguidos` | Lists the clubs you follow |
| `POST /api/seguidos` | Adds a club to your followed list (`{ id, liga, nome, nomeCurto, escudo }`) |
| `DELETE /api/seguidos/:id` | Removes a club from your followed list |

## How the "follow a club" feature works

The three leagues are organized into **tabs** (La Liga / Premier League /
Brasileirão) — only one is visible at a time. This prevents the screen from
having large, empty spaces when you only follow a few clubs. The links at the top of the
page also open the corresponding tab.

Within each tab, you can select which clubs you wish to follow using the
**"Choose clubs"** button, which opens a modal containing all the clubs in that
league.

The list of followed clubs is saved on the backend as plain text in the file
`server/data/seguidos.txt` (a simple JSON array—no database is used).
This data powers:

- the **league section**, which displays only the clubs you have chosen to follow
(including a button to open the modal and add more);
- the **club card**, which shows the next upcoming match;
- the **ticker at the top of the page**, which displays the next scheduled match
for all followed clubs and updates whenever the list changes.

> Since this is a single file on the server, the list of followed clubs is the
> same for everyone accessing the portal (there is no login or individual user
> system). Supporting multiple users would require switching to a database
> with authentication.

## Known limitations of the data source (important)

- The **free** tier of football-data.org covers LaLiga, the Premier League,
the Brasileirão, and the World Cup—which is why these competitions are
available at no cost. If the API returns a "resource not available in the
current plan" error, it indicates that the token is missing or invalid, or
that the requested endpoint is not included in the current plan.
- The **Brazilian National Team** is located dynamically (the team is searched
for within the list of participants for the World Cup or Libertadores in the
API catalog), as there is no dedicated, static endpoint for "national teams." 
Outside of World Cup or qualifying windows, the API may not return the
team; in such cases, the frontend displays a clear notification instead of
breaking. - **Copa América** and the **Olympic Games** do not have consistent schedule coverage in the free version of football-data.org. The module is already set up to integrate another source (or a paid plan)—you simply need to populate the `codigoFootballData` field for each competition in `server/src/config.js` and make adjustments to `selecaoService.js`. In the meantime, the card displays the expected edition and timeframe.

## Quick Customization

- League colors and names: `server/src/config.js` → `LEAGUES` object.
- National team competitions: `server/src/config.js` → `COMPETICOES_INTERNACIONAIS`.
- Visual identity (color palette, typography, ticker): `client/styles.css`.
