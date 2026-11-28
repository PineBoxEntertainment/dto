import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
class ClintRamseyExp1 extends DudeCard {
    static code = '23019';
    setupCardAbilities() {
        this.reaction({
            title: 'React: Clint Ramsey (Exp.1)',
            when: {
                onDrawHandsRevealed: () => this.controller.getOpponent().isCheatin()
            },
            repeatable: true,
            message: context => this.game.addMessage('{0} uses {1} to unboot himself', context.player, this),
            handler: context => {
                this.game.resolveGameAction(GameActions.unbootCard({ card: this }), context);
            }
        });
    }
}
export = ClintRamseyExp1;
