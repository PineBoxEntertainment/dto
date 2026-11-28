import DudeCard = require('../../dudecard.js');
class BartonEverest extends DudeCard {
    static code = '01040';
    setupCardAbilities() {
        this.traitReaction({
            when: {
                onDrawHandsRevealed: event => event.shootout && this.isParticipating() && this.controller.isCheatin()
            },
            handler: context => {
                if (context.player.modifyRank(1, context)) {
                    this.game.addMessage('{0}\'s rank is increased by 1 thanks to the {1}; Current rank is {2}', context.player, this, context.player.getTotalRank());
                }
            }
        });
    }
}
export = BartonEverest;
