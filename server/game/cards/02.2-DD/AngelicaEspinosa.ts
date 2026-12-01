import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
class AngelicaEspinosa extends DudeCard {
    static code = '03007';
    setupCardAbilities() {
        this.action({
            title: 'Angelica Espinosa',
            playType: ['shootout:join'],
            actionContext: { card: this, gameAction: 'joinPosse' },
            condition: () => this.game.getShootoutGameLocation().isAdjacent(this.gamelocation),
            message: context => this.game.addMessage('{0} uses {1} to join {1} to their posse from an adjacent location', context.player, this),
            gameAction: GameActions.joinPosse({ card: this, options: { moveToPosse: false } })
        });
    }
}
export = AngelicaEspinosa;
