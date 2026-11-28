import { requireDude, requireCard } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DeedCard = require('../../deedcard.js');
import GameActions = require('../../GameActions/index.js');
import StandardActions = require('../../PlayActions/StandardActions.js');
class GrimoiresAndMore extends DeedCard {
    static code = '17011';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.reaction({
            title: 'React: Grimoires & More',
            when: {
                onCardEntersPlay: event => event.card.controller === this.controller && isDudeCard(event.card) && event.card.hasKeyword('huckster')
            },
            cost: ability.costs.bootSelf(),
            handler: context => {
                const dude = requireDude(context.event.card);
                context.player.pull((pulledCard, pulledValue, pulledSuit) => {
                    if ('clubs' === pulledSuit.toLowerCase()) {
                        this.game.resolveGameAction(GameActions.sendHome({ card: dude, options: { needToBoot: true } }), context).thenExecute(() => {
                            this.game.addMessage('{0} uses {1} to pull {2} and has to send {3} home because it is a club', context.player, this, pulledCard, dude);
                        });
                    }
                    else {
                        this.game.resolveGameAction(GameActions.search<typeof context>({
                            title: 'Select a Hex to attach',
                            match: { keyword: 'hex', type: 'spell' },
                            location: ['discard pile'],
                            numToSelect: 1,
                            message: {
                                format: '{player} plays {source} to search their discard pile, and puts {searchTarget} into play'
                            },
                            cancelMessage: {
                                format: '{player} plays {source} to search their discard pile, but does not find a Hex'
                            },
                            handler: card => {
                                this.game.resolveStandardAbility(StandardActions.putIntoPlay({
                                    playType: 'ability',
                                    abilitySourceType: 'card',
                                    targetParent: dude
                                }), context.player, requireCard(card));
                            }
                        }), context);
                    }
                }, true, { context });
            }
        });
    }
}
export = GrimoiresAndMore;
