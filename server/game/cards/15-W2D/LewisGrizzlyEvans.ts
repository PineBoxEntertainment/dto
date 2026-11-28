import { findOpponent, requireOpponent, requireDude, requireAbility, requireShootout } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
class LewisGrizzlyEvans extends DudeCard {
    static code = '23014';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            condition: () => this.game.shootout && !this.areWeaponsInOppPosse(),
            match: this,
            effect: ability.effects.setAsStud()
        });
        this.persistentEffect({
            condition: () => this.game.shootout &&
                this.game.shootout.getPosseSize(this.controller) > 1,
            match: this,
            effect: ability.effects.addCardAction({
                title: 'Shootout: Lewis "Grizzly" Evans',
                playType: ['shootout'],
                cost: ability.costs.bootSelf(),
                target: {
                    activePromptTitle: 'Choose dude to boot',
                    cardCondition: {
                        location: 'play area',
                        controller: 'opponent',
                        participating: true,
                        condition: card => isDudeCard(card) && (Number(card.value) < Number(this.value))
                    },
                    cardType: ['dude'],
                    gameAction: 'boot'
                },
                message: context => {
                    const chosenTarget = requireDude(context.target);
                    return this.game.addMessage('{0} uses {1} to boot {2} and both of them do not contribute to draw hand bonuses ' +
                        ' unless they are alone', context.player, this, chosenTarget);
                },
                handler: context => {
                    const chosenTarget = requireDude(context.target);
                    const resolvedAbility = requireAbility(context);
                    this.game.resolveGameAction(GameActions.bootCard({ card: chosenTarget }), context);
                    this.applyAbilityEffect(resolvedAbility, ability => ({
                        condition: () => this.game.shootout &&
                            requireShootout(this.game).getPosseSize(context.player) > 1,
                        match: card => card.equals?.(this),
                        effect: ability.effects.doesNotProvideBulletRatings()
                    }));
                    this.applyAbilityEffect(resolvedAbility, ability => ({
                        condition: () => this.game.shootout &&
                            requireShootout(this.game).getPosseSize(chosenTarget.controller) > 1,
                        match: card => card.equals?.(chosenTarget),
                        effect: ability.effects.doesNotProvideBulletRatings()
                    }));
                }
            })
        });
    }
    areWeaponsInOppPosse() {
        if (!this.game.shootout) {
            return false;
        }
        const oppPosse = this.game.shootout.getPosseByPlayer(findOpponent(this.controller));
        if (!oppPosse) {
            return false;
        }
        return oppPosse.findInPosse(dude => dude.hasAttachmentWithKeywords(['weapon']));
    }
}
export = LewisGrizzlyEvans;
