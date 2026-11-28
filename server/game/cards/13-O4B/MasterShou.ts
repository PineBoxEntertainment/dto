import { requireContext, requireCard, requireDude } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
class MasterShou extends DudeCard {
    static code = '21012';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Noon: Master Shou',
            playType: ['noon'],
            cost: ability.costs.boot(card => card.location === 'play area' &&
                card.controller === this.controller &&
                card.hasKeyword('abomination') &&
                card.isAtDeed() &&
                card.isNearby(this.gamelocation)),
            message: context => {
                const deedOwner = requireCard(requireCard(context.costs.boot).locationCard).owner;
                if (requireCard(context.costs.boot).locationCard.owner === this.controller) {
                    this.game.addMessage('{0} uses {1} and boots {2}, but they are the deed owners', context.player, this, requireCard(context.costs.boot));
                }
                else {
                    this.game.addMessage('{0} uses {1} and boots {2} to make {3} pay them 1 GR', context.player, this, requireCard(context.costs.boot), deedOwner);
                }
            },
            handler: context => {
                if (requireCard(context.costs.boot).locationCard.owner !== this.controller) {
                    this.game.transferGhostRock({
                        from: requireContext(this.game.getPlayers().find(player => player === requireCard(context.costs.boot).locationCard.owner)),
                        to: this.controller,
                        amount: 1
                    });
                }
            }
        });
    }
}
export = MasterShou;
