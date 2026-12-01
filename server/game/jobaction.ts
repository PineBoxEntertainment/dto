import CardAction = require('./cardaction.js');
import { isDudeCard } from './types/physicalCards.js';
import type {ActionPlayer, SelfActionPlayer, CardActionContext} from './types/cardActions.js';
import type {JobCandidate, JobCard, JobGame, JobResult, JobProperties} from './types/jobs.js';

/** @typedef {import('./costs')} Costs */
/** @typedef {import('./AbilityTarget').AbilityTargetProperties} AbilityTargetProperties */
/** @typedef {import('./AbilityContext')} AbilityContext */
/** @typedef {import('./gamesteps/shootout')} Shootout */

/**
 * @typedef {Object} JobAbilityProperties
 * Represents a job ability provided by card text.
 *
 * Properties:
 * @property {string} title - string that is used within the card menu associated with this
 *                action.
 * @property {string | Array.<string>} playType - string or array of strings representing the type
 *                of action. For job it should always be `noon`.
 * @property {Function} condition - optional function that should return true when the action is
 *                allowed, false otherwise. It should generally be used to check
 *                if the action can modify game state (step #1 in ability
 *                resolution in the rules).
 * @property {Costs | Array.<Costs>} cost - object or array of objects representing the cost required to
 *                be paid before the action will activate. See Costs.
 * @property {string} phase - string representing which phases the action may be executed.
 *                Defaults to 'any' which allows the action to be executed in
 *                any phase.
 * @property {string | Array.<string>} location - string indicating the location the card should be in in order
 *                to activate the action. Defaults to 'play area'.
 * @property {number} limit - the max number of uses for the repeatable action.
 * @property {boolean} clickToActivate - boolean that indicates the action should be activated when
 *                   the card is clicked.
 * @property {(job: Shootout, context: AbilityContext) => boolean} onSuccess - function that will be executed if job succeeds. Uses parameters
 *                job (Shootout object) and context.
 * @property {(job: Shootout, context: AbilityContext) => boolean} onFail - function that will be executed if job fails. Uses parameters
 *                job (Shootout object) and context.
 */
class JobAction<Card extends JobCandidate<Player> = JobCard<unknown>,
    Player extends SelfActionPlayer<Card, Player> = ActionPlayer<Card>,
    Game extends JobGame<Card, Player> = JobGame<Card, Player>, Name extends string = string, Source extends Card & JobCard<Player> = Card & JobCard<Player>>
    extends CardAction<Card, Player, Game, Name, Source> {
    onSuccess: JobProperties<Card, Player, Game, Name, Source>['onSuccess'];
    onFail: NonNullable<JobProperties<Card, Player, Game, Name, Source>['onFail']>;
    statusRecorded: boolean;
    leaderCondition: NonNullable<JobProperties<Card, Player, Game, Name, Source>['leaderCondition']>;
    posseCondition: JobProperties<Card, Player, Game, Name, Source>['posseCondition'];
    isJob: boolean;
    declare context?: CardActionContext<Card, Player, Game, Name, Source>;
    constructor(game: Game, card: Source, properties: JobProperties<Card, Player, Game, Name, Source>) {
        super(game, card, properties, true);
        this.onSuccess = properties.onSuccess;
        if(!this.onSuccess) {
            throw new Error('Job Actions must have a `onSuccess` property.');
        }
        this.onFail = properties.onFail || (() => true);
        this.statusRecorded = false;
        this.leaderCondition = properties.leaderCondition || (() => true);
        this.posseCondition = properties.posseCondition;
        if(this.posseCondition) {
            this.options.doNotMarkActionAsTaken = true;
        }
        this.isJob = true;
    }

    executeHandler(context: CardActionContext<Card, Player, Game, Name, Source>) {
        if(!context.ability) {
            throw new TypeError('A job context requires an ability');
        }
        const jobCard = this.card;
        if(jobCard.getType() === 'dude' || (jobCard.parent && jobCard.parent.getType() === 'dude')) {
            const leader = jobCard.getType() === 'dude' ? jobCard : jobCard.parent;
            if(!isDudeCard(leader)) {
                throw new TypeError('A job requires a leader');
            }
            this.startJob(leader, context.target, context);
        } else if(context.costs && context.costs.bootLeader) {
            this.startJob(context.costs.bootLeader, context.target, context);
        } else {
            this.game.promptForSelect(context.player, {
                activePromptTitle: 'Select job leader',
                context: context,
                cardCondition: card => card.location === 'play area' &&
                    card.getType() === 'dude' &&
                    this.canCardLeadJob(card, context.player) &&
                    this.leaderCondition(card),
                onSelect: (player, card) => {
                    if(!card || Array.isArray(card)) {
                        throw new TypeError('A job requires one selected leader');
                    }
                    this.startJob(card, context.target, context);
                    return true;
                }
            });
        }
    }

    private canCardLeadJob(card: Card, player: Player): boolean {
        if(!card.canLeadJob) {
            throw new TypeError('A job leader must be able to lead a job');
        }
        return card.canLeadJob(player);
    }

    startJob(leader: Card | JobCard<Player>, mark: Card | Card[] | null | undefined, context: CardActionContext<Card, Player, Game, Name, Source>) {
        this.context = context;
        super.executeHandler(context);
        this.game.startShootout(leader, mark, context);
    }

    setResult(isSuccessful: boolean, job: JobResult<Card>) {
        if(!this.statusRecorded) {
            this.statusRecorded = true;
            if(job.cancelled) {
                this.game.addMessage('{0} job marking {1} was cancelled', this.card, job.mark);
                return;
            }
            if(isSuccessful) {
                this.game.raiseEvent('onJobSuccessful', {
                    job,
                    ability: this,
                    context: this.context
                }, event => {
                    this.game.addMessage('{0} job marking {1} was successful', event.ability.card, event.job.mark);
                    event.ability.onSuccess(event.job, event.context);
                });
            } else {
                this.game.raiseEvent('onJobFailed', {
                    job,
                    ability: this,
                    context: this.context
                }, event => {
                    this.game.addMessage('{0} job marking {1} has failed', event.ability.card, event.job.mark);
                    event.ability.onFail(event.job, event.context);
                });
            }
        }
    }

    reset() {
        this.statusRecorded = false;
    }
}

export = JobAction;
