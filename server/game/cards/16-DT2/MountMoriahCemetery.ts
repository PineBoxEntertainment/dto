import { requireCard } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DeedCard = require('../../deedcard.js');
class MountMoriahCemetery extends DeedCard {
    static code = '24120';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            targetController: 'any',
            effect: ability.effects.reduceCost({
                playingTypes: ['ability', 'play', 'shoppin'],
                amount: 1,
                match: (card, context) => card.getType() === 'spell' &&
                    (context?.target && requireCard(context.target).gamelocation === this.uuid) ||
                    (context?.targetParent && context.targetParent.gamelocation === this.uuid)
            })
        });
    }
    isSpellcasterHere(spell: import('../../spellcard.js')) {
        return (this.getGameLocation()?.getDudes(dude => dude.canPerformSkillOn(spell)).length ?? 0) > 0;
    }
}
export = MountMoriahCemetery;
