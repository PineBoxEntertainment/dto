import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions');
class SethBullock extends DudeCard {
    static code = '23018';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            condition: () => this.isParticipating() && this.controller.isCheatin(),
            match: this.controller,
            effect: ability.effects.dynamicHandRankMod(() => -Number(this.bullets))
        });
        this.reaction({
            title: 'React: Seth Bullock',
            when: {
                onCardPlayed: event => event.player === this.controller &&
                    event.ability.playTypePlayed() === 'cheatin resolution' &&
                    event.card.getType() === 'action'
            },
            message: context => this.game.addMessage('{0} uses {1} to unboot himself', context.player, this),
            handler: context => {
                this.game.resolveGameAction(GameActions.unbootCard({ card: this }), context);
            }
        });
    }
}
export = SethBullock;
