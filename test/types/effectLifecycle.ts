import Effect = require('../../server/game/effect.js');
import EffectEngine = require('../../server/game/effectengine.js');
import Tracker = require('../../server/game/EventTrackers/GenericTracker.js');
import type { EffectSource, EffectEngineGame, EffectTarget } from '../../server/game/types/effects.js';

interface Card extends EffectTarget { title: string; influence: number }
export function checkEffects(game: EffectEngineGame, source: EffectSource, card: Card): void {
    const effect = new Effect<Card, EffectSource, EffectEngineGame>(game, source, {
        duration: 'persistent', match: target => target.influence > 0,
        effect: {apply: target => target.influence++, unapply: target => target.influence--}
    });
    const engine = new EffectEngine(game);
    engine.add(effect);
    effect.addTargets([card]);
    effect.setActive(false, [card]);
    // @ts-expect-error Effects require an unapply operation.
    new Effect(game, source, {duration: 'custom', effect: {apply: () => true}});
    // @ts-expect-error Durations come from the engine lifecycle.
    new Effect(game, source, {duration: 'forever', effect: {apply() {}, unapply() {}}});
    const tracker = new Tracker<{card: Card}>(game, 'onCardEntersPlay', 'onPhaseEnded', event => event.card.influence > 0);
    tracker.eventHappened(event => event.card.title === 'dude');
    // @ts-expect-error Tracker events keep their payload type.
    tracker.trackEvent({card: {title: 'partial'}});
}
