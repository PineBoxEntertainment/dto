import AbilityResolver = require('../../server/game/gamesteps/abilityresolver.js');
import AbilityChoicePrompt = require('../../server/game/gamesteps/AbilityChoicePrompt.js');
import type { ResolverCard, ResolverPlayer, ResolverContext, ResolverAbility, ResolverGame } from '../../server/game/types/resolution.js';

interface Card extends ResolverCard<Card> {
    code: string;
    createSnapshot(): {code: string; booted: boolean};
}
interface Player extends ResolverPlayer<Card> { id: string }
interface Choices {target: Card; dude: Card}
interface Context extends ResolverContext<Card, Player, Choices> { source: Card; round: number }
interface Ability extends ResolverAbility<Context, Card, Player, Choices> { id: string }
interface Game extends ResolverGame<Card, Player, Context, Ability, Choices> { id: string }
type Assert<T extends true> = T;
type IsTyped<T> = 0 extends (1 & T) ? false : true;
type Resolver = AbilityResolver<Card, Player, Choices, Context, Ability, Game, string>;
export type TargetResultsRemainTyped = Assert<IsTyped<NonNullable<Resolver['targetResults']>[number]['value']>>;
export type ContextsRemainTyped = Assert<IsTyped<Resolver['context']>>;
export type NamesRemainCorrelated = Assert<NonNullable<Resolver['targetResults']>[number]['name'] extends keyof Choices ? true : false>;

export function verifyAbilityResolution(game: Game, ability: Ability, context: Context, player: Player): void {
    const resolver = new AbilityResolver<Card, Player, Choices, Context, Ability, Game, string>(game, ability, context);
    const id: string = resolver.ability.id;
    const snapshot: {code: string; booted: boolean} | undefined = resolver.context.cardStateWhenInitiated;
    const target: Card | Card[] | null | undefined = context.targets.getTarget('dude');
    resolver.onMenuCommand(player, 'done', 'choose', 'id');
    game.raiseEvent('onAbilityResolutionStarted', {ability, context}, event => {
        const round: number = event.context.round;
        const id: string = event.ability.id;
        void [round, id];
    });
    const choiceGame = { getPlayers: () => [player], isSolo: () => false, getPlayerByName: () => player,
        queueStep: resolver.queueStep.bind(resolver), promptWithMenu: () => {},
        addAlert: game.addAlert.bind(game), addMessage: game.addMessage.bind(game) };
    new AbilityChoicePrompt<Card, Player, Context>(choiceGame, context, [{text: 'First', handler: ctx => ctx.round}]);
    void [id, snapshot, target];

    // @ts-expect-error Input dispatch retains player identity.
    resolver.onCardClicked(context.source, context.source);
    // @ts-expect-error Input dispatch retains card identity.
    resolver.onCardClicked(player, player);
    // @ts-expect-error Menu argument types remain correlated.
    resolver.onMenuCommand(player, 3);
    // @ts-expect-error Cancellation reasons use the implemented reason names.
    resolver.cancelReason = 'cost';
    // @ts-expect-error Resolution stages reject invented values.
    resolver.context.resolutionStage = 'pay';
    // @ts-expect-error Named target result names match the context's target schema.
    resolver.targetResults?.push({name: 'missing'});
    // @ts-expect-error Snapshot values retain the source's declared shape.
    resolver.context.cardStateWhenInitiated = {code: 'card'};
    // @ts-expect-error Resolution event payloads retain player/card separation.
    game.raiseEvent('onCardAbilityInitiated', {player: context.source, source: context.source, ability, targets: []});
    // @ts-expect-error Ability event payloads require the context.
    game.raiseEvent('onAbilityResolutionFinished', {ability});
    // @ts-expect-error Event names are restricted to this capability map.
    game.raiseEvent('onUnknownAbilityEvent', {ability, context});
    // @ts-expect-error Choice handlers retain their concrete context fields.
    new AbilityChoicePrompt<Card, Player, Context>(choiceGame, context, [{text: 'First', handler: ctx => ctx.missing}]);
}
