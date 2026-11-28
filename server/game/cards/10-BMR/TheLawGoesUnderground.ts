import {requireDude, requireContext, requireOpponent} from '../../types/cardScripts.js';
import {requireShootout} from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import ActionCard = require('../../actioncard.js');
import GameActions = require('../../GameActions');

class TheLawGoesUnderground extends ActionCard {
    static code = '18040';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'The Law Goes Underground',
            playType: ['resolution'],
            cost: ability.costs.choose({
                'Boot Stud': ability.costs.boot({
                    controller: 'current',
                    type: 'dude',
                    condition: card => this.game.shootout && card.isStud() && card.isParticipating()
                }),
                'Discard Stud': ability.costs.discardFromPlay({
                    controller: 'current',
                    type: 'dude',
                    condition: card => this.game.shootout && card.isStud() && card.isParticipating()
                })
            }),
            handler: context => {

                const actor = requireDude(context.costs.boot ? context.costs.boot : context.costs.discardFromPlay);
                const actorIsDeputy = actor.hasKeyword('deputy');
                if(actorIsDeputy) {
                    const opposingShooter = requireDude(requireContext(requireShootout(this.game).getPosseByPlayer(requireOpponent(context.player))).shooter);
                    this.game.resolveGameAction(GameActions.sendHome({ card: opposingShooter, options: { needToBoot: true } }), context);
                    this.game.addMessage('{0} uses {1} to send {2} home because {3} is a Deputy', context.player, this, opposingShooter, actor);
                }
                requireShootout(this.game).actOnPlayerPosse(context.player, card => requireShootout(this.game).sendHome(card, context));
                this.game.addMessage('{0} uses {1} and {2} {3} to flee to their hideout', context.player, this, context.costs.boot ? 'boots' : 'discards', actor);
            }
        });
    }
}


export = TheLawGoesUnderground;
