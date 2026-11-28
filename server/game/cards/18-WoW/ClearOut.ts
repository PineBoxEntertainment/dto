import { requireCard, requireContext, requireDude } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import SpellCard = require('../../spellcard.js');
import GameActions = require('../../GameActions/index.js');

class ClearOut extends SpellCard {
    static code = '26045';

    setupCardAbilities(ability: typeof AbilityDsl) {
        this.spellAction({
            title: 'Clear Out!',
            playType: 'noon',
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Select a dude to clear out!',
                waitingPromptTitle: 'Waiting for opponent to select a dude',
                cardCondition: {
                    controller: 'opponent',
                    condition: card => card.gamelocation === this.gamelocation
                },
                cardType: 'dude'
            },
            difficulty: context => (requireDude(context.target).getGrit(context) ?? 0),
            onSuccess: context => {
                this.game.resolveGameAction(GameActions.moveDude(
                    { card: requireDude(context.target), targetUuid: requireContext(requireCard(context.target).controller.outfit).uuid }
                ), context).thenExecute(() => {
                    this.game.addMessage('{0} uses {1} to move {2} home.', context.player, this, context.target);
                    if(requireContext(context.totalPullValue) - 6 >= requireContext(context.difficulty)) {
                        this.game.resolveGameAction(GameActions.bootCard({ card: requireDude(context.target) }), context)
                            .thenExecute(() => this.game.addMessage('{0} also boots {1}.', this, context.target));
                    }
                });
            }
        });
    }
}

export = ClearOut;
