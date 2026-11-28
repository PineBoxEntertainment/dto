import { isDudeCard } from '../../types/physicalCards.js';
import { requireDude } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import SpellCard = require('../../spellcard.js');
class Confession extends SpellCard {
    static code = '06017';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.spellAction({
            title: 'Noon: Add Bounty to a Dude',
            playType: 'noon',
            cost: ability.costs.bootSelf(),
            difficulty: 6,
            condition: () => !!this.parent && !this.parent.booted,
            target: {
                activePromptTitle: 'Select a dude to add bounty to',
                waitingPromptTitle: 'Waiting for opponent to select a dude',
                cardCondition: {
                    location: 'play area',
                    condition: card => isDudeCard(card) && (card.gamelocation === this.gamelocation ||
                        card.isAdjacent(this.gamelocation))
                },
                cardType: ['dude'],
                gameAction: 'addBounty'
            },
            onSuccess: (context) => {
                const chosenTarget = requireDude(context.target);
                this.game.resolveGameAction(GameActions.bootCard({ card: requireDude(this.parent) }), context).thenExecute(() => {
                    this.game.resolveGameAction(GameActions.addBounty({
                        card: chosenTarget, amount: requireDude(this.parent).getSkillRating('blessed')
                    })).thenExecute(() => {
                        this.game.addMessage('{0} uses {1} to boot {2} and add bounty to {3}', context.player, this, this.parent, chosenTarget);
                    });
                });
            },
        });
        this.spellAction({
            title: 'Noon: Remove Bounty from a Dude and add to Stash',
            playType: 'noon',
            cost: ability.costs.bootSelf(),
            difficulty: 7,
            target: {
                activePromptTitle: 'Select a dude to take bounty from',
                waitingPromptTitle: 'Waiting for opponent to select a dude',
                cardCondition: {
                    location: 'play area',
                    condition: card => isDudeCard(card) && ((card.gamelocation === this.gamelocation ||
                        card.isAdjacent(this.gamelocation)) &&
                        card.isWanted())
                },
                cardType: ['dude'],
                gameAction: 'removeBounty'
            },
            onSuccess: (context) => {
                const chosenTarget = requireDude(context.target);
                this.game.resolveGameAction(GameActions.removeBounty({
                    card: chosenTarget, amount: 1
                })).thenExecute(() => {
                    context.player.modifyGhostRock(1);
                    this.game.addMessage('{0} uses {1} to take 1 bounty from {2} and add it to their stash', context.player, this, chosenTarget);
                });
            },
        });
    }
}
export = Confession;
