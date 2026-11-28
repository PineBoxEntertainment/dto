import { requireDude, requireContext } from '../../types/cardScripts.js';
import type Player = require('../../player.js');
import type { ScriptContext, DudeScriptContext } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import SpellCard = require('../../spellcard.js');
class Confession2 extends SpellCard {
    static code = '24194';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.spellAction({
            title: 'Noon: Add Bounty to a Dude',
            playType: 'noon',
            cost: ability.costs.bootSelf(),
            difficulty: 6,
            target: {
                activePromptTitle: 'Select a dude to add bounty to',
                waitingPromptTitle: 'Waiting for opponent to select a dude',
                cardCondition: {
                    location: 'play area',
                    condition: (card, context) => card.gamelocation === this.gamelocation ||
                        (card.isAdjacent(this.gamelocation) &&
                            !requireDude(this.parent).booted && requireDude(this.parent).canBeBooted(context))
                },
                cardType: ['dude'],
                gameAction: 'addBounty'
            },
            onSuccess: (context) => {
                const chosenTarget = requireDude(context.target);
                if (chosenTarget.gamelocation !== this.gamelocation) {
                    this.game.resolveGameAction(GameActions.bootCard({ card: requireDude(this.parent) }), context).thenExecute(() => {
                        this.applyConfessionEffect(context, true);
                    });
                }
                else {
                    this.applyConfessionEffect(context, false);
                }
            },
        });
        this.spellAction({
            title: 'Noon: Transfer Bounty to Stash',
            playType: 'noon',
            cost: ability.costs.bootSelf(),
            difficulty: 5,
            target: {
                activePromptTitle: 'Select a dude to take bounty from',
                waitingPromptTitle: 'Waiting for opponent to select a dude',
                cardCondition: {
                    location: 'play area',
                    condition: card => isDudeCard(card) && (card.isNearby(this.gamelocation) &&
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
    applyConfessionEffect(context: ScriptContext, requireBoot: boolean) {
        this.game.resolveGameAction(GameActions.addBounty({
            card: requireDude(context.target), amount: 1
        })).thenExecute(() => {
            if (requireBoot) {
                this.game.addMessage('{0} uses {1} and boots {2} to add 1 bounty to {3}', context.player, this, this.parent, context.target);
            }
            this.game.addMessage('{0} uses {1} to add 1 bounty to {2}', context.player, this, context.target);
        });
    }
}
export = Confession2;
