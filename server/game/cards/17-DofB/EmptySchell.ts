import { requireDude } from '../../types/cardScripts.js';
import type { CardScriptEvent } from '../../types/gameEvents.js';
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions');
class EmptySchell extends DudeCard {
    static code = '25009';
    setupCardAbilities() {
        this.reaction<CardScriptEvent<'onCasualtyChosen'>>({
            title: 'Send Dude home booted',
            triggerBefore: true,
            when: {
                onCasualtyChosen: event => this.equals(event.card)
            },
            target: {
                activePromptTitle: 'Select dude to send home',
                cardCondition: { location: 'play area', controller: 'opponent', participating: true },
                cardType: ['dude'],
                gameAction: 'sendHome'
            },
            message: context => {
                const chosenTarget = requireDude(context.target);
                return this.game.addMessage('{0} uses {1} to send {2} home', context.player, this, chosenTarget);
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                this.game.resolveGameAction(GameActions.sendHome({
                    card: chosenTarget,
                    options: { needToBoot: false }
                }), context);
            }
        });
    }
}
export = EmptySchell;
