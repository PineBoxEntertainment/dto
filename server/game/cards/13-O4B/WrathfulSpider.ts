import { findOpponent, requireShootout, requireDude, requireAbility } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import SpellCard = require('../../spellcard.js');
class WrathfulSpider extends SpellCard {
    static code = '21047';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.spellAction({
            title: 'Cheatin\' Resolution: Send shooter home',
            playType: ['cheatin resolution'],
            cost: ability.costs.bootSelf(),
            actionContext: { card: this.getOpposingShooter(), gameAction: ['sendHome', 'boot'] },
            difficulty: 5,
            onSuccess: (context) => {
                const oppShooter = this.getOpposingShooter();
                if (!oppShooter) {
                    return;
                }
                requireShootout(this.game).sendHome(oppShooter, context)
                    .thenExecute(() => this.game.addMessage('{0} uses {1} to send {2} home booted', context.player, this, oppShooter));
            },
        });
        this.spellAction({
            title: 'Shootout: Give dude -1 bullets',
            playType: ['shootout'],
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Choose opposing dude',
                choosingPlayer: 'current',
                cardCondition: { location: 'play area', controller: 'opponent', participating: true },
                cardType: ['dude']
            },
            difficulty: 6,
            onSuccess: (context) => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: chosenTarget,
                    effect: ability.effects.modifyBullets(-1)
                }));
                if (Number(context.totalPullValue) - 6 >= Number(context.difficulty)) {
                    this.game.resolveGameAction(GameActions.bootCard({ card: chosenTarget }), context)
                        .thenExecute(() => this.game.addMessage('{0} uses {1} to give {2} -1 bullets and boot them', context.player, this, chosenTarget));
                }
                else {
                    this.game.addMessage('{0} uses {1} to give {2} -1 bullets', context.player, this, chosenTarget);
                }
            },
        });
    }
    getOpposingShooter() {
        if (!this.game.shootout) {
            return;
        }
        const opponentPosse = this.game.shootout.getPosseByPlayer(findOpponent(this.controller));
        if (!opponentPosse) {
            return null;
        }
        return opponentPosse.shooter;
    }
}
export = WrathfulSpider;
