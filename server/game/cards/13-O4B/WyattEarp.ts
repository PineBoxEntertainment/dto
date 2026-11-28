import { findOpponent, requireDude } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import Factions = require('../../Constants/Factions.js');
const { ShootoutStatuses } = require('../../Constants/index.js');
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
class WyattEarp extends DudeCard {
    static code = '21026';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            location: 'any',
            targetController: 'current',
            condition: () => this.controller.getFaction() === Factions.LawDogs,
            effect: ability.effects.reduceSelfCost('any', () => this.controller.deadPile.reduce((agg, card) => isDudeCard(card) ? agg + 1 : agg, 0) * 2)
        });
        this.persistentEffect({
            condition: () => this.isParticipating() && this.oppShooterCondition(),
            match: this.controller,
            effect: ability.effects.modifyPosseShooterBonus(2)
        });
        this.action({
            title: 'Cheatin\' Resolution: Wyatt Earp',
            playType: ['cheatin resolution'],
            target: {
                activePromptTitle: 'Choose a dude to ace',
                cardCondition: {
                    location: 'play area',
                    controller: 'opponent',
                    participating: true,
                    condition: card => isDudeCard(card) && (card.shootoutStatus === ShootoutStatuses.MarkShooter ||
                        card.shootoutStatus === ShootoutStatuses.LeaderShooter ||
                        card.isWanted())
                },
                cardType: ['dude'],
                gameAction: 'ace'
            },
            message: context => {
                const chosenTarget = requireDude(context.target);
                return this.game.addMessage('{0} uses {1} to ace {2}', context.player, this, chosenTarget);
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                this.game.resolveGameAction(GameActions.aceCard({ card: chosenTarget }), context);
            }
        });
    }
    oppShooterCondition() {
        if (!this.game.shootout) {
            return false;
        }
        const oppPosse = this.game.shootout.getPosseByPlayer(findOpponent(this.controller));
        if (!oppPosse) {
            return false;
        }
        return oppPosse.shooter && oppPosse.shooter.bounty > Number(oppPosse.shooter.bullets);
    }
}
export = WyattEarp;
