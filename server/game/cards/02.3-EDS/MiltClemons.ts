import DudeCard = require('../../dudecard.js');
class MiltClemons extends DudeCard {
    static code = '04008';
    setupCardAbilities() {
        this.traitReaction({
            when: {
                onCardBountyAdded: event => event.card === this
            },
            handler: () => {
                this.controller.modifyGhostRock(1);
                this.game.addMessage('{0} gains 1 GR from {1} gaining bounty', this.controller, this);
            }
        });
    }
}
export = MiltClemons;
