import { requireCard } from '../../types/cardScripts.js';
import DrawCard = require('../../drawcard.js');
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions');
class Geronimo extends DudeCard {
    static code = '20013';
    setupCardAbilities() {
        this.action({
            title: 'Noon: Geronimo',
            playType: ['noon'],
            ifCondition: () => !this.isAtHome(),
            ifFailMessage: context => this.game.addMessage('{0} uses {1}, but it does not have any effect because he is at home', context.player, this),
            target: {
                activePromptTitle: 'Choose a card to discard',
                cardCondition: {
                    location: 'play area',
                    controller: 'any',
                    condition: card => card instanceof DrawCard && card.owner !== this.controller &&
                        card.parent && card.parent.gamelocation === this.gamelocation
                },
                gameAction: 'discard',
                ifAble: true
            },
            message: context => this.game.addMessage('{0} uses {1} to gain 1 GR', context.player, this),
            handler: context => {
                const chosenTarget = context.target == null ? context.target : requireCard(context.target);
                if (chosenTarget) {
                    this.game.resolveGameAction(GameActions.discardCard({ card: chosenTarget }), context).thenExecute(() => {
                        this.game.addMessage('{0} uses {1} to discard {2}', context.player, this, chosenTarget);
                    });
                }
                context.player.modifyGhostRock(1);
            }
        });
    }
}
export = Geronimo;
