import { requireDude, requireContext } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import SpellCard = require('../../spellcard.js');
class ManySpeakAsOne2 extends SpellCard {
    static code = '24208';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.spellAction({
            title: 'Many Speak as One',
            playType: 'noon',
            cost: ability.costs.bootSelf(),
            difficulty: 9,
            onSuccess: (context) => {
                let ancestorspirit = context.player.placeToken('24260', requireDude(this.parent).gamelocation);
                this.game.addMessage('{0} uses {1} to bring a {2} into the {3}', context.player, this, ancestorspirit, requireDude(this.parent).locationCard);
            }
        });
    }
}
export = ManySpeakAsOne2;
