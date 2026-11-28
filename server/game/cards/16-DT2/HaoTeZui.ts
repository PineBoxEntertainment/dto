import { requireCard } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import Factions = require('../../Constants/Factions.js');
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions');
class HaoTeZui extends DudeCard {
    static code = '24025';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            location: 'any',
            targetController: 'current',
            condition: () => this.controller.getFaction() === Factions.Anarchists,
            effect: ability.effects.reduceSelfCost('any', () => this.getNumOfDiffLocations())
        });
        this.action({
            title: 'Shootout: Discard goods',
            playType: ['shootout'],
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Choose goods to discard',
                cardCondition: { location: 'play area', controller: 'opponent', participating: true },
                cardType: ['goods'],
                gameAction: 'discard'
            },
            message: context => {
                const chosenTarget = requireCard(context.target);
                return this.game.addMessage('{0} uses {1} to discard {2}', context.player, this, chosenTarget);
            },
            handler: context => {
                const chosenTarget = requireCard(context.target);
                this.game.resolveGameAction(GameActions.discardCard({ card: chosenTarget }), context);
            }
        });
    }
    getNumOfDiffLocations() {
        const numberOfLocations = this.game.getPlayers().reduce((locAgg, player) => {
            return locAgg + player.locations.reduce((agg, loc) => {
                if (loc.getDudes(dude => Boolean(dude.controller.equals(this.controller))).length) {
                    return agg + 1;
                }
                return agg;
            }, 0);
        }, 0);
        if (this.game.townsquare.getDudes(dude => Boolean(dude.controller.equals(this.controller))).length) {
            return numberOfLocations + 1;
        }
        return numberOfLocations;
    }
}
export = HaoTeZui;
