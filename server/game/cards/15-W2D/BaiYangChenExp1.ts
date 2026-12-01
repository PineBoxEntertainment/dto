import { requireAbility } from '../../types/cardScripts.js';
import DrawCard = require('../../drawcard.js');
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
class BaiYangChenExp1 extends DudeCard {
    static code = '23003';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            match: this,
            effect: ability.effects.cannotAttachCards(this, attachment => attachment instanceof DrawCard && !attachment.hasKeyword('technique'))
        });
        this.traitReaction({
            when: {
                onCardAbilityResolved: event => this.isParticipating() &&
                    event.ability.playTypePlayed() === 'shootout',
                onPassAction: event => this.isParticipating() &&
                    event.playWindow.name === 'shootout plays'
            },
            handler: context => {
                const resolvedAbility = requireAbility(context);
                this.removeEffects(effect => effect.gameAction === 'increaseBullets' ||
                    effect.gameAction === 'decreaseBullets');
                this.bullets = Number(this.getPrintedStat('bullets'));
                this.permanentBullets = 0;
                this.lastingEffect(resolvedAbility, ability => ({
                    until: {
                        onShootoutPhaseFinished: () => true
                    },
                    condition: () => this.isParticipating(),
                    match: this,
                    effect: ability.effects.modifyBullets(-context.player.hand.length)
                }));
            }
        });
        this.action({
            title: 'Bai Yang Chen',
            playType: ['noon'],
            ifCondition: context => context.player.ghostrock === 0,
            ifFailMessage: context => this.game.addMessage('{0} uses {1} but does not draw a card because they have {2} GR in stash', context.player, this, context.player.ghostrock),
            message: context => this.game.addMessage('{0} uses {1} to draw a card', context.player, this),
            handler: context => {
                this.game.resolveGameAction(GameActions.drawCards({
                    player: context.player,
                    amount: 1
                }), context);
            }
        });
    }
}
export = BaiYangChenExp1;
