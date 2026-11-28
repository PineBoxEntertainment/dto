import type {ActionCard, ActionGame, SelfActionPlayer, CardActionContext, CardActionProperties} from './cardActions.js';
import type {RedirectTargetEvent} from './abilityDefinitions.js';

export interface JobCard<Player> extends ActionCard {
    parent?: JobCard<Player> | null;
    canLeadJob(player: Player): boolean;
}
export interface JobResult<Card> {cancelled?: boolean; mark: Card}
export interface JobResultEvent<Card, Ability, Context> {
    job: JobResult<Card>;
    ability: Ability;
    context: Context | undefined;
}
export interface JobGame<Card extends JobCard<Player>, Player> extends ActionGame<Card, Player> {
    addMessage(format: string, ...args: unknown[]): void;
    startShootout(leader: JobCard<Player>, mark: Card | Card[] | null | undefined, context: object): void;
    raiseEvent<Value, Properties>(name: 'onTargetsChosen', params: RedirectTargetEvent<Player, Value, Properties>,
        handler: (event: RedirectTargetEvent<Player, Value, Properties>) => unknown): unknown;
    raiseEvent<Ability, Context>(name: 'onJobSuccessful' | 'onJobFailed', params: JobResultEvent<Card, Ability, Context>,
        handler: (event: JobResultEvent<Card, Ability, Context>) => unknown): unknown;
}
export type JobProperties<Card extends JobCard<Player>, Player extends SelfActionPlayer<Card, Player>,
    Game extends JobGame<Card, Player>, Name extends string> = CardActionProperties<Card, Player, Game, Name> & {
        onSuccess(job: JobResult<Card>, context: CardActionContext<Card, Player, Game, Name> | undefined): unknown;
        onFail?: (job: JobResult<Card>, context: CardActionContext<Card, Player, Game, Name> | undefined) => unknown;
        leaderCondition?: (card: JobCard<Player>) => boolean;
        posseCondition?: (job: JobResult<Card>, posse: Card[]) => unknown;
    };
