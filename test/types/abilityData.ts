import AbilityContext = require('../../server/game/AbilityContext.js');
import AbilityChoiceSelection = require('../../server/game/AbilityChoiceSelection.js');
import ResolvedTargets = require('../../server/game/gamesteps/ResolvedTargets.js');
import AbilityMessage = require('../../server/game/AbilityMessage.js');
import EventRegistrar = require('../../server/game/eventregistrar.js');
import AbilityUsage = require('../../server/game/abilityusage.js');
import { EventEmitter } from 'node:events';

type Card = { code: string; booted: boolean; parent?: Card };
type Player = { name: string };
type Costs = { boot: Card | Card[]; ghostrock: number };
type Targets = { target: Card; opponent: Player };
type Context = AbilityContext<{ round: number }, Player, Card, { title: string }, Costs, Targets>;
type Assert<T extends true> = T;
type IsTyped<T> = 0 extends (1 & T) ? false : true;
export type CostHistoryIsTyped = Assert<IsTyped<Context['costValues']['ghostrock']>>;
export type SelectedCardsAreCards = Assert<ReturnType<ResolvedTargets<{ target: Card }>['getSelectedCards']> extends Card[] ? true : false>;
export type CardParentIsTyped = Assert<IsTyped<NonNullable<Context['costs']['savedCardsInfo']>[number]['parent']>>;

export function verifyAbilityData(current: Context): void {
    const history: Card[] = current.getCostValuesFor('boot');
    const numeric: number[] = current.getCostValuesFor('ghostrock');
    current.addCost('ghostrock', 2);
    current.addCost('boot', current.source);
    current.resolutionStage = 'target';
    current.saveCostCardsInfo([current.source]);
    const parent: Card | undefined = current.costs.savedCardsInfo![0].parent;
    void [history, numeric, parent];
    AbilityMessage.create<Context>({ format: '{source} in {round}', args: { round: ctx => ctx.game.round } });
    const registrar = new EventRegistrar(new EventEmitter(), { count: 0, changed(value: number) {
        this.count += value;
    } });
    registrar.register(['changed', { arbitraryEvent: 'changed' }]);
    const chosen = new AbilityChoiceSelection<Card, Player, 'target'>({ name: 'target', choosingPlayer: current.player, eligibleChoices: [current.source] });
    current.targets.setSelections([chosen]);
    const target: Card | Card[] | null | undefined = current.targets.getTarget('target');
    const cards: Card[] = current.targets.getSelectedCardsByName('target');
    void [target, cards];
    // @ts-expect-error Numeric cost slots retain their value type.
    current.addCost('ghostrock', current.source);
    // @ts-expect-error Unknown cost names are rejected by a declared schema.
    current.addCost('misspelled', 1);
    // @ts-expect-error Card-cost histories do not contain strings.
    current.getCostValuesFor('boot').push('card');
    // @ts-expect-error Reserved snapshot storage is not a payable cost name.
    current.addCost('savedCardsInfo', []);
    // @ts-expect-error Resolution stages retain the engine's literal values.
    current.resolutionStage = 'unknown';
    // @ts-expect-error A selection for cards cannot resolve to a player.
    chosen.resolve(current.player);
    // @ts-expect-error Named targets must exist in the declared schema.
    current.targets.getTarget('misspelled');
    // @ts-expect-error Target schemas cannot expose lifecycle state as a named target.
    new ResolvedTargets<{ selections: Card }>().getTarget('selections');
    // @ts-expect-error Choosing-player identity retains its declared shape.
    current.targets.getTargetsForPlayer('Alice');
    // @ts-expect-error Context callbacks retain the source-card type.
    AbilityMessage.create<Context>({ format: '{source}', args: { value: ctx => ctx.source.nonexistent } });
    // @ts-expect-error Custom message argument values must be callbacks.
    AbilityMessage.create<Context>({ format: '{value}', args: { value: 2 } });
    // @ts-expect-error Non-method properties cannot be bound as event handlers.
    registrar.register(['count']);
    // @ts-expect-error Event-to-method mappings reject nonexistent methods.
    registrar.register([{ event: 'missing' }]);
    // @ts-expect-error Usage limits cannot be strings.
    new AbilityUsage({ limit: 'once' });
}
