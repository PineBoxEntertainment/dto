import { requireDude } from '../../types/cardScripts.js';
import ActionCard = require('../../actioncard.js');
import GameActions = require('../../GameActions');
class HellsCominWithMe extends ActionCard {
    static code = '22054';
    setupCardAbilities() {
        this.action({
            title: 'Shootout: Hell\'s Comin\' With Me!',
            playType: ['shootout:join'],
            target: {
                activePromptTitle: 'Choose your dude to join',
                cardCondition: { location: 'play area', controller: 'current', participating: false },
                cardType: ['dude'],
                gameAction: 'joinPosse'
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                this.game.resolveGameAction(GameActions.joinPosse({ card: chosenTarget })).thenExecute(() => {
                    this.game.addMessage('{0} uses {1} to join {2} to posse', context.player, this, chosenTarget);
                    if (chosenTarget.hasAttachmentWithKeywords(['sidekick'])) {
                        this.game.makePlayOutOfOrder(context.player, this, {
                            title: `Make shootout play with a card attached to ${chosenTarget.title}`
                        });
                    }
                });
            }
        });
    }
}
export = HellsCominWithMe;
