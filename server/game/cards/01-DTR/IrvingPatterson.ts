import DudeCard = require('../../dudecard.js');
class IrvingPatterson extends DudeCard {
    static code = '01025';
    setupCardAbilities() {
        this.traitReaction({
            when: {
                onDudeJoinedPosse: event => event.card === this
            },
            message: context => context.game.addMessage('{0} uses {1} to gain a GR for joining the posse', this.controller, this),
            handler: context => {
                context.player.modifyGhostRock(1);
            }
        });
    }
}
export = IrvingPatterson;
