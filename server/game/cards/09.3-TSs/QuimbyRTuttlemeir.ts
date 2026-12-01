import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
class QuimbyRTuttlemeir extends DudeCard {
    static code = '17005';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Quimby R. Tuttlemeir',
            playType: ['noon'],
            cost: ability.costs.ace(card => (card.location === 'play area') &&
                card.hasKeyword('abomination') &&
                (Number(card.influence) >= 1) &&
                card.owner.equals(this.controller) &&
                card.controller.equals(this.controller) &&
                card.isNearby(this.gamelocation)),
            message: context => this.game.addMessage('{0} has {1} devour {2} for permanent +1 influence', context.player, this, context.costs.ace),
            handler: () => this.modifyInfluence(1)
        });
    }
}
export = QuimbyRTuttlemeir;
