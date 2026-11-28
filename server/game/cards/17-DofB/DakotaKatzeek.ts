import { requireCard } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
import StandardActions = require('../../PlayActions/StandardActions.js');
class DakotaKatzeek extends DudeCard {
    static code = '25015';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Search for Totem',
            playType: ['noon'],
            cost: ability.costs.bootSelf(),
            ifCondition: () => this.isAtDeed(),
            ifFailMessage: context => this.game.addMessage('{0} uses {1}, but it fails because {1} is not at deed', context.player, this),
            handler: context => {
                context.player.discardFromHand(1, _discarded => {
                    this.game.resolveGameAction(GameActions.search({
                        title: 'Select a Totem',
                        match: { keyword: 'Totem', type: 'spell' },
                        location: ['discard pile'],
                        numToSelect: 1,
                        handler: card => {
                            const totem = requireCard(card);
                            this.game.promptForYesNo(this.controller, {
                                title: 'Do you want to plant the totem?',
                                onYes: () => {
                                    this.game.resolveStandardAbility(StandardActions.putIntoPlay({
                                        playType: 'ability', abilitySourceType: 'card',
                                        targetParent: requireCard(this.locationCard)
                                    }), context.player, totem);
                                    this.game.addMessage('{0} uses {1} to plant {2} at {3}.', this.controller, this, totem, this.locationCard);
                                },
                                onNo: () => {
                                    this.game.resolveGameAction(GameActions.returnCardToHand({card: totem}), context);
                                    this.game.addMessage('{0} uses {1} to get {2} from the discard pile to hand.', this.controller, this, totem);
                                }
                            });
                        }
                    }), context);
                }, {}, context);
            }
        });
    }
}
export = DakotaKatzeek;
