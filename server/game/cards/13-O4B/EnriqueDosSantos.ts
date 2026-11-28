import { requireAbility } from '../../types/cardScripts.js';
import type { CardScriptEvent } from '../../types/gameEvents.js';
import DudeCard = require('../../dudecard.js');
class EnriqueDosSantos extends DudeCard {
    static code = '21023';
    setupCardAbilities() {
        this.reaction<CardScriptEvent<'onDudeAcceptedCallOut'>>({
            title: 'React: Enrique Dos Santos',
            when: {
                onDudeAcceptedCallOut: event => event.caller === this &&
                    event.callee.isWanted() &&
                    !event.callee.isAtHome()
            },
            message: context => this.game.addMessage('{0} uses {1} to prevent other dudes from joining mark\'s posse', context.player, this),
            handler: context => {
                const resolvedAbility = requireAbility(context);
                this.lastingEffect(resolvedAbility, ability => ({
                    until: {
                        onShootoutPossesGathered: () => true,
                        onShootoutPhaseFinished: () => true
                    },
                    match: context.event.callee.controller,
                    effect: ability.effects.otherDudesCannotJoin()
                }));
            }
        });
    }
}
export = EnriqueDosSantos;
