import { requireCard } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');

class DeloresDollyLassiter extends DudeCard {
    static code = '26007';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Delores "Dolly" Lassiter',
            playType: 'noon',
            cost: ability.costs.payGhostRock(1),
            condition: () => this.location === 'play area' && this.locationCard?.getType() === 'deed' && requireCard(this.locationCard).booted,
            message: context =>
                this.game.addMessage('{0} uses {1}, unbooting {2} and allowing its abilities to be used again.',
                    context.player, this, this.locationCard),
            handler: context => {
                this.game.resolveGameAction(GameActions.unbootCard({ card: requireCard(this.locationCard) }), context);
                requireCard(this.locationCard).resetAbilities();
            }
        });
    }
}

export = DeloresDollyLassiter;
