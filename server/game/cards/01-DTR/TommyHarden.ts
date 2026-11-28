import DudeCard = require('../../dudecard.js');
class TommyHarden extends DudeCard {
    static code = '01018';
    setupCardAbilities() {
        this.traitReaction({
            when: {
                onDrawHandsRevealed: event => event.shootout && this.isParticipating() && this.controller.getOpponent().isCheatin()
            },
            handler: context => {
                let rankMod = 2;
                if (context.player.isCheatin()) {
                    rankMod = 1;
                }
                if (context.player.modifyRank(rankMod, context)) {
                    this.game.addMessage('{0}\'s rank is increased by {1} thanks to {2}; Current rank is {3}', context.player, rankMod, this, context.player.getTotalRank());
                }
            }
        });
    }
}
export = TommyHarden;
