import type AbilityDsl = require('../../abilitydsl.js');
import DeedCard = require('../../deedcard.js');
class SilentSigil extends DeedCard {
    static code = '14021';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            condition: () => true,
            match: player => player.equals(this.controller),
            effect: ability.effects.modifyNightfallDiscard(-1)
        });
        this.reaction({
            title: 'Silent Sigil',
            when: {
                onAfterHandRefill: event => event.player.equals(this.controller)
            },
            message: context => this.game.addMessage('{0} uses {1} to draw an additional card', context.player, this),
            handler: context => {
                context.player.drawCardsToHand(1, context);
            }
        });
    }
}
export = SilentSigil;
