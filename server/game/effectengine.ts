import ArrayHelpers = require('../Array.js');
const { partition, sortBy } = ArrayHelpers;
import type { ManagedEffect, EffectTarget, EffectEngineGame, EffectLocation, EffectPhase, DurationHandler, DurationEvent } from './types/effects.js';

import EventRegistrar = require('./eventregistrar.js');

class EffectEngine<Game extends EffectEngineGame = EffectEngineGame> {
    game: Game;
    events: EventRegistrar<EffectEngine<Game>>;
    effects: ManagedEffect[];
    customDurationEvents: { name: string; handler: DurationHandler; effect: ManagedEffect }[];
    effectsBeingRecalculated: ManagedEffect[];
    constructor(game: Game) {
        this.game = game;
        this.events = new EventRegistrar<EffectEngine<Game>>(game, this);
        this.events.register([
            'onCardMoved',
            'onCardTakenControl',
            'onCardBlankToggled',
            'onShootoutPhaseFinished',
            'onShootoutRoundFinished',
            'onPhaseEnded',
            'onAtEndOfPhase',
            'onRoundEnded',
            'onPlayWindowClosed'
        ]);
        this.effects = [];
        this.customDurationEvents = [];
        this.effectsBeingRecalculated = [];
    }

    add(effect: ManagedEffect) {
        if(!effect.isInActiveLocation()) {
            return;
        }

        this.effects.push(effect);
        this.effects = sortBy(this.effects, effect => effect.order);
        effect.addTargets(this.getTargets());
        if(effect.duration === 'custom' || effect.until) {
            this.registerCustomDurationEvents(effect);
        }
    }

    addSimultaneous(effects: ManagedEffect[]) {
        const sortedEffects = sortBy(effects, effect => effect.order);
        for(const effect of sortedEffects) {
            this.add(effect);
        }
    }

    getTargets() {
        const validLocations = ['being played', 'dead pile', 'discard pile', 'draw deck', 'hand', 'play area', 'draw hand'];
        let validTargets: EffectTarget[] = this.game.allCards.filter(card => validLocations.some(location => location === card.location));
        if(this.game.shootout) {
            validTargets = validTargets.concat([this.game.shootout]);
        }
        if(this.game.townsquare) {
            validTargets.push(this.game.townsquare.locationCard);
        }
        return validTargets.concat(this.game.getPlayers()).concat([this.game]);
    }

    recalculateDirtyTargets() {
        const dirtyCards = this.game.allCards.filter(card => card.isDirty);

        if(dirtyCards.length === 0) {
            return;
        }

        this.game.queueSimpleStep(() => {
            for(const card of dirtyCards) {
                card.clearDirty();
            }

            for(const effect of this.effects) {
                effect.clearInvalidTargets();
                effect.addTargets(dirtyCards);
                effect.updateAppliedTargets();
            }
        });
    }

    reapplyStateDependentEffects() {
        const stateDependentEffects = this.effects.filter(effect => effect.isStateDependent);
        const needsRecalc = stateDependentEffects.filter(effect => !this.effectsBeingRecalculated.includes(effect));

        if(needsRecalc.length === 0) {
            return;
        }

        this.game.queueSimpleStep(() => {
            this.effectsBeingRecalculated = this.effectsBeingRecalculated.concat(needsRecalc);

            for(const effect of needsRecalc) {
                if(this.effects.includes(effect)) {
                    if(effect.hasEnded()) {
                        effect.cancel();
                        this.effects = this.effects.filter(e => e !== effect);
                    } else {
                        effect.reapply(this.getTargets());
                    }
                }
            }
        });

        this.game.queueSimpleStep(() => {
            this.effectsBeingRecalculated = this.effectsBeingRecalculated.filter(effect => !needsRecalc.includes(effect));
        });
    }

    onCardMoved(event: {card: EffectTarget; originalLocation: EffectLocation; parentChanged?: boolean}) {
        this.unapplyAndRemove(effect => effect.duration === 'persistent' && effect.source === event.card && (effect.location === event.originalLocation || !!event.parentChanged && effect.location !== 'any'));
        for(const effect of this.effects) {
            effect.clearInvalidTargets();
            effect.addTargets([event.card]);
            effect.updateAppliedTargets();
        }
    }

    onCardTakenControl(event: {card: EffectTarget}) {
        const card = event.card;
        for(const effect of this.effects) {
            effect.clearInvalidTargets();
            if(effect.duration === 'persistent' && effect.source === card) {
                // Since the controllers have changed, explicitly cancel the
                // effect for existing targets and then recalculate effects for
                // the new controller from scratch.
                effect.addTargets(this.getTargets());
            } else {
                effect.addTargets([card]);
            }

            effect.updateAppliedTargets();
        }
    }

    onCardBlankToggled(event: {card: EffectTarget; isBlank: boolean; blankType?: 'trait' | 'all'}) {
        const { card, isBlank, blankType } = event;
        const targets = this.getTargets();
        const matchingEffects = this.effects.filter(effect =>
            effect.duration === 'persistent' &&
            effect.source === card &&
            (blankType !== 'trait' || effect.fromTrait));
        for(const effect of matchingEffects) {
            effect.setActive(!isBlank, targets);
        }
    }

    onShootoutPhaseFinished() {
        this.unapplyAndRemove(effect => effect.duration === 'untilEndOfShootoutPhase');
    }

    onShootoutRoundFinished() {
        this.unapplyAndRemove(effect => effect.duration === 'untilEndOfShootoutRound');
    }

    onPhaseEnded(event: {phase: EffectPhase}) {
        this.unapplyAndRemove(effect => effect.duration === 'untilEndOfPhase' && (!effect.phase || event.phase === effect.phase));
    }

    onAtEndOfPhase(event: {phase: EffectPhase}) {
        this.unapplyAndRemove(effect => effect.duration === 'atEndOfPhase' && (!effect.phase || event.phase === effect.phase));
    }

    onRoundEnded() {
        this.unapplyAndRemove(effect => effect.duration === 'untilEndOfRound');
    }

    onPlayWindowClosed(event: {playWindow: {name: string}}) {
        if(event.playWindow.name === 'shootout resolution' || event.playWindow.name === 'gambling') {
            this.game.getPlayers().forEach(player => player.resetCheatinResInfo());
        }
    }

    activatePersistentEffects() {
        const targets = this.getTargets();
        const persistentEffects = this.effects.filter(effect => effect.duration === 'persistent');
        for(const effect of persistentEffects) {
            effect.setActive(true, targets);
        }
    }

    registerCustomDurationEvents(effect: ManagedEffect) {
        if(!effect.until) {
            return;
        }

        const eventNames = Object.keys(effect.until);
        const handler = this.createCustomDurationHandler(effect);
        for(const eventName of eventNames) {
            this.customDurationEvents.push({
                name: eventName,
                handler: handler,
                effect: effect
            });
            this.game.on(eventName, handler);
        }
    }

    unregisterCustomDurationEvents(effect: ManagedEffect) {
        const [eventsForEffect, remainingEvents] = partition(this.customDurationEvents, event => event.effect === effect);

        for(const event of eventsForEffect) {
            this.game.removeListener(event.name, event.handler);
        }

        this.customDurationEvents = remainingEvents;
    }

    createCustomDurationHandler(customDurationEffect: ManagedEffect): DurationHandler {
        return (event: DurationEvent, ...args: unknown[]) => {
            const listener = customDurationEffect.until[event.name];
            if(listener && Reflect.apply(listener, undefined, [event, ...args])) {
                customDurationEffect.cancel();
                this.unregisterCustomDurationEvents(customDurationEffect);
                this.effects = this.effects.filter(effect => effect !== customDurationEffect);
            }
        };
    }

    unapplyAndRemove(match: (effect: ManagedEffect) => boolean) {
        const [matchingEffects, remainingEffects] = partition(this.effects, match);

        // Explicitly cancel effects in reverse order that they were applied so
        // that problems with STR reduction and burn are avoided.
        for(const effect of matchingEffects.reverse()) {
            effect.cancel();
        }

        this.effects = remainingEffects;
    }

    getAllEffectsOnCard(card: EffectTarget, predicate: (effect: ManagedEffect) => boolean = () => true) {
        return this.effects.filter(effect => effect.hasTarget(card) && predicate(effect));
    }

    getAppliedEffectsOnTarget(target: EffectTarget, predicate: (effect: ManagedEffect) => boolean = () => true) {
        return this.effects.filter(effect => effect.isAppliedTo(target) && predicate(effect));
    }
}

export = EffectEngine;
