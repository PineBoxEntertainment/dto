import { findOpponent, requireDude } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import SpellCard = require('../../spellcard.js');
class GuidingLight extends SpellCard {
    static code = '21048';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.spellAction({
            title: 'Noon: Pay 1 GR to send your dude home',
            playType: ['noon'],
            cost: [
                ability.costs.bootSelf(),
                ability.costs.payGhostRock(1, true)
            ],
            target: {
                activePromptTitle: 'Choose your dude',
                cardCondition: {
                    location: 'play area',
                    controller: 'current',
                    condition: card => isDudeCard(card) && (this.parent &&
                        card.isNearby(this.parent.gamelocation) &&
                        !card.isAtHome())
                },
                cardType: ['dude'],
                gameAction: 'sendHome'
            },
            difficulty: 5,
            onSuccess: (context) => {
                const chosenTarget = requireDude(context.target);
                this.game.resolveGameAction(GameActions.sendHome({ card: chosenTarget, options: { needToBoot: false } }), context).thenExecute(() => {
                    if (context.player.ghostrock < (findOpponent(context.player)?.ghostrock ?? NaN) && chosenTarget.booted) {
                        this.game.resolveGameAction(GameActions.unbootCard({ card: chosenTarget }), context).thenExecute(() => {
                            this.game.addMessage('{0} uses {1} to send {2} home without booting and unboots them', context.player, this, chosenTarget);
                        });
                    }
                    else {
                        this.game.addMessage('{0} uses {1} to send {2} home without booting', context.player, this, chosenTarget);
                    }
                });
            },
        });
        this.spellAction({
            title: 'Noon: Pay 2 GR to send opponent\'s dude home',
            playType: ['noon'],
            cost: [
                ability.costs.bootSelf(),
                ability.costs.payGhostRock(2, true)
            ],
            target: {
                activePromptTitle: 'Choose opponent\'s dude',
                cardCondition: {
                    location: 'play area',
                    controller: 'opponent',
                    condition: card => isDudeCard(card) && (this.parent &&
                        card.isNearby(this.parent.gamelocation))
                },
                cardType: ['dude'],
                gameAction: 'sendHome'
            },
            difficulty: 5,
            onSuccess: (context) => {
                const chosenTarget = requireDude(context.target);
                this.game.resolveGameAction(GameActions.sendHome({ card: chosenTarget, options: { needToBoot: false } }), context).thenExecute(() => {
                    this.game.addMessage('{0} uses {1} to send {2} home without booting', context.player, this, chosenTarget);
                });
            },
        });
    }
}
export = GuidingLight;
