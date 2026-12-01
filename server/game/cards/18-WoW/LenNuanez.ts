import { requireDude } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type { CardScriptEvent } from '../../types/gameEvents.js';
import GameActions = require('../../GameActions/index.js');
import DudeCard = require('../../dudecard.js');
class LenNuanez extends DudeCard {
    static code = '26024';
    setupCardAbilities() {
        this.reaction<CardScriptEvent<'onGadgetInvented'>>({ title: 'React: Attach the invented Weapon',
            when: { onGadgetInvented: event => event.scientist === this && event.gadget.hasKeyword('Weapon') },
            target: { activePromptTitle: 'Choose a nearby dude', cardType: 'dude', cardCondition: { location: 'play area', condition: card => isDudeCard(card) && card.isNearby(this.gamelocation) } },
            handler: context => {
                context.player.attach(context.event.gadget, requireDude(context.target), 'ability');
            }
        });
        this.reaction({ title: 'React: Unboot Len', when: { onGadgetInvented: event => event.scientist === this && event.gadget.hasKeyword('Experimental') },
            handler: context => this.game.resolveGameAction(GameActions.unbootCard({ card: this }), context)
        });
    }
}
export = LenNuanez;
