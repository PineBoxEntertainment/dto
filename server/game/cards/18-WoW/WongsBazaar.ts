import { requireContext, requireOpponent } from '../../types/cardScripts.js';
import type { ScriptContext } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DeedCard = require('../../deedcard.js');

class WongsBazaar extends DeedCard {
    private abilityContext?: ScriptContext;
    static code = '26036';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Wong\'s Bazaar',
            playType: 'cheatin resolution',
            cost: ability.costs.bootSelf(),
            handler: context => {
                this.abilityContext = context;
                if(requireOpponent(this.controller).ghostrock > 0) {
                    this.game.promptWithMenu(this.controller, this, {
                        activePrompt: {
                            menuTitle: 'Choose cheatin\' punishment',
                            buttons: [
                                { text: 'Steal 1 GR', method: 'takeGR' },
                                { text: 'Draw a card', method: 'drawCard' }
                            ]
                        },
                        source: this
                    });
                } else {
                    this.drawCard();
                }
            }
        });
    }

    takeGR() {
        this.controller.modifyGhostRock(1);
        requireOpponent(this.controller).modifyGhostRock(-1);
        this.game.addMessage('{0} uses {1} to steal 1 GR from their opponent.', this.controller, this);
        return true;
    }

    drawCard() {
        requireContext(this.abilityContext).player.drawCardsToHand(1, this.abilityContext);
        this.game.addMessage('{0} uses {1} to draw a card.', this.controller, this);
        return true;
    }
}

export = WongsBazaar;
