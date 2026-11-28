import { requireDude } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import SpellCard = require('../../spellcard.js');
class SpiritDance extends SpellCard {
    static code = '09032';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.spellAction({
            title: 'Spirit Dance',
            playType: 'shootout',
            cost: ability.costs.bootSelf(),
            difficulty: 10,
            onSuccess: (context) => {
                const naturespirit = context.player.placeToken('09042', requireDude(this.parent).gamelocation);
                this.game.resolveGameAction(GameActions.joinPosse({ card: naturespirit }), context).thenExecute(() => {
                    this.game.addMessage('{0} uses {1} to bring a {2} into their posse', context.player, this, naturespirit);
                });
            }
        });
    }
}
export = SpiritDance;
