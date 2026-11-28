import type AbilityDsl = require('../../abilitydsl.js');
import DeedCard = require('../../deedcard.js');
class WinnersCircleAuctionHouse extends DeedCard {
    static code = '23036';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            condition: () => true,
            match: this,
            effect: ability.effects.dynamicControl(() => this.dudeCheck())
        });
    }
    dudeCheck() {
        const gameLocation = this.getGameLocation();
        if (!gameLocation) {
            return 0;
        }
        return this.game.getPlayers().reduce((aggregate, player) => {
            if (gameLocation.getDudes().find(dude => dude.controller.equals(player))) {
                return aggregate + 1;
            }
            return aggregate;
        }, 0);
    }
}
export = WinnersCircleAuctionHouse;
