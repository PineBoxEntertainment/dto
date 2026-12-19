import { requireOpponent, requireBoardCard, requireAbility } from '../../types/cardScripts.js';
import type { ScriptContext } from '../../types/cardScripts.js';
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
class KevinWainwrightExp1 extends DudeCard {
    static code = '20017';
    setupCardAbilities() {
        this.action({
            title: 'Noon/Shootout: Kevin Wainwright (Exp.1)',
            playType: ['noon', 'shootout:join'],
            target: {
                activePromptTitle: 'Select location for Kevin to move to',
                cardCondition: {
                    location: 'play area',
                    controller: 'any',
                    condition: card =>
                        (!this.game.shootout || (this.game.shootout.shootoutLocation && this.game.shootout.shootoutLocation.uuid === card.uuid)) &&
                        this.game.getDudesAtLocation(card.uuid, dude => dude.hasOneOfKeywords(['abomination', 'huckster'])).length > 0
                },
                cardType: ['location']
            },
            actionContext: { card: this, gameAction: () => {
                if(this.game.shootout) {
                    const actionArray = ['joinPosse'];
                    if(this.isInShootoutLocation()) {
                        actionArray.unshift('moveDude');
                    }
                    return actionArray;
                }
                return 'moveDude';
            } },
            handler: context => {
                const chosenTarget = requireBoardCard(context.target);
                const resolvedAbility = requireAbility(context);
                let action: import('../../types/abilityDefinitions.js').AbilityGameAction<ScriptContext>;
                let actionText = '{0} uses {1} to move him to ';
                if(this.game.shootout) {
                    action = GameActions.joinPosse({ card: this });
                    actionText += 'the posse';
                } else {
                    action = GameActions.moveDude({
                        card: this,
                        targetUuid: chosenTarget.gamelocation
                    });
                    actionText += '{2}';
                }
                this.game.resolveGameAction(action, context);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: this,
                    effect: ability.effects.setAsStud()
                }));
                this.game.addMessage(actionText + ' and make him a stud', context.player, this, this.locationCard);
                if(this.game.getNumberOfPlayers() > 1 &&
                        requireOpponent(context.player).getDudesAtLocation(chosenTarget.gamelocation, dude => Number(dude.getGrit(context)) >= 11).length) {
                    context.player.drawCardsToHand(2, context);
                    this.game.addMessage('{0} uses {1} to draw 2 cards', context.player, this);
                }
            }
        });
    }
}
export = KevinWainwrightExp1;
