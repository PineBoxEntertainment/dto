import { requireDude } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
class DrErikYaple extends DudeCard {
    static code = '20019';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.reaction({
            title: 'React: Dr. Erik Yaple',
            when: {
                onPossesFormed: () => true
            },
            cost: ability.costs.boot(card => card.isParticipating() &&
                card.controller === this.controller &&
                card.hasAllOfKeywords(['weapon', 'gadget'])),
            target: {
                activePromptTitle: 'Choose a dude to add bounty',
                cardCondition: {
                    location: 'play area',
                    controller: 'opponent',
                    wanted: false,
                    participating: true
                },
                cardType: ['dude'],
                gameAction: 'addBounty'
            },
            message: context => {
                const chosenTarget = requireDude(context.target);
                return this.game.addMessage('{0} uses {1} and boots {2} to add bounty to {3}', context.player, this, context.costs.boot, chosenTarget);
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                this.game.resolveGameAction(GameActions.addBounty({ card: chosenTarget }), context);
            }
        });
    }
}
export = DrErikYaple;
