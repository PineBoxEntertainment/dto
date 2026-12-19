import ActionCard = require('../../actioncard.js');
class Reserves extends ActionCard {
    static code = '01127';
    setupCardAbilities() {
        this.action({
            title: 'Reserves',
            playType: 'noon',
            message: context => this.game.addMessage('{0} uses {1} to gain a GR', context.player, this),
            handler: context => {
                context.player.modifyGhostRock(1);
            }
        });
    }
}
export = Reserves;
