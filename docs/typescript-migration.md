# DTO TypeScript migration

DTO now builds the lobby, game worker, browser client and tests from TypeScript 6.0.3. Use Node 24.x and npm 11.6.4. The client uses React and React DOM 19.3.1.

## Comparison and migration batches

| Component | Comparison point | DTO decision |
| --- | --- | --- |
| Server and tests | DTO `b81ec43` differed from the Townsquare common base `726dcafe` in 108 server and test files. The server migration reference was `6aee0cb7`. | Reused the Node 24 and ZeroMQ 6 baseline, strict compilation, typed services, engine, card batches, tests and packaging. Ported the 60 Whispers of War implementations from DTO, along with changes to existing cards and the engine. |
| Browser client | Against Townsquare client `f37ab46`, the only application source difference was the How to Play page. Other differences included the card back and repository workflows. The conversion reference was `93917c3`. | Replayed the client milestones in `client/`, retained the DTO help and Discord links, restored the card back, and connected version and socket contract checks to the server in the same checkout. |
| Card data | DTO's bundled tree differed in 34 files from Townsquare JSON data `87b8b5f`, including 27 pack files. | Kept the DTO JSON. The data validator runs the compiled server's parsers and checks card codes, pack membership and standalone deck references. |
| Deck helper | DTO and the migrated client use the published `townsquare-deck-helper` package. | Retained the package dependency and its locked version. DTO has no independent deck-helper source tree. |

The server and client retain their respective `ts conv #<milestone>.<batch>` commit subjects. The migration adds DTO batches for production and upkeep, shootout rank modifiers and casualties, deed placement and cancellation, card abilities, account and import tools, and the combined release. The registry fixture was captured from the JavaScript fork before conversion. The compiled registry must match all 1,036 codes and constructor names.

DTO awards a modified-versus-unmodified hand tie to the unmodified player. Two modified hands give an exact tie. Production runs before upkeep. Nightfall advances once when a player with an empty hand must discard everything. The tests exercise these fork rules. The 57 disabled Jasmine examples remain deferred.

## Install and run locally

From the DTO root, install and build both applications.

```sh
npm ci
npm --prefix client ci
npm run build
npm --prefix client run build
npm --prefix dtdb-data test
```

The lobby and game worker read the same configuration in `config/`. For a local game, run a compatible MongoDB instance and set `dbPath` to a dedicated DTO database. On an empty database, import DTO's cards and starter decks with the following commands. The card importer replaces the destination card and pack collections by default.

```sh
node dist/server/scripts/fetchdata.js --no-images
node dist/server/scripts/importstandalonedecks.js
```

Start each process in a separate terminal from the repository root.

| Process | Command |
| --- | --- |
| Lobby | `npm start` |
| Game worker | `npm run game` |
| Development client | `npm --prefix client start` |

Open [the local client](http://localhost:8080/play). For a packaged release, build both applications and run `node tools/package-runtime.js`. The resulting `.release/` contains the client, compiled server, static assets, DTO data and the production dependency lockfile.

## Verification and operations

Run `npm test` for server specifications, `npm run test:features` for local MongoDB-backed API scenarios, and `npm --prefix client test -- --runInBand` for the client suite. The GitHub workflow also runs type checks, lint, client tooling checks, release verification and packaging. A manually requested build produces an artifact for its selected commit.

For browser checks, build both applications, run `npm --prefix client run test:e2e:install`, then `npm --prefix client run test:e2e`. Set `TOWNSQUARE_E2E_MONGOD` to the MongoDB executable if it is outside the search path. Set `TOWNSQUARE_E2E_CLIENT_MODE=production` to exercise the packaged browser bundle. The runner creates a temporary database and stops its services when the suite finishes.

The importer accepts `--only-images`, `--only-pack`, `--except-pack`, `--no-replace-cards` and `--no-replace-packs`. The pack filters apply to image selection. The optional PTDB image source takes `--username` and `--password`. Its origin can be supplied through `DTO_PTDB_ORIGIN`. For local administrative account creation, set `DTO_NEW_USER_PASSWORD` and run `node dist/server/scripts/updateUser.js -a USERNAME`. The existing `-u USERNAME` operation grants administrative permissions in the selected database.

The former dev and production workflow entry points prepare the DTO runtime artifact. Selecting a DTO deployment target and testing it on that machine are separate release decisions.
