import { requireDude, requireDudes } from '../../types/cardScripts.js';
import GameActions = require('../../GameActions/index.js');
import ActionCard = require('../../actioncard.js');
class StandTogether extends ActionCard {
    static code = '26060';
    setupCardAbilities() {
        this.action({ title: 'Shootout: Stand Together', playType: 'shootout',
            target: { activePromptTitle: 'Choose your unbooted dude', cardType: 'dude', cardCondition: { location: 'play area', controller: 'current', participating: true, booted: false } },
            handler: context => {
                const amount = Math.min(Number(requireDude(context.target).influence), this.game.getDudesInPlay(context.player, dude => dude.booted && dude.allowGameAction('unboot', context)).length);
                if(amount < 1) {
                    return;
                }
                this.game.promptForSelect(context.player, { activePromptTitle: 'Choose your dudes to unboot', cardType: 'dude', multiSelect: true, mode: 'exactly', numCards: amount,
                    cardCondition: { location: 'play area', controller: 'current', booted: true }, gameAction: 'unboot',
                    onSelect: (_player, cards) => {
                        for(const dude of requireDudes(cards)) {
                            this.game.resolveGameAction(GameActions.unbootCard({ card: dude }), context);
                        } return true;
                    }, source: this
                });
            }
        });
    }
}
export = StandTogether;
