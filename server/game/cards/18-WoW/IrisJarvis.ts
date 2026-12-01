import { requireAbility, requireDude, requireCard, requireOpponent } from '../../types/cardScripts.js';
import GameActions = require('../../GameActions/index.js');
import DudeCard = require('../../dudecard.js');
class IrisJarvis extends DudeCard {
    static code = '26018';
    setupCardAbilities() {
        this.action({ title: 'Resolution: Boot an opposing wanted dude', playType: 'resolution',
            target: { activePromptTitle: 'Choose an opposing wanted dude', cardType: 'dude', gameAction: 'boot', cardCondition: { location: 'play area', controller: 'opponent', participating: true, wanted: true } },
            handler: context => {
                this.game.resolveGameAction(GameActions.bootCard({ card: requireDude(context.target) }), context);
                if(requireOpponent(context.player).isCheatin()) {
                    requireAbility(context).selectAnotherTarget(context.player, context, {
                        activePromptTitle: 'You may boot an opposing card', gameAction: 'boot',
                        cardCondition: { location: 'play area', controller: 'opponent', participating: true },
                        onSelect: (_player, card) => {
                            this.game.resolveGameAction(GameActions.bootCard({ card: requireCard(card) }), context); return true;
                        }, source: this
                    });
                }
            }
        });
    }
}
export = IrisJarvis;
