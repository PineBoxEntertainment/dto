import { requireDude } from '../../types/cardScripts.js';
import type { CardScriptEvent } from '../../types/gameEvents.js';
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');

class LenNuanez extends DudeCard {
    static code = '26024';
    setupCardAbilities() {
        this.reaction<CardScriptEvent<'onGadgetInvented'>>({
            title: 'Weapon React: Len Nuanez',
            when: { onGadgetInvented: event => event.scientist === this && event.gadget.hasKeyword('weapon') },
            target: {
                activePromptTitle: 'Choose a nearby dude to give the gadget to.',
                cardCondition: {
                    location: 'play area',
                    controller: 'current',
                    condition: card => card.isNearby(this.gamelocation)
                },
                cardType: 'dude'
            },
            message: context =>
                this.game.addMessage('{0} uses {1} to give the invented gadget weapon to {2}.', context.player, this, context.target),
            handler: context => {
                context.player.attach(context.event.gadget, requireDude(context.target), 'ability', () =>
                    this.game.addMessage('{0} uses {1} to move {2} from {3} to {4}.',
                        context.player, this, context.event.gadget, this, context.target)
                );
            }
        });
        this.reaction<CardScriptEvent<'onGadgetInvented'>>({
            title: 'Experimental React: Len Nuanez',
            when: { onGadgetInvented: event => event.scientist === this && event.gadget.hasKeyword('experimental') },
            message: context => this.game.addMessage('{0} uses {1} to unboot himself.', context.player, this),
            handler: context => {
                this.game.resolveGameAction(GameActions.unbootCard({ card: this }), context);
            }
        });
    }
}

export = LenNuanez;
