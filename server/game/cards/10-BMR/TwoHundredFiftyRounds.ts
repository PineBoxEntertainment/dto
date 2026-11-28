import GameActions = require('../../GameActions/index.js');
import TechniqueCard = require('../../techniquecard.js');

class TwoHundredFiftyRounds extends TechniqueCard {
    static code = '18038';
    setupCardAbilities() {
        this.techniqueAction({
            title: 'Shootout: Two Hundred Fifty Rounds',
            playType: ['shootout'],
            combo: context => context.kfDude.locationCard && context.kfDude.locationCard.controller === this.owner,
            onSuccess: context => {
                this.game.resolveGameAction(GameActions.decreaseCasualties({ 
                    player: context.player,
                    amount: 1
                }), context).thenExecute(() => {
                    this.game.addMessage('{0} uses {1} to reduce their casualties by 1', context.player, this);
                });  
            },
            });
    }
}


export = TwoHundredFiftyRounds;
