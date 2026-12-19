import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
class AuntieSinister extends DudeCard {
    static code = '21021';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            condition: () => this.game.shootout && this.isParticipating() && this.hasAttachmentWithKeywords('mystical'),
            match: this,
            effect: ability.effects.dynamicSkillRating('huckster', () => this.influence)
        });
        this.reaction({
            when: {
                onPullSuccess: event => event.source &&
                    event.pullingDude === this && event.pullingDude.isParticipating() &&
                    (Number(event.context?.totalPullValue) - 6 >= Number(event.difficulty)) && event.source.getType() === 'spell' && event.source.isHex()
            },
            handler: context => {
                this.modifyBullets(2);
                this.game.addMessage('{0} uses {1} to give her +2 bullets', context.player, this);
            }
        });
    }
}
export = AuntieSinister;
