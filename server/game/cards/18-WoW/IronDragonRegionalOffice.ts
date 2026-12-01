import DeedCard = require('../../deedcard.js');
import PhaseNames = require('../../Constants/PhaseNames.js');

class IronDragonRegionalOffice extends DeedCard {
    static code = '26035';
    setupCardAbilities() {
        this.traitReaction({
            when: {
                onPhaseEnded: event => event.phase === PhaseNames.Gambling
            },
            handler: context => {
                context.player.discardAtRandom(1);
                this.game.addMessage('{0} discards a card at random due to {1}.', context.player, this);
            }
        });
    }
}

export = IronDragonRegionalOffice;
