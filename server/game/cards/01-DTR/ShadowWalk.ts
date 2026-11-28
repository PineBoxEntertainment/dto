import { requireBoardCard } from '../../types/cardScripts.js';
import { requireDude } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import SpellCard = require('../../spellcard.js');
class ShadowWalk extends SpellCard {
    static code = '01102';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.spellAction({
            title: 'Noon: Shadow Walk',
            playType: 'noon',
            cost: ability.costs.bootSelf(),
            difficulty: 7,
            actionContext: { card: this.parent, gameAction: 'moveDude' },
            onSuccess: (context) => {
                const attachedDude = requireDude(this.parent);
                this.game.promptForLocation(context.player, {
                    activePromptTitle: 'Select where to move ' + attachedDude.title,
                    cardCondition: { condition: card => card.gamelocation !== attachedDude.gamelocation },
                    onSelect: (player, location) => {
                        const selectedLocation = requireBoardCard(location);
                        this.game.resolveGameAction(GameActions.moveDude({
                            card: attachedDude,
                            targetUuid: selectedLocation.uuid
                        }), context);
                        this.game.addMessage('{0} uses {1} to move {2} to {3}', player, this, attachedDude, selectedLocation);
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
                const attachedDude = requireDude(this.parent);
                this.game.resolveGameAction(GameActions.joinPosse({ card: attachedDude })).thenExecute(() => {
                    this.game.addMessage('{0} uses {1} to join {2} to posse', context.player, this, attachedDude);
                    this.game.makePlayOutOfOrder(context.player, this, { title: 'Make shootout play' });
                });
            },
        });
    }
}
export = ShadowWalk;
