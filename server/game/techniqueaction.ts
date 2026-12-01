import type Game = require('./game.js');
import type Player = require('./player.js');
import type DrawCard = require('./drawcard.js');
import type DudeCard = require('./dudecard.js');
import type {TechniqueTarget, TechniqueContext, PerformedTechniqueContext, TechniquePullContext, TechniqueProperties} from './types/techniques.js';
import CardAction = require('./cardaction.js');
import GameActions = require('./GameActions/index.js');

/** @typedef {import('./costs')} Costs */
/** @typedef {import('./AbilityTarget').AbilityTargetProperties} AbilityTargetProperties */
/** @typedef {import('./AbilityContext')} AbilityContext */

/**
 * @typedef {Object} TechniqueAbilityProperties
 * Represents a Technique ability provided by card text.
 *
 * Properties:
 * @property {string} title - string that is used within the card menu associated with this
 *                action.
 * @property {string | Array.<string>} playType - string or array of strings representing the type
 *                of action (e.g. `noon`, `shootout`, `shootout:join`, `cheatin resolution`).
 * @property {Function} condition - optional function that should return true when the action is
 *                allowed, false otherwise. It should generally be used to check
 *                if the action can modify game state (step #1 in ability
 *                resolution in the rules).
 * @property {Costs | Array.<Costs>} cost - object or array of objects representing the cost required to
 *                be paid before the action will activate. See Costs.
 * @property {(context: AbilityContext) => boolean} combo - function that will take the `AbilityContext` and should return true
 *                if conditions are met to perform a combo.
 * @property {AbilityTargetProperties} target - object representing card targets for the ability.
 * @property {string} phase - string representing which phases the action may be executed.
 *                Defaults to 'any' which allows the action to be executed in
 *                any phase.
 * @property {string | Array.<string>} location - string indicating the location the card should be in in order
 *                to activate the action. Defaults to 'play area'.
 * @property {(context: AbilityContext) => boolean} onSuccess - function that will be executed if technique succeeds. Takes context
 *                as parameter.
 * @property {(context: AbilityContext) => boolean} onFail - function that will be executed if technique fails. Takes context
 *                as parameter.
 */
class TechniqueAction extends CardAction<TechniqueTarget, Player, Game, string, DrawCard> {
    onSuccess: TechniqueProperties['onSuccess'];
    onFail: NonNullable<TechniqueProperties['onFail']>;
    declare combo?: TechniqueProperties['combo'];
    constructor(game: Game, card: DrawCard, properties: TechniqueProperties) {
        super(game, card, properties);
        this.onSuccess = properties.onSuccess;
        if(!this.onSuccess) {
            throw new Error('Technique Actions must have a `onSuccess` property.');
        }
        this.onFail = properties.onFail || (() => true);
        if(this.card.getType() !== 'action') {
            throw new Error('This is not an action card!');
        }
        if(properties.combo) {
            this.combo = properties.combo;
            this.options = this.options || {};
        }
    }

    meetsRequirements(context: TechniqueContext) {
        if(super.meetsRequirements(context)) {
            return this.canBePerformed(context);
        }
        return false;
    }

    executeHandler(context: TechniqueContext) {
        if(!hasPerformer(context)) {
            return;
        }
        context.difficulty = Number(context.kfDude.value) > 13 ? 13 : context.kfDude.value;
        if(context.target) {
            this.game.addMessage('{0} attempts to perform {1} on {2} using {3} (with difficulty {4})',
                context.player, this.card, context.target, context.kfDude, context.difficulty);
        } else {
            this.game.addMessage('{0} attempts to perform {1} using {2} (with difficulty {3})',
                context.player, this.card, context.kfDude, context.difficulty);
        }
        super.executeHandler(context);
        context.player.pullForKungFu(context.difficulty, {
            successHandler: (context: TechniqueContext) => {
                if(!hasPull(context)) {
                    throw new TypeError('A technique result requires its pull information');
                }
                context.pull.isSuccessful = true;
                this.onSuccess(context);
            },
            failHandler: (context: TechniqueContext) => {
                if(!hasPull(context)) {
                    throw new TypeError('A technique result requires its pull information');
                }
                context.pull.isSuccessful = false;
                this.onFail(context);
            },
            pullingDude: context.kfDude,
            source: this.card
        }, context);
    }

    canBePerformed(context: TechniqueContext) {
        return context.comboNumber || this.game.getAvailableKfDudes(context).length > 0;
    }

    applyCostOnKfDude(context: TechniqueContext) {
        if(context.costs && context.costs.bootKfDude) {
            this.game.resolveGameAction(GameActions.bootCard({ card: requireKfDude(context) }));
        }
    }

    resetKfOptions() {
        if(!this.options) {
            this.options = {};
        }
        this.options.kfDude = null;
    }

    canPayCosts(context: TechniqueContext) {
        if(this.options.kfDude) {
            context.kfDude = this.options.kfDude;
        }
        return super.canPayCosts(context);
    }

    resolveTargets(context: TechniqueContext) {
        if(this.options.kfDude) {
            context.kfDude = this.options.kfDude;
            this.applyCostOnKfDude(context);
        } else {
            const possibleKFDudes = this.game.getAvailableKfDudes(context, !!(context.costs && context.costs.bootKfDude));
            if(possibleKFDudes.length === 1) {
                context.kfDude = possibleKFDudes[0];
                this.applyCostOnKfDude(context);
            } else {
                this.game.promptForSelect(context.player, {
                    activePromptTitle: 'Select dude to perform technique',
                    context: context,
                    cardCondition: (card: TechniqueTarget) => possibleKFDudes.some(dude => dude === card),
                    onSelect: (player: Player, selected: TechniqueTarget | TechniqueTarget[] | undefined) => {
                        const card = requireSelectedCard(selected);
                        context.kfDude = requireSelectedDude(card, possibleKFDudes);
                        this.applyCostOnKfDude(context);
                        return true;
                    },
                    onCancel: () => {
                        if(!context.ability) {
                            throw new TypeError('Cancelling a technique requires its ability');
                        }
                        context.ability.cancelled = true;
                    },
                    source: this.card
                });
            }
        }
        return super.resolveTargets(context);
    }

    performCombo(context: TechniqueContext) {
        if(!hasPerformer(context)) {
            // this can happen if player cancels the technique on Kung Fu dude selection
            return;
        }
        context.comboNumber = context.comboNumber || 0;
        if(context.comboNumber < Number(context.kfDude.getKungFuRating()) && this.combo?.(context)) {
            this.game.promptForYesNo(context.player, {
                title: `Do you want to combo (${context.comboNumber + 1})?`,
                onYes: (player: Player) => {
                    context.comboNumber = Number(context.comboNumber) + 1;
                    this.game.promptForSelect(player, {
                        activePromptTitle: 'Select a technique to combo',
                        waitingPromptTitle: 'Waiting for opponent to select technique',
                        cardCondition: (card: TechniqueTarget) => !!card.location && ['hand', 'discard pile'].includes(card.location) &&
                            card.hasKeyword('technique') &&
                            isTechnique(card) && card.code !== this.card.code &&
                            card.isSameTao(this.card) &&
                            (requireKfDude(context).isParticipating() || this.checkIfShootoutJoinAction(card)) &&
                            (!card.isScripted() ||
                            card.hasEnabledCardAbility(player, { kfDude: context.kfDude, comboNumber: context.comboNumber })),
                        cardType: 'action',
                        onSelect: (player: Player, selected: TechniqueTarget | TechniqueTarget[] | undefined) => {
                            const card = requireSelectedCard(selected);
                            if(!card.isScripted()) {
                                this.game.addAlert('warning', '{0} is playing unscripted {1}', player, card);
                                player.moveCard(card, 'being played');
                                player.unscriptedCardPlayed = card;
                                player.unscriptedPull = {
                                    pullingDude: card
                                };
                            } else {
                                this.game.addMessage('{0} is performing a combo {1} by {2}', player, card, context.kfDude);
                                card.useAbility(player, { kfDude: context.kfDude, comboNumber: context.comboNumber });
                            }
                            return true;
                        }
                    });
                },
                source: this.card
            });
        }
    }

    checkIfShootoutJoinAction(card: TechniqueTarget) {
        if(card.getType() !== 'action' || !('abilities' in card)) {
            return false;
        }
        return card.abilities.actions.some(action => {
            if(action.playType && action.playType.includes('shootout:join')) {
                return true;
            }
            return false;
        });
    }
}

function hasPerformer(context: TechniqueContext): context is PerformedTechniqueContext {
    return !!context.kfDude;
}
function hasPull(context: TechniqueContext): context is TechniquePullContext {
    return !!context.pull && hasPerformer(context);
}
function requireKfDude(context: TechniqueContext): DudeCard {
    if(!context.kfDude) {
        throw new TypeError('A technique requires its Kung Fu dude');
    }
    return context.kfDude;
}
function requireSelectedCard(card: TechniqueTarget | TechniqueTarget[] | undefined): DrawCard {
    if(!card || Array.isArray(card) || !('abilities' in card)) {
        throw new TypeError('A technique requires one physical card');
    }
    return card;
}
function requireSelectedDude(card: DrawCard, candidates: DudeCard[]): DudeCard {
    const dude = candidates.find(candidate => candidate === card);
    if(!dude) {
        throw new TypeError('A technique requires an available Kung Fu dude');
    }
    return dude;
}
function isTechnique(card: TechniqueTarget): card is DrawCard & {isSameTao(card: DrawCard): boolean} {
    return 'isSameTao' in card && typeof card.isSameTao === 'function';
}
export = TechniqueAction;
