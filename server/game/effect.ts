import ArrayHelpers = require('../Array.js');
const { flatten } = ArrayHelpers;
import type { EffectTarget, EffectSource, EffectProperties, EffectDefinition, EffectContext, EffectDuration, EffectLocation, EffectPhase, StoredDurationHandlers } from './types/effects.js';

/**
 * Represents a card based effect applied to one or more targets.
 *
 * Properties:
 * match            - function that takes a card or player and context object and returns
 *                    a boolean about whether the passed card should have the
 *                    effect applied. Alternatively, a card can be passed as the
 *                    match property to match that single card, or an array of
 *                    cards to match each of them.
 *                    WARNING: match has to be a function in case duration is not 'persistent'
 *                             and effect is conditional if you want targets to be dynamically
 *                             updated.
 * duration         - string representing how long the effect lasts.
 * until            - optional object to specify events that will cancel the
 *                    effect when duration is 'custom'. The keys of the object
 *                    represent event names that will be listened to and the
 *                    corresponding values should be handler functions for those
 *                    events that return true when the effect should be
 *                    cancelled.
 * condition        - function that returns a boolean determining whether the
 *                    effect can be applied. Use with cards that have a
 *                    condition that must be met before applying a persistent
 *                    effect
 * targetController - string that determines which player's cards are targeted.
 *                    Can be 'current' (default), 'opponent' or 'any'.
 * targetLocation   - string that determines the location of cards that can be
 *                    applied by the effect. Can be 'play area' (default) or
 *                    'hand'.
 * effect           - object representing the effect to be applied.
 * effect.apply     - function that takes a card and a context object and modifies
 *                    the card to apply the effect.
 * effect.unapply   - function that takes a card and a context object and modifies
 *                    the card to remove the previously applied effect.
 */
class Effect<Target extends EffectTarget = EffectTarget, Source extends EffectSource = EffectSource, Game = unknown> {
    game: Game;
    source: Source;
    match: Target | Target[] | ((target: Target, context: EffectContext<Source, Game>) => unknown);
    duration: EffectDuration;
    until: StoredDurationHandlers;
    phase: EffectPhase | undefined;
    condition: (context: EffectContext<Source, Game>) => unknown;
    location: EffectLocation;
    targetController: NonNullable<EffectProperties<Target, Source, Game>['targetController']>;
    targetType: NonNullable<EffectDefinition['targetType']>;
    targetLocation: string[];
    effect: EffectDefinition<Target, Source, Game>;
    gameAction: NonNullable<EffectDefinition<Target, Source, Game>['gameAction']>;
    targets: Target[];
    appliedTargets: Set<Target>;
    context: EffectContext<Source, Game>;
    fromTrait: boolean;
    active: boolean;
    isConditional: boolean;
    isStateDependent: boolean | undefined;
    appliedInitialTargets: boolean;
    includeTownSquare: boolean;
    constructor(game: Game, source: Source, properties: EffectProperties<Target, Source, Game>) {
        this.game = game;
        this.source = source;
        this.match = properties.match || (() => true);
        this.duration = properties.duration;
        this.until = properties.until || {};
        this.phase = properties.phase;
        this.condition = properties.condition || (() => true);
        this.location = properties.location || 'play area';
        this.targetController = properties.targetController || 'current';
        this.targetType = (!Array.isArray(properties.effect) && properties.effect.targetType) || 'card';
        this.targetLocation = this.buildTargetLocation(properties.targetLocation);
        this.effect = this.buildEffect(properties.effect);
        this.gameAction = this.effect.gameAction || 'genericEffect';
        this.targets = [];
        this.appliedTargets = new Set();
        this.context = {
            game: game,
            source: source,
            player: source.controller,
            ability: properties.ability,
            // save the playTypePlayed to have info about what type of play (shootout, resolution etc.) created the effect
            causedByPlayType: this.buildPlayTypePlayed(properties)
        };
        this.fromTrait = !!properties.fromTrait;
        this.active = !source.facedown;
        this.isConditional = !!properties.condition || this.targetType === 'player' && typeof(properties.match) === 'function';
        this.isStateDependent = this.isConditional || this.effect.isStateDependent;
        this.appliedInitialTargets = false;
        this.includeTownSquare = !!properties.includeTownSquare;
    }

    static flattenProperties<Target extends EffectTarget, Source extends EffectSource, Game>(properties: EffectProperties<Target, Source, Game>) {
        if(Array.isArray(properties.effect)) {
            const effects = flatten<EffectDefinition<Target, Source, Game>>(properties.effect);
            return effects.map(effect => Object.assign({}, properties, { effect: effect }));
        }

        return [properties];
    }

    buildPlayTypePlayed(properties: EffectProperties<Target, Source, Game>) {
        if(properties.causedByPlayType) {
            return properties.causedByPlayType;
        }
        return properties.ability ? properties.ability.playTypePlayed() : undefined;
    }

    buildTargetLocation(targetLocation: EffectLocation | EffectLocation[] | undefined): EffectLocation[] {
        if(!targetLocation) {
            return ['play area'];
        }
        if(Array.isArray(targetLocation)) {
            return targetLocation;
        }

        return [targetLocation];
    }

    buildEffect(effect: EffectProperties<Target, Source, Game>['effect']) {
        if(Array.isArray(effect)) {
            throw new TypeError('`effect` cannot be an array');
        }

        return effect;
    }

    isInActiveLocation() {
        return ['any', 'outfit', 'legend', this.source.location].includes(this.location);
    }

    hasEnded() {
        return this.duration === 'custom' && Object.keys(this.until).length === 0 && !this.condition(this.context);
    }

    addTargets(targets: Target[]) {
        if(!this.active || !this.condition(this.context)) {
            return;
        }

        if(this.duration !== 'persistent' && typeof(this.match) !== 'function' && this.appliedInitialTargets) {
            return;
        }

        this.appliedInitialTargets = true;

        const newTargets = targets.filter(target => !this.targets.includes(target) && this.isValidTarget(target));

        for(const target of newTargets) {
            this.addAndApplyTarget(target);
        }
    }

    addAndApplyTarget(target: Target) {
        this.targets.push(target);

        if(this.canApply(target)) {
            this.effect.apply(target, this.context);
            this.appliedTargets.add(target);
        }
    }

    canApply(target: Target) {
        if(!target.allowGameAction) {
            return true;
        }

        const gameAction = typeof this.gameAction === 'function' ? this.gameAction(target, this.context) : this.gameAction;

        return target.allowGameAction(gameAction, Object.assign(this.context, { resolutionStage: 'effect' }));
    }

    isValidTarget(target: Target) {
        if(target.uuid === 'townsquare' && !this.includeTownSquare) {
            return false;
        }
        if(this.targetType === 'card' && target.getGameElementType() === 'card') {
            if(!this.targetLocation.includes('any') && (target.location === undefined || !this.targetLocation.includes(target.location))) {
                return false;
            }
        }

        if(Array.isArray(this.match)) {
            return this.match.includes(target);
        } else if(typeof(this.match) !== 'function') {
            return target === this.match;
        }

        if(this.targetType !== target.getGameElementType()) {
            return false;
        }

        if(!this.match(target, this.context)) {
            return false;
        }

        if(this.targetType === 'card') {
            if(this.targetController === 'current') {
                if(!target.controller) {
                    throw new TypeError('Card target has no controller');
                }
                return target.controller.equals(this.source.controller);
            }

            if(this.targetController === 'opponent') {
                if(!target.controller) {
                    throw new TypeError('Card target has no controller');
                }
                return !target.controller.equals(this.source.controller);
            }
        } else if(this.targetType === 'player') {
            if(!target.equals) {
                throw new TypeError('Player target has no equality method');
            }
            if(this.targetController === 'current') {
                return target.equals(this.source.controller);
            }

            if(this.targetController === 'opponent') {
                return !target.equals(this.source.controller);
            }

            if(this.targetController !== 'any') {
                return target.equals(this.targetController);
            }
        }

        return true;
    }

    removeTarget(card: Target) {
        if(!this.targets.includes(card)) {
            return;
        }

        if(this.appliedTargets.has(card)) {
            this.effect.unapply(card, this.context);
            this.appliedTargets.delete(card);
        }

        this.targets = this.targets.filter(target => target !== card);
    }

    hasTarget(card: Target) {
        return this.targets.includes(card);
    }

    isAppliedTo(target: Target) {
        return this.appliedTargets.has(target);
    }

    setActive(newActive: boolean, newTargets: Target[]) {
        const oldActive = this.active;

        this.active = newActive;

        if(oldActive && !newActive) {
            this.cancel();
        }

        if(!oldActive && newActive) {
            this.addTargets(newTargets);
        }
    }

    cancel() {
        for(const target of this.appliedTargets) {
            this.effect.unapply(target, this.context);
        }

        this.targets = [];
        this.appliedTargets.clear();
    }

    clearInvalidTargets() {
        if(!this.condition(this.context)) {
            this.cancel();
            return;
        }

        for(const target of this.targets) {
            if(!this.isValidTarget(target)) {
                this.removeTarget(target);
            }
        }
    }

    updateAppliedTargets() {
        const unappliedTargets = this.targets.filter(target => !this.appliedTargets.has(target));
        const needsApply = unappliedTargets.filter(target => this.canApply(target));

        for(const target of needsApply) {
            this.effect.apply(target, this.context);
            this.appliedTargets.add(target);
        }

        // Gaining immunity to a persistent effect should unapply the effect,
        // but not for lasting effects.
        if(this.duration === 'persistent') {
            const needsUnapply = [...this.appliedTargets].filter(target => !this.canApply(target));

            for(const target of needsUnapply) {
                this.effect.unapply(target, this.context);
                this.appliedTargets.delete(target);
            }
        }
    }

    updateAppliedTarget(target: Target) {
        if(!this.appliedTargets.has(target) && this.canApply(target)) {
            this.effect.apply(target, this.context);
            this.appliedTargets.add(target);
            return;
        }
        if(this.appliedTargets.has(target) && !this.canApply(target)) {
            this.effect.unapply(target, this.context);
            this.appliedTargets.delete(target);
        }
    }

    reapply(newTargets: Target[]) {
        if(!this.active) {
            return;
        }

        if(this.isConditional) {
            const newCondition = this.condition(this.context);

            if(!newCondition) {
                this.cancel();
                return;
            }

            if(newCondition) {
                const invalidTargets = this.targets.filter(target => !this.isValidTarget(target));
                for(const target of invalidTargets) {
                    this.removeTarget(target);
                }
                this.addTargets(newTargets);
            }
        }

        if(this.effect.isStateDependent) {
            const reapplyFunc = this.createReapplyFunc();
            for(const target of this.appliedTargets) {
                reapplyFunc(target);
            }
        }
    }

    createReapplyFunc() {
        if(this.effect.reapply) {
            const reapply = this.effect.reapply;
            return (target: Target) => reapply.call(this.effect, target, this.context);
        }

        return (target: Target) => {
            this.effect.unapply(target, this.context);
            this.effect.apply(target, this.context);
        };
    }

    get order() {
        return this.effect.order || 0;
    }

    getSummary() {
        return {
            duration: this.duration,
            fromTrait: this.fromTrait,
            gameAction: this.effect.gameAction,
            source: this.source.uuid,
            title: this.effect.title
        };
    }
}

export = Effect;
