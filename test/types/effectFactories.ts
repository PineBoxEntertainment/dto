import AbilityDsl = require('../../server/game/abilitydsl.js');
import type DudeCard = require('../../server/game/dudecard.js');
import type DrawCard = require('../../server/game/drawcard.js');
import type Player = require('../../server/game/player.js');
import type {EffectDefinition} from '../../server/game/types/effects.js';
import type BaseCard = require('../../server/game/basecard.js');
import type Game = require('../../server/game/game.js');
type Assert<T extends true> = T;
type IsTyped<T> = 0 extends (1 & T) ? false : true;
export type ModifierTargetIsTyped = Assert<IsTyped<Parameters<ReturnType<typeof AbilityDsl.effects.dynamicBullets>['apply']>[0]>>;
export function checkEffects(card: DudeCard, player: Player) {
    card.persistentEffect({match: card, effect: AbilityDsl.effects.dynamicBullets(target => target.attachments.length)});
    card.untilEndOfRound(null, ability => ({match: card, effect: ability.effects.dynamicSkillRating('huckster', target => target.getSkillRating('huckster'))}));
    card.untilEndOfRound(null, ability => ({match: player, effect: ability.effects.modifyHandSize(1)}));
    const definition: EffectDefinition<DrawCard, BaseCard, Game> = AbilityDsl.effects.cannotBeTargeted('opponent', context => context.source?.hasKeyword('technique'));
    return definition;
}
