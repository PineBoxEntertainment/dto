import type AbilityDsl = require('../../abilitydsl.js');
import SpellCard = require('../../spellcard.js');
import GameActions = require('../../GameActions/index.js');
import DudeCard = require('../../dudecard.js');

class Soothe extends SpellCard {
    static code = '05034';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.spellAction({
            title: 'Unboot a Dude',
            playType: 'noon',
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Select a Dude to unboot',
                waitingPromptTitle: 'Waiting for opponent to select a dude',
                cardCondition: { location: 'play area', condition: card => card instanceof DudeCard && (card.gamelocation === this.gamelocation ||
                    card.isAdjacent(this.gamelocation)) && card.booted},
                cardType: ['dude'],
                gameAction: 'unboot'
            },
            difficulty: 10,
            onSuccess: (context) => {
                const parent = this.parent;
                const target = context.target;
                if(!(parent instanceof DudeCard) || !(target instanceof DudeCard)) {
                    return;
                }
                this.game.resolveGameAction(GameActions.bootCard({ card: parent }), context).thenExecute(() => {
                    this.game.resolveGameAction(GameActions.unbootCard({ card: target }), context).thenExecute(() => {
                        this.game.addMessage('{0} uses {1} to boot {2} and unboot {3}', context.player, this, this.parent, context.target);
                    });
                });
            }
        });
    }
}

export = Soothe;
