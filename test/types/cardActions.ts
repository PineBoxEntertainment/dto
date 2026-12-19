import CardAction = require('../../server/game/cardaction.js');
import type {ActionCard, ActionPlayer, ActionGame} from '../../server/game/types/cardActions.js';

interface Card extends ActionCard {code: string}
interface Player extends Omit<ActionPlayer<Card>, 'getOpponent'> {id: string; getOpponent(): Player}
interface Game extends ActionGame<Card, Player> {round: number}
type Action = CardAction<Card, Player, Game, 'chosen'>;
type Assert<T extends true> = T;
type IsTyped<T> = 0 extends (1 & T) ? false : true;
export type HandlerContextStaysTyped = Assert<IsTyped<Parameters<Action['executeHandler']>[0]>>;
export type CostContextStaysTyped = Assert<IsTyped<Parameters<Action['cost'][number]['canPay']>[0]>>;
export type ActivationContextStaysTyped = Assert<IsTyped<Action['activationContexts'][number]>>;
export type MenuArgumentStaysTyped = Assert<IsTyped<ReturnType<Action['getMenuItem']>['arg']>>;

export function checkCardActions(game: Game, player: Player, card: Card): void {
    const action = new CardAction<Card, Player, Game, 'chosen'>(game, card, {
        title: 'Typed action', playType: ['noon', 'shootout'], triggeringPlayer: 'owner',
        location: ['hand', 'play area'], repeatable: true, limit: 2,
        condition: context => context.player.id === player.id,
        ifCondition: context => context.game.round > 0,
        ifFailMessage: context => context.source.code,
        handler: context => context.targets.getTarget('chosen'),
        cost: {canPay: context => context.source.code === card.code, pay: context => context.player.id},
        targets: {chosen: {cardCondition: target => target.code === card.code}},
        actionContext: {card, gameAction: (target, context) => target.code === context.source.code ? 'moveDude' : ['boot', 'sendHome']}
    });
    const context = action.createContext(player);
    const identity: Action | undefined = context.ability;
    const source: Card = context.source;
    const currentGame: Game = context.game;
    const currentPlayer: Player = context.player;
    context.disableIcon = 'hourglass';
    context.abilityDeactivated = true;
    action.meetsRequirements(context);
    action.activationContexts.push(context);
    const menu = action.getMenuItem({index: 3}, player);
    const index: number = menu.arg.index;
    const method: 'doAction' = menu.method;
    void [identity, source, currentGame, currentPlayer, index, method];

    // @ts-expect-error Play types are game action types.
    new CardAction<Card, Player, Game>(game, card, {playType: 'react'});
    // @ts-expect-error Conditions retain source fields.
    new CardAction<Card, Player, Game>(game, card, {condition: value => value.source.id});
    // @ts-expect-error Costs retain the supplied game shape.
    new CardAction<Card, Player, Game>(game, card, {cost: {canPay: value => value.game.missing, pay: () => {}}});
    // @ts-expect-error Restriction callbacks receive the concrete card and context.
    new CardAction<Card, Player, Game>(game, card, {actionContext: {card, gameAction: value => value.missing}});
    // @ts-expect-error Named targets reject other names.
    new CardAction<Card, Player, Game, 'chosen'>(game, card, {targets: {missing: {}}});
    // @ts-expect-error Triggering permissions must be declared values.
    new CardAction<Card, Player, Game>(game, card, {triggeringPlayer: 'spectator'});
    // @ts-expect-error Menu arguments retain their supplied type.
    const wrong: string = menu.arg.index;
    // @ts-expect-error Activation/deactivation require player identities.
    action.deactivate(card);
    // @ts-expect-error Context state only allows known disabled icons.
    context.disableIcon = 'unknown';
    // @ts-expect-error Contexts cannot replace the game identity with a player.
    context.game = player;
    void wrong;
}
