import type Game = require('../../game.js');
import type Automaton = require('../automaton.js');
import type DrawCard = require('../../drawcard.js');
import DudeCard = require('../../dudecard.js');
import type Player = require('../../player.js');
import type {ManagedEffect} from '../../types/effects.js';
import type {PlayWindowState} from '../../types/playWindows.js';
import type {PossePromptShootout} from '../../types/possePrompts.js';
import type {ActionPlayType} from '../../types/abilityDefinitions.js';
import type {CasualtySummary, CasualtyType} from '../../types/casualties.js';
import type {Priority, SoloConditionTables, SoloTargetContext, PriorityController, SoloMove, JoinInfo, CasualtyResolution} from '../../types/solo.js';
/** @typedef {import('../../game')} Game */
/** @typedef {import('../automaton')} Automaton */
/** @typedef {import('../../effect')} Effect */
/** @typedef {import('../../drawcard')} DrawCard */

/**
 * @typedef {Object} ConditionTables
 * Contains various tables with priority conditions used to sort arrays for Automaton.
 *
 * Properties:
 * @property {Object} targetPriorities - targetPriorities.
 * @property {(targets: Array.<DrawCard>, cardType: string, controller: string, actionType: string) =>
 *          Array.<DrawCard>} orderByTargetPriorities
*/

class BaseArchetype {
    game: Game;
    player: Automaton;
    constructor(game: Game, player: Automaton) {
        /** @type {Game} */
        this.game = game;
        /** @type {Automaton} */
        this.player = player;
    }

    /**
     * Returns reflex (function) of the Automaton on a specific action.
     *
     * @param {String} type - type of the action we should generate a reflex for.
     * @param {Object} properties - optional properties required to generate a reflex.
     *
     * @return {Function} function representing a reflex for the specified action.
     */
    programmedReflex(type: 'react' | 'jobOppose' | 'callout', properties?: {isFlee?: boolean}): (...args: unknown[]) => boolean;
    programmedReflex(type: 'sendHome', properties: {isFlee: true}): (dudes: DudeCard[]) => DudeCard[];
    programmedReflex(type: 'sendHome', properties?: {isFlee?: false}): () => boolean;
    programmedReflex(type: 'joinPosse', properties?: {isFlee?: boolean}): (shootout: PossePromptShootout) => DudeCard[] | undefined;
    programmedReflex(type: 'discardFromHand', properties?: {forNightfall?: boolean}): (number: number) => DrawCard[];
    programmedReflex(type: 'upkeepDiscard', properties?: object): (cards: DrawCard[]) => DrawCard[] | undefined;
    programmedReflex(type: 'assignCasualties', properties?: object): (context: CasualtySummary, first?: DrawCard) => CasualtyResolution[] | undefined;
    programmedReflex(type: string, properties: {isFlee?: boolean; forNightfall?: boolean} = {}): ((...args: never[]) => unknown) | undefined {
        switch(type) {
            case 'react':
            case 'jobOppose':
            case 'callout':
                return () => true;
            case 'joinPosse':
                return (shootout: PossePromptShootout) => this.joinPosseReflex(shootout);
            case 'sendHome':
                if(properties.isFlee) {
                    return () => [];
                }
                return () => true;
            case 'discardFromHand':
                return (number: number) => this.player.hand.length ? this.player.hand.slice(0, number) : [];
            case 'upkeepDiscard':
                return (cardsWithUpkeep: DrawCard[]) => this.upkeepDiscardCards(cardsWithUpkeep);
            case 'assignCasualties':
                return (casualtyContext: CasualtySummary, firstCasualty?: DrawCard) => this.assignCasualties(casualtyContext, firstCasualty);
            default:
                break;
        }
    }

    /**
     * Returns effects ordered by priority for this Archetype.
     *
     * @param {Array.<Effect>} effects - array of effects to be ordered.
     *
     * @returns {Array.<Effect} effects ordered by priority.
     */
    effectPriorities(_effects: ManagedEffect[]): undefined {
    }

    /**
     * Returns target cards ordered by priority for this Archetype.
     *
     * @param {String} type
     * @param {Array.<DrawCard>} cards - array of target cards to be ordered.
     * @param {ConditionTables} tables
     * @param {Object} context
     *
     * @returns {Array.<Effect} target cards ordered by priority.
     */
    targetPriorities(type: string, cards: DrawCard[], tables: SoloConditionTables, context: SoloTargetContext = {}) {
        const cardTypes = cards.reduce<(string | undefined)[]>((types, card) => {
            if(!types.includes(card.getType())) {
                types.push(card.getType());
            }
            return types;
        }, []);
        const cardType = cardTypes.length > 1 ? 'any' : cardTypes[0];
        const controller = cards.reduce<PriorityController>((result, card) => {
            if(result === 'any') {
                return result;
            }
            if(card.controller === this.player) {
                if(result === 'opponent') {
                    return 'any';
                }
                return 'current';
            }
            if(result === 'current') {
                return 'any';
            }
            return 'opponent';
        }, '');
        switch(type) {
            case 'discard':
            case 'casualties':
                return () => tables.orderByTargetPriorities(cards, cardType, controller, 'leavingPlay');
            case 'chooseLeader':
                return () => tables.orderByTargetPriorities(cards, cardType, controller, 'chooseLeader', context);
            case 'joinPosse':
                return () => tables.orderByTargetPriorities(cards, cardType, controller, 'joinPosse');
            case 'chooseMark':
                return () => tables.orderByTargetPriorities(cards, cardType, controller, 'chooseMark');
            default:
                break;
        }
    }

    automatonPulls(_card: DrawCard, _window: PlayWindowState<Player>) {
    }

    joinPosseReflex(_shootout: PossePromptShootout): DudeCard[] | undefined {
        return undefined;
    }

    upkeepDiscardCards(_cards: DrawCard[]): DrawCard[] | undefined {
        return undefined;
    }

    assignCasualties(_context: CasualtySummary, _first?: DrawCard): CasualtyResolution[] | undefined {
        return undefined;
    }

    getCalleeCondition() {
        return (card: DrawCard): card is DudeCard => card instanceof DudeCard && card.getType() === 'dude' &&
            card.controller !== this.player &&
            !!(!this.game.isHome(card.gamelocation, card.controller) || card.canBeCalledOutAtHome()) &&
            !!card.canBeCalledOut({ game: this.game, player: this.player });
    }

    static sortByPriority<Value>(array: Value[], conditions: Priority<Value>[]) {
        const sortFunc = (card1: Value, card2: Value) => {
            return conditions.reduce((value, condition) => {
                if(!value) {
                    return condition(card1, card2);
                }
                return value;
            }, 0);
        };
        return array.sort(sortFunc);
    }

    static highestPriority<Value>(array: Value[] | null | undefined, conditions: Priority<Value>[]) {
        if(!array || !array.length) {
            return;
        }
        return BaseArchetype.sortByPriority(array, conditions)[0];
    }

    static getMovesWithoutBoot(dudes: DudeCard[], destinations: DrawCard[]) {
        const moves: SoloMove[] = [];
        dudes.forEach(dude => {
            destinations.forEach(deed => {
                const origin = dude.getGameLocation();
                const destination = deed.getGameLocation();
                if(!origin || !destination) {
                    return;
                }
                const reqToMove = dude.requirementsToMove(origin, destination, { needToBoot: null });
                if(!reqToMove.needToBoot) {
                    moves.push({ dudeToMove: dude, destination: deed });
                }
            });
        });
        return moves;
    }

    static hasEnabledAbilityOfType(player: Player, dude: DudeCard, abilityType: ActionPlayType, checkActionContext = true) {
        const hasAbility = (card: DrawCard, player: Player): undefined => {
            card.abilities.actions.some(action => {
                if(!action.playType.includes(abilityType)) {
                    return false;
                }
                if(action.ifCondition && !Reflect.apply(action.ifCondition, action, [{game: card.game, player}])) {
                    return false;
                }
                if(checkActionContext && (!action.actionContext || action.actionContext.card !== dude)) {
                    return false;
                }
                return card.hasEnabledCardAbility(player, {}, action);
            });
            // Legacy helper does not return its some result. Preserve that behavior.
            return undefined;
        };
        return hasAbility(dude, player) || dude.attachments.some(att => hasAbility(att, player));
    }

    static getJoinRequirements(cards: DrawCard[]) {
        return cards.filter((card): card is DudeCard => card instanceof DudeCard && card.getType() === 'dude')
            .reduce<Record<string, JoinInfo>>((reqs, dude) => {
                reqs[dude.uuid] = Object.assign({ dude }, dude.requirementsToJoinPosse());
                return reqs;
            }, {});
    }

    static handleCasualty(type: CasualtyType, casualty: DrawCard, resolutions: CasualtyResolution[], casualtyContext: CasualtySummary) {
        const maxCoveredNum = casualty.coversCasualties('any');
        const coveredNum = casualty.coversCasualties(type);
        if(!coveredNum) {
            return resolutions;
        }
        if((casualtyContext.maxPossibleCasualties - (maxCoveredNum - coveredNum)) < casualtyContext.currentCasualtiesNum) {
            return resolutions;
        }
        if(casualtyContext.currentCasualtiesNum - coveredNum >= 0) {
            casualtyContext.currentCasualtiesNum -= coveredNum;
            casualtyContext.availableVictims = requireVictims(casualtyContext).filter(victim => victim !== casualty);
            resolutions.push({
                card: casualty,
                type: type,
                covered: coveredNum
            });
        }
        return resolutions;
    }
}

function requireVictims(context: CasualtySummary) {
    if(!context.availableVictims) {
        throw new TypeError('Solo casualties require their available victims');
    }
    return context.availableVictims;
}
export = BaseArchetype;
