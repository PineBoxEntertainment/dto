import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
class WangMenWu extends DudeCard {
    static code = '19005';
    setupCardAbilities() {
        this.reaction({
            title: 'Wang Men Wu',
            when: {
                onPossesFormed: () => this.game.shootout &&
                    this.game.shootout.opposingPlayer === this.controller
            },
            handler: context => {
                const gunslinger = context.player.placeToken('Gunslinger', this.gamelocation);
                this.game.resolveGameAction(GameActions.joinPosse({ card: gunslinger }), context);
                this.game.resolveGameAction(GameActions.bootCard({ card: gunslinger }), context);
                this.game.addMessage('{0} uses {1} to have {2} join their posse booted', context.player, this, gunslinger);
                const eventHandler = () => {
                    this.game.resolveGameAction(GameActions.removeFromGame({ card: gunslinger }), context);
                };
                this.game.onceConditional('onShooterToBePicked', {
                    until: 'onShootoutPhaseFinished',
                    condition: event => event.player.equals(context.player)
                }, eventHandler);
                this.game.once('onShootoutPhaseFinished', () => {
                    if (gunslinger.location === 'play area') {
                        this.game.resolveGameAction(GameActions.removeFromGame({ card: gunslinger }), context);
                    }
                });
            }
        });
    }
}
export = WangMenWu;
