import AbilityDsl = require('../../server/game/abilitydsl.js');
import GameActions = require('../../server/game/GameActions/index.js');
import GoodsCard = require('../../server/game/goodscard.js');
import DudeCard = require('../../server/game/dudecard.js');
import ActionCard = require('../../server/game/actioncard.js');
import SpellCard = require('../../server/game/spellcard.js');
import TechniqueCard = require('../../server/game/techniquecard.js');
import LegendCard = require('../../server/game/legendcard.js');
import OutfitCard = require('../../server/game/outfitcard.js');
import {isDudeCard} from '../../server/game/types/physicalCards.js';
import type Game = require('../../server/game/game.js');
import type {CardScriptEvent} from '../../server/game/types/gameEvents.js';

// These compile-only pilots exercise the public APIs used by production cards.
// Their handlers, predicates, effects, and then clauses infer their contexts.
export class ShotgunPilot extends GoodsCard {
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({title: 'Shotgun pilot', playType: 'shootout', cost: ability.costs.bootSelf(),
            target: {cardType: 'dude', gameAction: 'ace', cardCondition: card =>
                card instanceof DudeCard && this.parent instanceof DudeCard && Number(card.value) <= Number(this.parent.bullets)},
            handler: context => {
                if(!(context.target instanceof DudeCard)) {
                    return;
                }
                this.game.resolveGameAction(GameActions.aceCard({card: context.target}), context);
            }
        });
    }
}

export class ReactionPilot extends DudeCard {
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.reaction({title: 'Reaction pilot', cost: ability.costs.bootSelf(),
            when: {onCardBooted: event => event.card.controller === this.controller},
            handler: context => {
                if(context.event.name === 'onCardBooted') {
                    context.player.modifyGhostRock(context.event.card.ghostrock);
                }
            }
        });
    }
}

export class JobPilot extends ActionCard {
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.job({title: 'Job pilot', playType: 'noon', cost: ability.costs.bootLeader(),
            target: {cardType: 'dude', cardCondition: card => card instanceof DudeCard},
            onSuccess: (job, context) => {
                if(!context || !(job.mark instanceof DudeCard)) {
                    return;
                }
                this.game.resolveGameAction(GameActions.aceCard({card: job.mark}), context);
            }
        });
    }
}

export class SpellPilot extends SpellCard {
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.spellAction({title: 'Spell pilot', playType: 'noon', cost: ability.costs.bootSelf(), difficulty: 9,
            target: {cardType: 'dude', cardCondition: card => card instanceof DudeCard},
            onSuccess: context => {
                const target = context.target;
                if(!(target instanceof DudeCard) || !context.ability) {
                    return;
                }
                this.applyAbilityEffect(context.ability, dsl => ({match: target, effect: [
                    dsl.effects.modifyBullets(-1), dsl.effects.modifyInfluence(-1)
                ]}));
                this.game.addMessage('{0} casts {1} using {2}', context.player, this, context.caster);
            }
        });
    }
}

export class TechniquePilot extends TechniqueCard {
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.techniqueAction({title: 'Technique pilot', playType: 'noon', cost: ability.costs.bootKfDude(),
            onSuccess: context => context.kfDude.modifyGhostRock(Number(context.pull.pulledValue)),
            combo: context => context.comboNumber === 1 && !context.kfDude.booted
        });
    }
}

export class LegendPilot extends LegendCard {
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({match: (card: DudeCard) => card.controller === this.controller,
            effect: ability.effects.dynamicInfluence(card => card.attachments.length)});
    }
}

export class OutfitPilot extends OutfitCard {
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({title: 'Outfit cost pilot', playType: 'noon',
            cost: ability.costs.boot(card => isDudeCard(card) && card.controller === this.controller),
            handler: context => {
                const paid = context.costs.boot;
                if(!paid || Array.isArray(paid) || !isDudeCard(paid)) {
                    return;
                }
                context.player.drawCardsToHand(Number(paid.influence) > 1 ? 3 : 2, context);
            }
        });
    }
}

export class SoloPilot extends DudeCard {
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({title: 'Solo composition pilot', playType: 'noon', cost: ability.costs.payGhostRock(1),
            condition: context => context.game.isSolo(),
            gameAction: GameActions.drawCards(context => ({player: context.player, amount: 1})).then(parent => ({
                handler: context => context.player.modifyGhostRock(parent.player.ghostrock > 0 ? 1 : 0)
            }))
        });
    }
}

type Assert<T extends true> = T;
type IsTyped<T> = 0 extends (1 & T) ? false : true;
type ActionContext = Parameters<NonNullable<Parameters<GoodsCard['action']>[0]['handler']>>[0];
export type SourceIsTyped = Assert<IsTyped<ActionContext['source']>>;
export type PlayerIsTyped = Assert<IsTyped<ActionContext['player']>>;
export type CostHistoryIsTyped = Assert<IsTyped<ReturnType<ActionContext['getCostValuesFor']>[number]>>;
export type ReactionPayloadIsTyped = Assert<IsTyped<CardScriptEvent<'onCardBooted'>['card']>>;
export type PossePayloadIsTyped = Assert<IsTyped<CardScriptEvent<'onDudeJoinedPosse'>['card']>>;
export type PullPayloadIsTyped = Assert<IsTyped<CardScriptEvent<'onPullSuccess'>['pulledCard']>>;

export function rejectInvalidDefinitions(card: GoodsCard, game: Game) {
    // @ts-expect-error Card cost factories cannot accept player values as card costs.
    AbilityDsl.costs.bootSpecific(() => card.controller);
    // @ts-expect-error Reaction payloads are inferred from their event names.
    card.reaction({when: {onCardBooted: event => event.missingField}});
    // @ts-expect-error Known event payloads cannot fall through to the custom-event overload.
    game.raiseEvent('onCardBooted', {card: 'not a card'});
    // @ts-expect-error Engine callback contexts retain their real source fields.
    card.action({handler: context => context.source.missingField});
}
