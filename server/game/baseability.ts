import type { NonChoosingOpponent } from './types/prompts.js';
import ArrayHelpers = require('../Array.js');
import AbilityChoosePlayerDefinition = require('./AbilityChoosePlayerDefinition.js');
import AbilityUsage = require('./abilityusage.js');
import AbilityMessage = require('./AbilityMessage.js');
import AbilityTarget = require('./AbilityTarget.js');
import ChooseGameAction = require('./GameActions/ChooseGameAction.js');
import HandlerGameActionWrapper = require('./GameActions/HandlerGameActionWrapper.js');
import BaseCardSelector = require('./CardSelectors/BaseCardSelector.js');
import type { SelectableCard } from './types/selectors.js';
import type { ChoosingPlayer } from './types/prompts.js';
import type { ResolutionStage, AbilityMessageOutput } from './types/abilities.js';
import type { AbilityPlayType, AbilityCancelReason } from './types/resolution.js';
import type { AbilityDefinitionContext, AbilityDefinitionProperties, AbilityCost, AbilityGameAction,
    AbilityOptions, RedirectTargetProperties } from './types/abilityDefinitions.js';

const {flatMap} = ArrayHelpers;

/**
 * Base class representing an ability that can be done by the player. This
 * includes card actions, reactions, playing a card.
 *
 * Most of the methods take a context object. While the structure will vary from
 * inheriting classes, it is guaranteed to have at least the `game` object, the
 * `player` that is executing the action, and the `source` card object that the
 * ability is generated from.
 */
class BaseAbility<Card extends SelectableCard = SelectableCard,
    Player extends Omit<ChoosingPlayer<Card>, 'getOpponent'> & { getOpponent(): Player | NonChoosingOpponent } = ChoosingPlayer<Card>,
    Context extends AbilityDefinitionContext<Card, Player> = AbilityDefinitionContext<Card, Player>, Name extends string = string> {
    declare actionContext?: {card?: Card | null; gameAction?: import('./types/selectors.js').SelectorGameAction<Card, Context>};
    cost: AbilityCost<Context>[];
    targets: AbilityTarget<Card, Player, Context, Name | 'target'>[];
    choosePlayerDefinition: AbilityChoosePlayerDefinition<Card, Player, Context> | null;
    usage: AbilityUsage;
    message: AbilityMessageOutput<Context>;
    cannotBeCanceled: boolean;
    abilitySourceType: string;
    gameAction: AbilityGameAction<Context> | null;
    cannotBeUsed: boolean;
    printed: boolean;
    defaultOptions: AbilityOptions<Context, BaseAbility<Card, Player, Context, Name>> | undefined;
    declare options: AbilityOptions<Context, BaseAbility<Card, Player, Context, Name>>;
    declare cancelled?: boolean;
    declare cancelReason?: AbilityCancelReason;
    /**
     * Creates an ability.
     *
     * @param {Object} properties - An object with ability related properties.
     * @param {Object|Array} properties.cost - optional property that specifies
     * the cost for the ability. Can either be a cost object or an array of cost
     * objects.
     */
    constructor(properties: AbilityDefinitionProperties<Card, Player, Context, BaseAbility<Card, Player, Context, Name>, Name>) {
        this.cost = this.buildCost(properties.cost);
        this.targets = this.buildTargets(properties);
        this.choosePlayerDefinition = AbilityChoosePlayerDefinition.create<Card, Player, Context>(properties);
        this.usage = AbilityUsage.createDefault();
        this.message = AbilityMessage.create<Context>(properties.message);
        this.cannotBeCanceled = !!properties.cannotBeCanceled;
        this.abilitySourceType = properties.abilitySourceType || 'card';
        this.gameAction = this.buildGameAction(properties);
        this.cannotBeUsed = false;
        this.printed = !!properties.printed;
        this.defaultOptions = properties.options;
        this.resetOptions();
    }

    resetOptions() {
        if(!this.options) {
            this.options = {};
        }
        if(this.defaultOptions) {
            this.options.skipCost = this.defaultOptions.skipCost;
            this.options.callback = this.defaultOptions.callback;
        }
        this.options.skipCost = this.options.skipCost || (() => false);
        this.options.callback = this.options.callback || (() => true);
    }

    buildCost(cost: AbilityCost<Context> | AbilityCost<Context>[] | undefined): AbilityCost<Context>[] {
        if(!cost) {
            return [];
        }

        if(!Array.isArray(cost)) {
            return [cost];
        }

        return cost;
    }

    buildTargets(properties: AbilityDefinitionProperties<Card, Player, Context, BaseAbility<Card, Player, Context, Name>, Name>): AbilityTarget<Card, Player, Context, Name | 'target'>[] {
        if(properties.target) {
            let target = properties.target;
            if(typeof(target) === 'string' && BaseCardSelector.isAllowedSpecialTarget(target)) {
                target = { cardType: target, autoSelect: true};
            }
            if(typeof target === 'string') {
                throw new TypeError('An ability target shorthand must name a supported special target');
            }
            return [AbilityTarget.create<Card, Player, Context, Name | 'target'>('target', target)];
        }

        if(properties.targets) {
            const targets = properties.targets;
            // Object.keys widens names to string; the record defines the target
            // names while preserving the original own-key enumeration order.
            const names = Object.keys(targets) as Name[];
            return names.map(name => AbilityTarget.create<Card, Player, Context, Name | 'target'>(name, targets[name]));
        }

        return [];
    }

    buildGameAction(properties: AbilityDefinitionProperties<Card, Player, Context, BaseAbility<Card, Player, Context, Name>, Name>): AbilityGameAction<Context> | null {
        if(properties.gameAction) {
            if(properties.target || properties.targets || properties.chooseOpponent || properties.choosePlayer) {
                throw new Error('Cannot use gameAction with abilities with choices');
            }

            return properties.gameAction;
        }

        if(properties.choices) {
            return new ChooseGameAction<Context>(properties.choices);
        }

        if(properties.handler) {
            return new HandlerGameActionWrapper<Context>({ handler: properties.handler });
        }

        return null;
    }

    canResolve(context: Context) {
        return (
            this.meetsRequirements(context) &&
            this.canResolvePlayer(context) &&
            this.canPayCosts(context) &&
            this.canResolveTargets(context) &&
            this.requireGameAction().allow(context)
        );
    }

    meetsRequirements(_context: Context): boolean | number | Card | import('./dudecard.js') | undefined {
        return !this.cannotBeUsed;
    }

    /**
     * Return whether all costs are capable of being paid for the ability.
     *
     * @returns {Boolean}
     */
    canPayCosts(context: Context) {
        return this.executeWithTemporaryContext(context, 'cost', () => this.cost.every(cost => {
            if(this.options.skipCost && this.options.skipCost(cost)) {
                return true;
            }
            return cost.canPay(context);
        }));
    }

    /**
     * Executes the specified callback using the passed ability context and
     * resolution stage. This allows functions to be executed with the proper
     * ability context for immunity / cannot restrictions prior to the ability
     * context being pushed on the game's stack during the full resolution of
     * the ability.
     *
     * @param {AbilityContext} context
     * @param {string} stage
     * @param {Function} callback
     * @returns {*}
     * The return value of the callback function.
     */
    executeWithTemporaryContext<Result>(context: Context, stage: ResolutionStage, callback: () => Result): Result {
        const originalResolutionStage = context.resolutionStage;

        try {
            context.game.pushAbilityContext(context);
            context.resolutionStage = stage;
            return callback();
        } finally {
            context.resolutionStage = originalResolutionStage;
            context.game.popAbilityContext();
        }
    }

    /**
     * Resolves all costs for the ability prior to payment. Some cost objects
     * have a `resolve` method in order to prompt the user to make a choice,
     * such as choosing a card to kneel. Consumers of this method should wait
     * until all costs have a `resolved` value of `true` before proceeding.
     *
     * @returns {Array} An array of cost resolution results.
     */
    resolveCosts(context: Context) {
        return this.cost.map(cost => {
            if(this.options.skipCost && this.options.skipCost(cost)) {
                return { resolved: true, value: true };
            }
            if(cost.resolve) {
                return cost.resolve(context);
            }

            return { resolved: true, value: cost.canPay(context) };
        });
    }

    /**
     * Pays all costs for the ability simultaneously.
     */
    payCosts(context: Context, onlyExpendAction = false) {
        for(const cost of this.cost) {
            if(!this.options.skipCost || !this.options.skipCost(cost) &&
                (!onlyExpendAction || cost.name === 'expendAction')) {
                cost.pay(context);
            }
        }
    }

    /**
     * Return whether when unpay is implemented for the ability cost and the
     * cost can be unpaid.
     *
     * @returns {boolean}
     */
    canUnpayCosts(context: Context) {
        return this.cost.every(cost => {
            if(!cost.unpay) {
                return false;
            }
            if(!cost.canUnpay) {
                throw new TypeError('A reversible ability cost requires canUnpay');
            }
            return cost.canUnpay(context);
        });
    }

    /**
     * Unpays each cost associated with the ability.
     */
    unpayCosts(context: Context) {
        for(const cost of this.cost) {
            if(!cost.unpay) {
                throw new TypeError('An ability cost must support unpay before it can be reversed');
            }
            cost.unpay(context);
        }
    }

    /**
     * Returns whether the ability requires a player to be chosen.
     */
    needsChoosePlayer() {
        return !!this.choosePlayerDefinition;
    }

    /**
     * Returns whether there are players that can be chosen, if the ability
     * requires that a player be chosen.
     */
    canResolvePlayer(context: Context) {
        if(!this.needsChoosePlayer()) {
            return true;
        }

        if(!this.choosePlayerDefinition) {
            throw new TypeError('A player choice requires its definition');
        }
        return this.choosePlayerDefinition.canResolve(context);
    }

    /**
     * Prompts the current player to choose a player
     */
    resolvePlayer(context: Context) {
        if(!this.needsChoosePlayer()) {
            return;
        }

        if(!this.choosePlayerDefinition) {
            throw new TypeError('A player choice requires its definition');
        }
        return this.choosePlayerDefinition.resolve(context);
    }

    /**
     * Returns whether there are eligible cards available to fulfill targets.
     *
     * @returns {Boolean}
     */
    canResolveTargets(context: Context) {
        return this.executeWithTemporaryContext(context, 'effect', () => this.targets.every(target => target.canResolve(context)));
    }

    /**
     * Prompts the current player to choose each target defined for the ability.
     *
     * @returns {Array} An array of target resolution objects.
     */
    resolveTargets(context: Context) {
        return flatMap(this.targets, target => target.resolve(context));
    }

    /**
     * Increments the usage of the ability toward its limit, if it has one.
     */
    incrementLimit() {
        if(this.usage) {
            this.usage.increment();
        }
    }

    resetAbilityUsage() {
        this.usage.reset();
    }

    outputMessage(context: Context) {
        this.message.output(context.game, context);
    }

    selectAnotherTarget<Value extends Card | Card[] | undefined>(player: Player, context: Context, properties: RedirectTargetProperties<Card, Player, Context, Value>) {
        const saveOnSelect = properties.onSelect;
        const updatedOnSelect = (player: Player, card: Value) => {
            // keep the card the same (do not make it as array) even for the event properties ('cards').
            // It should also be used as we got it for the 'saveOnSelect', because logic in onSelect function expects it that way.
            // Reason why we keep cards exactly as it is, is because the redirecting card can use it for the onSelect function
            // which can either take single card or array of cards and by adjusting it here, the info on what is expected in the
            // redirecting onSelect would be lost.
            context.game.raiseEvent('onTargetsChosen', { ability: this, player, cards: card, properties }, event => {
                saveOnSelect(event.player, event.cards);
            });
            return true;
        };
        properties.onSelect = updatedOnSelect;
        if(typeof properties.gameAction === 'function') {
            const gameAction = properties.gameAction;
            properties.gameAction = (card, selectionContext) => {
                const actions = gameAction(card, selectionContext);
                return [...(Array.isArray(actions) ? actions : [actions]), 'target'];
            };
        } else if(properties.gameAction) {
            if(!Array.isArray(properties.gameAction)) {
                properties.gameAction = [properties.gameAction];
            }
            properties.gameAction.push('target');
        } else {
            properties.gameAction = ['target'];
        }
        context.game.promptForSelect(player, properties);
    }

    /**
     * Executes the ability once all costs have been paid. Inheriting classes
     * should override this method to implement their behavior; by default it
     * does nothing.
     */
    executeHandler(context: Context) {
        context.game.resolveGameAction(this.requireGameAction(), context).thenExecute(() => {
            if(this.options.callback) {
                this.options.callback(this);
            }
            this.resetOptions();
        });
    }

    cancel(markAsUsed = false) {
        if(markAsUsed) {
            this.incrementLimit();
            this.cancelReason = 'abilityCancel';
        }
        this.cancelled = true;
    }

    isAction() {
        return false;
    }

    isPlayableActionAbility() {
        return false;
    }

    isCardAbility() {
        return this.abilitySourceType === 'card';
    }

    isTriggeredAbility() {
        return false;
    }

    isTraitAbility() {
        return false;
    }

    requireGameAction(): AbilityGameAction<Context> {
        if(!this.gameAction) {
            throw new TypeError('Ability resolution requires a game action or handler');
        }
        return this.gameAction;
    }

    playTypePlayed(_context?: {causedByPlayType?: AbilityPlayType}): AbilityPlayType | undefined {
        return undefined;
    }
}

export = BaseAbility;
