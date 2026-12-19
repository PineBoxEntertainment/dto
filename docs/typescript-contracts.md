# TypeScript contracts and retained adapters

Application modules, operational scripts, tests and Cucumber support code are
strict TypeScript 6.0.3. Both compiler projects reject JavaScript; the source-tree
guard prevents JavaScript from being silently omitted by the include patterns.
ESLint checks all intended sources and forbids explicit `any` and application
TypeScript suppression directives. Compile-only contract tests in `test/types`
contain explained `@ts-expect-error` cases and must continue to fail if those
invalid uses become accepted.

## Runtime boundaries

Static types do not validate data received from outside the process. Keep
validation and assertions confined to the boundary or capability they describe.

| Boundary | Contract and verification |
| --- | --- |
| HTTP/provider/database input | `server/api/validation.ts` and its consumers validate unknown input before using it. Collection document contracts describe stored shapes, including legacy null/missing values. |
| Socket.IO, JWT and ZeroMQ | `server/communication/validation.ts` validates directional commands and legacy payload variants. `serialize.ts` asserts the result of the actual JSON round trip as `Serialized<T>`; it is a wire transformation, not validation of an arbitrary object. |
| ZeroMQ compatibility | `zmqTransport.ts` wraps the bundled v5-compatible API, whose socket-option declarations expose `any`. Only the consumed frame/event/option surface is exported; native loopback tests exercise it. |
| Monk collections | `server/services/collection.ts` corrects only Monk 7's array-insert return overload using one localized assertion. The remaining bundled collection declarations are retained; service tests exercise single and multiple inserts. |
| Configuration | `server/config.ts` loads node-config after selecting its directory and adds the known-key interface. Local JSON is outside the compiler; consumers validate required values. This assertion does not prove every optional setting is configured. |
| Dynamic cards | `loadCards.ts` loads emitted CommonJS exports as `unknown`, checks constructor metadata and preserves duplicate-code precedence. Deck construction validates physical instances; the full registry is compared with its reviewed baseline. |
| Engine state and ability DSL | Narrow assertions connect generic event/selection/cost contracts after lifecycle checks. Prefer the concrete classes and `cardScripts.ts` guards. Do not cast an entire engine object to an open dictionary to satisfy one callback. |
| Standalone Node tools | Build/PM2 checks run directly from the repository root, outside the application build. Tests load their runtime exports through small explicit contracts and exercise those real functions. |

## Local dependency declarations

The files in `types` cover only the installed APIs consumed here. They are
deliberate compatibility adapters, not blanket `declare module` escape hatches.
Review them whenever the corresponding dependency is upgraded.

| Adapter | Why it remains |
| --- | --- |
| `cucumber.d.ts` | Typed callbacks and hooks for the retained Cucumber 4 support-code builder; exercised by the isolated account scenarios. |
| `lodash.d.ts`, `lodash-shuffle.d.ts`, `lodash-range.d.ts` | Narrow generic surfaces for the legacy helpers actually imported by the server/tests. |
| `pluralize.d.ts`, `uuid.d.ts` | The consumed CommonJS pluralization and UUID v1 callable APIs. |
| `pmx.d.ts` | IPC action callbacks distinguish one- and two-argument dispatch by function length; incoming command payloads remain unknown until checked. |
| `raven.d.ts` | Installed Raven 1 middleware and error-reporting methods used by this application. |
| `townsquare-deck-helper.d.ts` | Shared deck/card/event shapes for the existing separate JavaScript package. The client/helper packages need no language conversion to use the server. |

`skipLibCheck: true` remains necessary for legacy MongoDB 3 declarations. An audit
with it disabled on Node 24/TypeScript 6 reports generic-constraint and stream
override errors inside `@types/mongodb`, including the newer async-disposal
contract. It does not skip checking application `.ts` files. Upgrading the MongoDB
driver/Monk and their declaration relationship is a separate runtime change;
do not patch installed declarations or weaken application types to hide it.

`noUncheckedIndexedAccess` remains a follow-up strengthening task, not part of
the baseline `strict` migration. It needs a separate review of empty arrays,
ordered piles, dictionaries and third-party APIs. Existing boundary/selection
guards and compile-only contracts remain mandatory in the meantime.

See the [DTO migration guide](typescript-migration.md) for the fork-specific rules, verification and release workflow.
