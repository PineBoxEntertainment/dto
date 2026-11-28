import DrawCard = require('../../drawcard.js');
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions');
class FrankBryant extends DudeCard {
    static code = '25023';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.reaction({
            title: 'Add Bounty',
            when: {
                onCardEntersPlay: event => event.card === this
            },
            message: context => this.game.addMessage('{0} uses {1} to give him 1 bounty', context.player, this),
            handler: context => {
                this.game.resolveGameAction(GameActions.addBounty({ card: this }), context);
            }
        });
        this.persistentEffect({
            targetController: 'opponent',
            // Add always-on condition if effect is state dependent so it will be 
            // rechecked after every event
            condition: () => true,
            match: card => card.location === 'play area' && isDudeCard(card) &&
                card.bounty < this.bounty,
            effect: [
                ability.effects.cannotRefuseCallout(this, dude => dude instanceof DudeCard && dude.equals(this))
            ]
        });
    }
}
export = FrankBryant;
