import PhaseNames = require('../../Constants/PhaseNames.js');
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
import HandResult = require('../../handresult.js');
class HenryMoran extends DudeCard {
    static code = '14013';
    setupCardAbilities() {
        this.traitReaction({
            triggerBefore: true,
            when: {
                onDrawHandsRevealed: () => !this.booted && this.game.currentPhase === PhaseNames.Gambling &&
                    this.checkIfIllegal()
            },
            message: context => this.game.addMessage('{0} boots {1}, discards the illegal hand and reveals a new one', context.player, this),
            handler: context => {
                this.game.resolveGameAction(GameActions.bootCard({ card: this }), context);
                context.player.discardDrawHand();
                this.game.queueSimpleStep(() => {
                    context.player.drawDeckAction(5, card => context.player.moveCardWithContext(card, 'draw hand', context));
                });
            }
        });
    }
    checkIfIllegal() {
        if (!this.controller.drawHand || this.controller.drawHand.length <= 0) {
            return false;
        }
        const handResult = new HandResult(this.controller.pokerCards(this.controller.drawHand), true);
        return handResult && handResult.getHandRank().cheatin;
    }
}
export = HenryMoran;
