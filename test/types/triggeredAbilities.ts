import CardReaction = require('../../server/game/cardreaction.js');
import CardTraitReaction = require('../../server/game/cardtraitreaction.js');
import TriggeredAbilityContext = require('../../server/game/TriggeredAbilityContext.js');
import type { AbilityTriggerEvent, ReactionPlayer, ReactionCard, TraitReactionCard, TriggerGame } from '../../server/game/types/triggeredAbilities.js';

interface Card extends TraitReactionCard<Player> {code: string}
interface Player extends Omit<ReactionPlayer<Card>, 'getOpponent'> {id: string; getOpponent(): Player}
interface DrawEvent extends AbilityTriggerEvent {
    name: 'onDraw';
    amount: number;
    card: Card;
    replaceHandler(handler: (event: DrawEvent) => unknown): void;
}
interface Game extends TriggerGame<Card, Player, DrawEvent> {round: number}
type Assert<T extends true> = T;
type IsTyped<T> = 0 extends (1 & T) ? false : true;
type Reaction = CardReaction<Card, Player, DrawEvent, Game, 'chosen'>;
export type TriggerEventsRemainTyped = Assert<IsTyped<Parameters<Reaction['eventHandler']>[0]>>;
export type CostContextsRemainTyped = Assert<IsTyped<Parameters<Reaction['cost'][number]['canPay']>[0]>>;
export type ContextEventsRemainTyped = Assert<IsTyped<ReturnType<Reaction['createContext']>[number]['event']>>;

export function checkTriggeredAbilities(game: Game, player: Player, card: Card, event: DrawEvent): void {
    const ability = new CardReaction<Card, Player, DrawEvent, Game, 'chosen'>(game, card, {
        when: {onDraw: trigger => trigger.amount > 0 && trigger.card.code === card.code},
        player: chosen => chosen.id === player.id,
        targets: {chosen: {cardCondition: target => target.code === card.code}},
        title: context => String(context.event.amount),
        handler: context => context.replaceHandler(trigger => trigger.amount),
        cost: {canPay: context => context.game.round > 0, pay: context => context.source.code}
    });
    const context = ability.createContext(event)[0];
    const amount: number = context.event.amount;
    const round: number = context.game.round;
    const code: string = context.source.code;
    const id: string = context.player.id;
    const identity: Reaction | undefined = context.ability;
    context.replaceHandler(trigger => trigger.card.code);
    ability.eventHandler(event);
    game.on('onDraw:reaction', trigger => trigger.amount);
    ability.meetsRequirements(context);
    new CardTraitReaction<Card, Player, DrawEvent, Game>(game, card, {when: {onDraw: trigger => trigger.amount > 0}, handler: () => true});
    const direct = new TriggeredAbilityContext<Game, Player, Card, Reaction, DrawEvent>({game, player, source: card, ability, event});
    direct.replaceHandler(trigger => trigger.amount);
    void [amount, round, code, id, identity];

    // @ts-expect-error Trigger conditions retain payload fields.
    new CardReaction<Card, Player, DrawEvent, Game>(game, card, {when: {onDraw: trigger => trigger.missing}, handler: () => true});
    // @ts-expect-error Defined trigger names match the supplied event shape.
    new CardReaction<Card, Player, DrawEvent, Game>(game, card, {when: {onMissing: () => true}, handler: () => true});
    // @ts-expect-error Handler contexts retain their source identity.
    new CardReaction<Card, Player, DrawEvent, Game>(game, card, {handler: context => context.source.id});
    // @ts-expect-error Context creation requires the complete trigger payload.
    ability.createContext({name: 'onDraw', cancelled: false, cancel: () => {}});
    // @ts-expect-error Replacement handlers receive the original typed event.
    context.replaceHandler((wrong: {missing: boolean}) => wrong.missing);
    // @ts-expect-error Event subscriptions retain trigger payloads.
    game.on('onDraw:reaction', (wrong: {missing: boolean}) => wrong.missing);
    // @ts-expect-error Named target definitions reject undeclared names.
    new CardReaction<Card, Player, DrawEvent, Game, 'chosen'>(game, card, {targets: {missing: {}}, handler: () => true});
    // @ts-expect-error Card/player dispatch identities remain distinct.
    ability.playerFunc(card);
    // @ts-expect-error Trigger checks use declared event names (plus the default setup trigger).
    ability.triggersFor('onMissing');
    // @ts-expect-error Forced traits require the trait-blanking capability.
    new CardTraitReaction<ReactionCard<Player>, Player, DrawEvent, Game>(game, card, {handler: () => true});
}
