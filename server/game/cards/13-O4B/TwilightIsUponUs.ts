import { requireDude, requireAbility } from '../../types/cardScripts.js';
import type Player = require('../../player.js');
import { isDudeCard } from '../../types/physicalCards.js';
import ActionCard = require('../../actioncard.js');
import GameActions = require('../../GameActions');
class TwilightIsUponUs extends ActionCard {
    static code = '21055';
    setupCardAbilities() {
        this.action({
            title: 'Shootout: Twilight Is Upon Us',
            playType: ['shootout'],
            target: {
                activePromptTitle: 'Choose your dude to join',
                cardCondition: {
                    location: 'play area',
                    controller: 'current',
                    participating: false,
                    condition: card => isDudeCard(card) && (card.isSkilled())
                },
                cardType: ['dude'],
                ifAble: true,
                gameAction: 'joinPosse'
            },
            message: context => this.game.addMessage('{0} uses {1} to give +2 bullets to all shooters with skilled dudes in their posse', context.player, this),
            handler: context => {
                const chosenTarget = context.target == null ? context.target : requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                if (chosenTarget) {
                    this.game.resolveGameAction(GameActions.joinPosse({ card: chosenTarget }), context).thenExecute(() => {
                        this.game.addMessage('{0} uses {1} to join {2} to posse', context.player, this, chosenTarget);
                    });
                }
                this.untilEndOfShootoutPhase(resolvedAbility, ability => ({
                    condition: () => this.game.shootout,
                    match: player => this.game.getPlayers().some(candidate => candidate === player && this.isSkilledDudeInPosse(candidate)),
                    effect: ability.effects.modifyPosseShooterBonus(2)
                }));
            }
        });
    }
    isSkilledDudeInPosse(player: Player) {
        if (!this.game.shootout) {
            return false;
        }
        const playerPosse = this.game.shootout.getPosseByPlayer(player);
        if (!playerPosse) {
            return false;
        }
        return !!playerPosse.findInPosse(dude => dude.isSkilled());
    }
}
export = TwilightIsUponUs;
