# Browser contract foundation

`contracts/` describes data after JSON serialization, independently of the server
checkout and its engine, database driver and HTTP/Socket.IO server declarations.
Use `import type` when consuming its interfaces.

| Module | Responsibility |
| --- | --- |
| `data.ts` | Card/pack data, deck validation, users/preferences, chat fragments, dates and IDs |
| `game.ts` | Game summaries, pending/running state, player/card/prompt views and narrowing helpers |
| `socket.ts` | Client/server event maps, command argument tuples, handoff, node status and the browser socket port |
| `api.ts` | API success/failure envelopes, core endpoint responses and request bodies |
| `transport.ts` | Installed browser Socket.IO connection options and Manager lifecycle events |

Dates and database IDs are strings in these contracts. No engine class, `Date`,
MongoDB `ObjectId`, Node global or server package is needed to import them.
Do not copy the server's storage types directly into the browser.

## Views and narrowing

Pending game state has `started` absent or false; a running game has `started:
true` and player card piles. Game-list summaries can describe either kind without
containing the complete board. Player prompt fields are optional because other
players/spectators are not entitled to the active player's prompt state.

`CardView` is a union of visible and reduced hidden views. Hidden cards have no
code/title. A face-down card may still be visible to its owner, so narrow with
`isVisibleCard`, which checks identity availability, rather than treating every
`facedown` value as proof that identity is missing. No synthetic discriminator is
added to wire data. Prompt arguments retain JSON values, while the command/menu
boundary preserves the server's explicitly heterogeneous `unknown` arguments.
Narrow those arguments when the corresponding interaction is converted.

`ClientEventArguments` and `GameCommandArguments` are tuple unions: selecting a
command selects its parameter types and argument order. Optional positional
arguments include `null` where Socket.IO's JSON arrays encode undefined slots.
The `ClientSocket` interface describes browser-facing operations. `transport.ts`
and `ReduxActions/transport.ts` describe the installed Manager surface and own
the exact listener cleanup for each lobby/game connection. Reconnect events come
from the Manager, while connect/disconnect and application events use the Socket.

The narrowing helpers accept already typed views. They are **not** runtime
validators for arbitrary network input. Reducers, actions, API middleware and store
setup are now strictly typed. `middleware/responses.ts` validates API success
envelopes and nested payloads before constructing reducer actions; HTTP errors are
narrowed from unknown. Socket views remain the server's wire-contract assumption,
backed by fixture/protocol tests, rather than complete runtime game-state decoding.
There are no blanket module declarations or `any` records covering game state.
The small jQuery, Socket.IO, deck-helper and Raven declarations describe only the
installed adapter boundaries. React Redux, transitions, typeahead and CAPTCHA
use their real package/DefinitelyTyped declarations. Notifications are local;
the application connector describes middleware-specific dispatch returns. The
browser environment check includes these
declarations and real action imports, while Node-only probes exclude them.

Forms/site components, account/admin pages, routing, deck editing and lobby/game
creation views are now strictly typed. Editable drafts may omit an outfit until
the user selects one; API save actions require it. Pending chat temporarily uses
a narrow props boundary to the shared JavaScript board message renderer until its
own conversion batch. The deck-helper declarations describe the installed package;
the helper and server repositories do not import client types.

## Compatibility checks

`npm run test:types` checks compiler environment separation, invalid props,
command argument errors in the socket port and action creators, request/success
pairing and hidden-card identity restrictions. It also verifies
that captured-payload checking rejects malformed handoffs and card responses.
The normal unit tests cover visible owner cards versus hidden card views.

`npm run test:contracts:server` compares outgoing command/event declarations and
incoming event names with the selected server sources. It also checks optional
JSON slots against the compiled server's actual validation functions. This is an
integration command: install/build the matching local server first. Select a
different checkout with `TOWNSQUARE_E2E_SERVER_ROOT`; the default is the parent DTO repository (`..`).
Do not run this command concurrently with a build that replaces the server's
`dist` directory.

The browser launcher builds that server and runs compatibility checks before
starting test services. During the real game-start test it captures eight payload
samples: card data, packs, decks, restricted lists, login, pending state, running
state and handoff. API payloads and polling/WebSocket packets are checked with the
actual TypeScript compiler against browser contracts. Constrained generic
assignments permit extra server fields without casting away required types.
Only one representative card from the card catalogue is included in this check.

Wire samples stay in ignored per-run output directories, with access/refresh and
handoff tokens replaced by fixture strings. They come from disposable test
accounts; no live user credentials are used. Type checking never requires a
runtime import from the server into application code, or changes the server's
protocol.

These checks cover initial game startup, not every card ability, prompt, shootout,
solo or spectator state. Extend the contract and fixtures alongside the affected
conversion batch when a legitimate payload variant appears. Keep unknown HTTP
error bodies explicit: HTTP errors need not use the normal `success` envelope.
Server declarations that describe incoming state as `unknown` are not evidence
that all game-state variants have been checked.
