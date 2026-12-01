import {requireCard} from '../../types/cardScripts.js';
import type {CardScriptEvent} from '../../types/gameEvents.js';
import {requireAbility, requireShootout} from '../../types/cardScripts.js';
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');

class DaveSlimGorman extends DudeCard {
    static code = '18042';
    setupCardAbilities() {
        this.reaction<CardScriptEvent<'onPullSuccess'>>({
            title: 'Dave "Slim" Gorman',
            when: {
                onPullSuccess: event => event.source &&
                    event.pullingDude === this &&
                    event.source.getType() === 'spell' &&
                    event.source.isHex() &&
                    event.context && event.context.ability?.playTypePlayed?.() === 'shootout'
            },
            message: context =>
                this.game.addMessage('{0} uses {1} and discards {2} to make all dudes in the shootout draws for the round',
                    context.player, this, context.event.source),
            handler: context => {
                const resolvedAbility = requireAbility(context);

                this.game.resolveGameAction(GameActions.discardCard({ card: requireCard(context.event.source) }), context).thenExecute(() => {
                    this.untilEndOfShootoutRound(resolvedAbility, ability => ({
                        match: requireShootout(this.game).getParticipants(),
                        effect: ability.effects.setAsDraw()
                    }));
                });
            }
        });
    }
}

export = DaveSlimGorman;
