import BaseAbility = require('../../server/game/baseability.js');
import PlayTypeAbility = require('../../server/game/playTypeAbility.js');
import type { SelectableCard } from '../../server/game/types/selectors.js';
import type { ChoosingPlayer } from '../../server/game/types/prompts.js';
import type { AbilityDefinitionContext, PlayTypeGame, PlayTypePlayer } from '../../server/game/types/abilityDefinitions.js';

interface Card extends SelectableCard { code: string }
interface Player extends Omit<ChoosingPlayer<Card>, 'getOpponent'>, PlayTypePlayer<Card> {
    id: string;
    getOpponent(): Player;
}
interface Game extends PlayTypeGame<Card, Player> { round: number }
interface Context extends AbilityDefinitionContext<Card, Player> {
    game: Game;
    source: Card;
    amount: number;
}
type Assert<T extends true> = T;
type IsTyped<T> = 0 extends (1 & T) ? false : true;
type Ability = BaseAbility<Card, Player, Context, 'victim' | 'other'>;
export type CostContextsRemainTyped = Assert<IsTyped<Parameters<Ability['cost'][number]['canPay']>[0]>>;
export type ActionContextsRemainTyped = Assert<IsTyped<Parameters<NonNullable<Ability['gameAction']>['createEvent']>[0]>>;
export type TargetNamesRemainTyped = Assert<Ability['targets'][number]['name'] extends 'victim' | 'other' | 'target' ? true : false>;

export function checkAbilityDefinitions(game: Game, context: Context, player: Player, card: Card): void {
    const ability = new BaseAbility<Card, Player, Context, 'victim' | 'other'>({
        cost: {canPay: ctx => ctx.amount > 0, pay: ctx => ctx.amount, resolve: ctx => ({resolved: true, value: ctx.source})},
        targets: {victim: {cardCondition: (target, ctx) => target.code === ctx.source.code}, other: {cardType: 'dude'}},
        handler: ctx => ctx.game.round,
        choosePlayer: (chosen, ctx) => chosen.id === ctx.player.id,
        message: {format: '{amount}', args: {amount: ctx => ctx.amount}},
        options: {skipCost: cost => cost.name === 'boot', callback: resolved => resolved.resetAbilityUsage()}
    });
    const value: {code: string} = ability.executeWithTemporaryContext(context, 'target', () => ({code: card.code}));
    const choices = ability.resolveTargets(context);
    const selected: Card | Card[] | null | undefined = choices[0]?.value;
    ability.selectAnotherTarget<Card>(player, context, {gameAction: 'boot', onSelect: (selectedPlayer, target) => {
        const id: string = selectedPlayer.id;
        const code: string = target.code;
        return [id, code];
    }});
    ability.selectAnotherTarget<Card[]>(player, context, {onSelect: (_selectedPlayer, cards) => cards.map(target => target.code)});
    const action = new PlayTypeAbility<Card, Player, Game, 'victim'>(game, card, {playType: ['noon', 'shootout'],
        handler: ctx => ctx.ability?.allowPlayer(ctx.player), targets: {victim: {cardCondition: target => target.code === card.code}}});
    const playContext = action.createContext(player);
    const round: number = playContext.game.round;
    const source: Card = playContext.source;
    const identity: PlayTypeAbility<Card, Player, Game, 'victim'> | undefined = playContext.ability;
    action.meetsRequirements(playContext);
    playContext.causedByPlayType = 'shootout';
    action.playTypePlayed(playContext);
    void [value, selected, round, source, identity];

    // @ts-expect-error Costs require a payment method.
    new BaseAbility<Card, Player, Context>({cost: {canPay: () => true}});
    // @ts-expect-error Cost callbacks retain their concrete context.
    new BaseAbility<Card, Player, Context>({handler: ctx => ctx.missing});
    // @ts-expect-error Named target definitions reject unknown names.
    new BaseAbility<Card, Player, Context, 'victim'>({targets: {other: {}}});
    // @ts-expect-error Special target shorthand is restricted to supported names.
    new BaseAbility<Card, Player, Context>({target: 'hand'});
    // @ts-expect-error Temporary stages retain resolution literals.
    ability.executeWithTemporaryContext(context, 'pay', () => true);
    // @ts-expect-error Redirect callbacks retain player/card identities.
    ability.selectAnotherTarget<Card>(card, context, {onSelect: () => true});
    // @ts-expect-error Single-card redirection does not silently become an array.
    ability.selectAnotherTarget<Card>(player, context, {onSelect: (_chosen, target) => target.map(item => item.code)});
    // @ts-expect-error Actions do not accept reaction-only play types.
    new PlayTypeAbility<Card, Player, Game>(game, card, {playType: 'react'});
    // @ts-expect-error Trigger permissions use implemented rule names.
    new PlayTypeAbility<Card, Player, Game>(game, card, {triggeringPlayer: 'stranger'});
    // @ts-expect-error Context factories retain player identity.
    action.createContext(card);
    // @ts-expect-error Action-handler adapters retain the concrete context.
    ability.buildGameAction({handler: (wrongContext: {missing: boolean}) => wrongContext.missing});
}
