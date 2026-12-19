import { requireDude, requireCard } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import DudeCard = require('../../dudecard.js');
class Pianogeist extends DudeCard {
    static code = '26005';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({ condition: () => this.getGameLocation()?.isOpponentsHome(this.controller), match: this, effect: ability.effects.modifyUpkeep(-1) });
        this.action({
            title: 'Noon: Visit a wealthy player', playType: 'noon',
            target: { activePromptTitle: 'Choose a home', cardType: 'outfit',
                cardCondition: card => card.getType() === 'outfit' && requireCard(card).controller.ghostrock > this.controller.ghostrock },
            handler: context => {
                const home = requireCard(context.target);
                this.game.resolveGameAction(GameActions.moveDude({ card: this, targetUuid: home.uuid }), context).thenExecute(event => {
                    if(event.isNull()) {
                        return;
                    }
                    this.game.promptForSelect(context.player, {
                        activePromptTitle: 'You may boot a dude here', cardType: 'dude', gameAction: 'boot',
                        cardCondition: card => card.location === 'play area' && card.gamelocation === home.uuid,
                        onSelect: (_player, card) => {
                            this.game.resolveGameAction(GameActions.bootCard({ card: requireDude(card) }), context); return true;
                        }, source: this
                    });
                });
            }
        });
    }
}
export = Pianogeist;
