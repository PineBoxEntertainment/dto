import { findOpponent, requireShootout } from '../../types/cardScripts.js';
import type { CardScriptEvent } from '../../types/gameEvents.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import Factions = require('../../Constants/Factions.js');
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
class MorganLash extends DudeCard {
    static code = '19016';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            location: 'any',
            targetController: 'current',
            condition: () => this.controller.getFaction() === Factions.Outlaws,
            effect: ability.effects.reduceSelfCost('any', () => this.getHighestBounty())
        });
        this.persistentEffect({
            condition: () => this.isShooterMostWanted(),
            match: player => player.equals(this.controller),
            effect: ability.effects.modifyPosseShooterBonus(2)
        });
        this.reaction<CardScriptEvent<'onShooterPicked'>>({
            title: 'Morgan Lash',
            when: {
                onShooterPicked: event => event.card.controller === this.controller
            },
            message: context => this.game.addMessage('{0} uses {1} to raise {2}\'s bounty by 2', context.player, this, context.event.card),
            handler: context => {
                this.game.resolveGameAction(GameActions.addBounty({ card: context.event.card, amount: 2 }), context);
            }
        });
    }
    getHighestBounty() {
        return this.controller.cardsInPlay.filter(card => isDudeCard(card)).
            reduce((maxBounty, dude) => dude.bounty > maxBounty ? dude.bounty : maxBounty, 0);
    }
    isShooterMostWanted() {
        if (!this.game.shootout || !requireShootout(this.game).opposingPosse) {
            return false;
        }
        const myPosse = requireShootout(this.game).getPosseByPlayer(this.controller);
        const opponentPosse = requireShootout(this.game).getPosseByPlayer(findOpponent(this.controller));
        return myPosse?.shooter && opponentPosse?.shooter && myPosse.shooter.bounty > opponentPosse.shooter.bounty;
    }
}
export = MorganLash;
