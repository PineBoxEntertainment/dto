import { requireContext, requireAbility, requireCard, requireDude } from '../../types/cardScripts.js';
import type Player = require('../../player.js');
import type { ScriptContext, DudeScriptContext, ScriptReactionContext } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DeedCard = require('../../deedcard.js');
class CarsonsCantina extends DeedCard {
    static code = '25034';
    declare private abilityContext?: ScriptReactionContext<import('../../types/gameEvents.js').CardScriptEvent<'onDrawHandsRevealed'>>;
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.reaction<import('../../types/gameEvents.js').CardScriptEvent<'onDrawHandsRevealed'>>({
            title: 'React: Draw a card and gain 1 GR',
            when: {
                onDrawHandsRevealed: () => this.controller.getOpponent().isCheatin()
            },
            cost: [ability.costs.bootSelf()],
            handler: context => {
                this.abilityContext = context;
                this.game.promptWithMenu(this.controller, this, {
                    activePrompt: {
                        menuTitle: 'Choose cheatin\' punishment',
                        buttons: [
                            { text: 'Get 1 GR', method: 'getGR' },
                            { text: 'Draw a card', method: 'drawCard' }
                        ]
                    },
                    source: this
                });
            }
        });
    }
    getGR() {
        this.controller.modifyGhostRock(1);
        this.game.addMessage('{0} uses {1} to get 1 GR', this.controller, this);
        return true;
    }
    drawCard() {
        requireContext(this.abilityContext).player.drawCardsToHand(1, this.abilityContext);
        this.game.addMessage('{0} uses {1} to draw a card', this.controller, this);
        return true;
    }
}
export = CarsonsCantina;
