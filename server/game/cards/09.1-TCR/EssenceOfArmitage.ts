import { requireDude } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GoodsCard = require('../../goodscard.js');
class EssenceOfArmitage extends GoodsCard {
    static code = '15014';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.attachmentRestriction({ keyword: 'abomination' });
        this.persistentEffect({
            targetController: 'any',
            condition: () => this.parent && this.parent.isParticipating(),
            match: card => isDudeCard(card) && card.isParticipating() && !card.hasKeyword('abomination'),
            effect: ability.effects.modifyBullets(-1)
        });
        this.reaction({
            title: 'React: Essence of Armitage',
            when: {
                onDudeSentHome: event => this.isParticipating() &&
                    event.card.controller !== this.controller && event.options.reason === 'fleeing'
            },
            cost: ability.costs.bootSelf(),
            message: context => this.game.addMessage('{0} uses {1} to give {2} +1 permanent CP', context.player, this, this.parent),
            handler: () => {
                requireDude(this.parent).modifyControl(1);
            }
        });
    }
}
export = EssenceOfArmitage;
