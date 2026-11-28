import JobAction = require('../../server/game/jobaction.js');
import ThenClauseAbility = require('../../server/game/ThenClauseAbility.js');
import type {JobCard, JobGame} from '../../server/game/types/jobs.js';
import type {ActionPlayer} from '../../server/game/types/cardActions.js';
interface Card extends JobCard<Player> {code: string}
interface Player extends Omit<ActionPlayer<Card>, 'getOpponent'> {id: string; getOpponent(): Player}
interface Game extends JobGame<Card, Player> {round: number}
interface Parent {game: Game; player: Player; source: Card; sequence: number}
interface Event {resolved: boolean; value: number}
export function checkJobs(game: Game, player: Player, card: Card, parent: Parent, event: Event): void {
    const job = new JobAction<Card, Player, Game>(game, card, {
        onSuccess: (result, context) => context?.source.code === result.mark.code,
        leaderCondition: leader => !!leader.canLeadJob?.(player)
    });
    const context = job.createContext(player);
    context.costs.bootLeader = card;
    job.startJob(card, card, context);
    const then = new ThenClauseAbility<Card, Player, Game, Parent, Event>( {
        condition: value => value.event.resolved && value.parentContext.sequence > 0,
        handler: value => value.source.code
    });
    const child = then.createContext(parent, event);
    const identity: typeof then | undefined = child.ability;
    const count: number = child.event.value;
    const sequence: number = child.parentContext.sequence;
    void [identity, count, sequence];
    // @ts-expect-error Jobs need success callbacks.
    new JobAction<Card, Player, Game>(game, card, {});
    // @ts-expect-error Stored boot leaders preserve source card types.
    context.costs.bootLeader = player;
    // @ts-expect-error Then conditions retain event payloads.
    new ThenClauseAbility<Card, Player, Game, Parent, Event>({condition: value => value.event.missing});
    // @ts-expect-error Parent contexts retain their required sequence data.
    then.createContext({game, player, source: card}, event);
}
