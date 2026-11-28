import {requireCard} from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');

class EvaBrightEyes extends DudeCard {
    static code = '18011';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            match: this,
            effect: ability.effects.cannotCastSpell(this, card => 
                !requireCard(card).hasKeyword('spirit') ||
                !requireCard(card).hasOneOfKeywords(['sidekick', 'totem']))
        });

        this.action({
            title: 'Shootout: Eva Bright Eyes',
            playType: ['shootout'],
            cost: ability.costs.boot(card => card.parent === this &&
                card.hasKeyword('horse')),
            actionContext: { card: this, gameAction: ['sendHome', 'boot'] },
            message: context => 
                this.game.addMessage('{0} uses {1} and boots {2} to send her home booted', 
                    context.player, this, context.costs.boot),
            handler: context => {
                this.game.resolveGameAction(GameActions.sendHome({ card: this }), context);
            }
        });
    }
}


export = EvaBrightEyes;
