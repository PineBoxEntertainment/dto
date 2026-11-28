import { requireDude, requireCard } from '../../types/cardScripts.js';
import DrawCard = require('../../drawcard.js');
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import SpellCard = require('../../spellcard.js');
class BabbleOn extends SpellCard {
    static code = '22048';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.spellReaction({
            title: 'React: Unboot your dude',
            when: {
                onCardBooted: event => event.context && event.context.source &&
                    event.context.source !== this &&
                    event.context.source instanceof DrawCard && event.context.source.hasKeyword('miracle') &&
                    isDudeCard(event.card) &&
                    event.card.controller === event.context.player
            },
            difficulty: 6,
            onSuccess: (context) => {
                this.game.resolveGameAction(GameActions.unbootCard({ card: requireDude(context.event.card) }), context).thenExecute(() => {
                    this.game.addMessage('{0} uses {1} to unboot {2}', context.player, this, context.event.card);
                });
            }
            // The reaction-level source property was ignored.
        });
        this.spellAction({
            title: 'Shootout: Boot opposing card',
            playType: ['shootout'],
            cost: [
                ability.costs.bootSelf(),
                ability.costs.bootParent()
            ],
            target: {
                activePromptTitle: 'Select a card to boot',
                choosingPlayer: 'current',
                cardCondition: { location: 'play area', controller: 'opponent', participating: true },
                gameAction: 'boot'
            },
            difficulty: 7,
            onSuccess: (context) => {
                const chosenTarget = requireCard(context.target);
                this.game.resolveGameAction(GameActions.bootCard({ card: chosenTarget }), context).thenExecute(() => {
                    this.game.addMessage('{0} uses {1} to boot {2}', context.player, this, chosenTarget);
                });
            },
        });
    }
}
export = BabbleOn;
