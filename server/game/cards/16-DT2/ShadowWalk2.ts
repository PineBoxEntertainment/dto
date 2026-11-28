import { requireDude, requireContext, requireBoardCard } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import SpellCard = require('../../spellcard.js');
class ShadowWalk2 extends SpellCard {
    static code = '24187';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.spellAction({
            title: 'Noon: Shadow Walk',
            playType: 'noon',
            cost: ability.costs.bootSelf(),
            difficulty: 7,
            actionContext: { card: this.parent, gameAction: 'moveDude' },
            onSuccess: (context) => {
                this.game.promptForLocation(context.player, {
                    activePromptTitle: 'Select where to move ' + requireDude(this.parent).title,
                    cardCondition: { condition: card => card.gamelocation !== requireDude(this.parent).gamelocation },
                    onSelect: (player, location) => {
                        const selectedLocation = requireBoardCard(location);
                        this.game.resolveGameAction(GameActions.moveDude({
                            card: requireDude(this.parent),
                            targetUuid: selectedLocation.uuid
                        }), context);
                        this.game.addMessage('{0} uses {1} to move {2} to {3}', player, this, this.parent, selectedLocation);
                        return true;
                    },
                    source: this
                });
            },
        });
        this.spellAction({
            title: 'Shootout: Shadow Walk',
            playType: 'shootout:join',
            cost: ability.costs.bootSelf(),
            difficulty: 7,
            actionContext: { card: this.parent, gameAction: 'joinPosse' },
            onSuccess: context => {
                this.game.resolveGameAction(GameActions.joinPosse({ card: requireDude(this.parent) })).thenExecute(() => {
                    this.game.addMessage('{0} uses {1} to join {2} to posse', context.player, this, this.parent);
                });
                this.game.promptForYesNo(context.player, {
                    title: `Do you want to discard ${this.title} to make another play?`,
                    onYes: player => {
                        this.game.resolveGameAction(GameActions.discardCard({ card: this })).thenExecute(() => {
                            this.game.addMessage('{0} uses {1} and discards it to make another play', player, this);
                            this.game.makePlayOutOfOrder(player, this, { title: 'Make shootout play' });
                        });
                    },
                    source: this
                });
            },
        });
    }
}
export = ShadowWalk2;
