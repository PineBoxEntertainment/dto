import type {SelectableCard} from './selectors.js';
import type {ActionCard, ActionGame, SelfActionPlayer, CardActionContext, CardActionProperties} from './cardActions.js';
import type {RedirectTargetEvent} from './abilityDefinitions.js';

export interface JobCandidate<Player> extends SelectableCard {canLeadJob?(player: Player): boolean}
export interface JobCard<Player> extends ActionCard {
    parent?: JobCard<Player> | null;
    canLeadJob?(player: Player): boolean;
}
export interface JobResult<Card> {cancelled?: boolean; mark: Card; leader: import('../dudecard.js'); jobUnopposed?: boolean | null}
export interface JobPosseState<Card> extends JobResult<Card> {leader: import('../dudecard.js')}
export interface JobResultEvent<Card, Ability, Context> {
    job: JobResult<Card>;
    ability: Ability;
    context: Context | undefined;
}
export interface JobGame<Card extends JobCandidate<Player>, Player> extends ActionGame<Card, Player> {
    addMessage(format: string, ...args: unknown[]): void;
    startShootout(leader: Card | JobCard<Player>, mark: Card | Card[] | null | undefined, context: object): void;
    raiseEvent<Value, Properties>(name: 'onTargetsChosen', params: RedirectTargetEvent<Player, Value, Properties>,
        handler: (event: RedirectTargetEvent<Player, Value, Properties>) => unknown): unknown;
    raiseEvent<Ability, Context>(name: 'onJobSuccessful' | 'onJobFailed', params: JobResultEvent<Card, Ability, Context>,
        handler: (event: JobResultEvent<Card, Ability, Context>) => unknown): unknown;
}
export type JobProperties<Card extends JobCandidate<Player>, Player extends SelfActionPlayer<Card, Player>,
    Game extends JobGame<Card, Player>, Name extends string, Source extends Card & JobCard<Player> = Card & JobCard<Player>> = CardActionProperties<Card, Player, Game, Name, Source> & {
        onSuccess(job: JobResult<Card>, context: CardActionContext<Card, Player, Game, Name, Source> | undefined): unknown;
        onFail?: (job: JobResult<Card>, context: CardActionContext<Card, Player, Game, Name, Source> | undefined) => unknown;
        leaderCondition?: (card: Card) => boolean;
        posseCondition?: (job: JobPosseState<Card>, posse: Card[]) => unknown;
    };
