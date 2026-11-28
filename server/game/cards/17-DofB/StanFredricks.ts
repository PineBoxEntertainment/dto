import { requireDude, requireAbility, requireShootout } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions');
class StanFredricks extends DudeCard {
    static code = '25018';
    setupCardAbilities() {
        this.action({
            title: 'Move Bounty',
            playType: ['shootout'],
            handler: context => {
                const resolvedAbility = requireAbility(context);
                if(this.isWanted()) {
                    resolvedAbility.selectAnotherTarget(context.player, context, {
                        activePromptTitle: 'Select a dude to move bounty to',
                        cardCondition: card => isDudeCard(card) && (card.location === 'play area' &&
                            card.controller !== this.controller &&
                            card.isParticipating()),
                        cardType: 'dude',
                        gameAction: 'addBounty',
                        onSelect: (player, card) => {
                            const selectedCard = requireDude(card);
                            this.game.resolveGameAction(GameActions.moveBounty({ from: this, to: selectedCard }), context);
                            this.game.addMessage('{0} boots {1} to move 1 bounty from him to {2}', this.controller, this, selectedCard);
                            return true;
                        },
                        source: this
                    });
                }
                requireShootout(this.game).sendHome(this, context, {}, () => this.game.addMessage('{0} uses {1} to send him home booted', context.player, this));
            }
        });
    }
}
export = StanFredricks;
