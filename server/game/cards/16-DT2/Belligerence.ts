import { requireCard, requireDude, requireAbility } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import ActionCard = require('../../actioncard.js');
import PhaseNames = require('../../Constants/PhaseNames.js');
import GameActions = require('../../GameActions/index.js');
class Belligerence extends ActionCard {
    static code = '24223';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Noon: Give Dude +1 bullets and influence',
            playType: ['noon'],
            target: {
                activePromptTitle: 'Choose a wanted dude',
                choosingPlayer: 'current',
                cardCondition: { location: 'play area', controller: 'any', wanted: true },
                cardType: ['dude']
            },
            message: context => {
                const chosenTarget = requireDude(context.target);
                return this.game.addMessage('{0} uses {1} to give {2} +1 bullets and +1 influence', context.player, this, chosenTarget);
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                this.untilEndOfPhase(resolvedAbility, ability => ({
                    match: chosenTarget,
                    effect: [
                        ability.effects.modifyBullets(1),
                        ability.effects.modifyInfluence(1)
                    ]
                }), PhaseNames.Upkeep);
            }
        });
        this.action({
            title: 'Noon: Add bounty to unboot a Dude',
            playType: ['noon'],
            cost: [
                ability.costs.payGhostRock(1),
                ability.costs.raiseBounty(card => card.location === 'play area' &&
                    card.controller === this.owner &&
                    card.booted, 'unboot')
            ],
            message: context => this.game.addMessage('{0} uses {1} and adds bounty to {2} to unboot them', context.player, this, context.costs.raiseBounty),
            handler: context => {
                this.game.resolveGameAction(GameActions.unbootCard({ card: requireCard(context.costs.raiseBounty) }), context);
            }
        });
    }
}
export = Belligerence;
