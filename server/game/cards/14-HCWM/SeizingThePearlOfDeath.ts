import { requireOpponent, requireDude, requireAbility } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import GameActions = require('../../GameActions/index.js');
import TechniqueCard = require('../../techniquecard.js');
class SeizingThePearlOfDeath extends TechniqueCard {
    static code = '22056';
    setupCardAbilities() {
        this.techniqueAction({
            title: 'Seizing the Pearl of Death',
            playType: ['cheatin resolution'],
            onSuccess: (context) => {
                const resolvedAbility = requireAbility(context);
                context.player.drawCardsToHand(1, context);
                resolvedAbility.selectAnotherTarget(context.player, context, {
                    activePromptTitle: 'Choose a dude to send home',
                    waitingPromptTitle: 'Waiting for opponent to select a dude',
                    cardCondition: card => isDudeCard(card) && (card.location === 'play area' &&
                        card.gamelocation === context.kfDude.gamelocation),
                    cardType: 'dude',
                    gameAction: ['sendHome', 'boot'],
                    multiSelect: true,
                    numCards: 1,
                    onSelect: (player, cards) => {
                        const selectedCard = requireDude(Array.isArray(cards) ? cards[0] : cards);
                        this.game.resolveGameAction(GameActions.sendHome({ card: selectedCard }), context).thenExecute(() => {
                            this.game.addMessage('{0} uses {1} to send {2} home booted', player, this, selectedCard);
                        });
                        return true;
                    },
                    source: this
                });
                if(this.game.shootout) {
                    this.game.resolveGameAction(GameActions.decreaseCasualties({
                        player: context.player,
                        amount: 1
                    }), context).thenExecute(() => {
                        this.game.addMessage('{0} uses {1} to reduce their casualties by 1', context.player, this);
                    });
                    this.game.resolveGameAction(GameActions.increaseCasualties({
                        player: requireOpponent(context.player),
                        amount: 1
                    }), context).thenExecute(() => {
                        this.game.addMessage('{0} uses {1} to increase {2}\'s casualties by 1', context.player, this, context.player.getOpponent());
                    });
                }
                if(!context.player.isCheatin()) {
                    this.untilEndOfRound(resolvedAbility, ability => ({
                        match: context.kfDude,
                        effect: [
                            ability.effects.modifyBullets(1),
                            ability.effects.modifyInfluence(1)
                        ]
                    }));
                    this.game.addMessage('{0} uses {1} to give {2} +1 bullets and +1 influence', context.player, this, context.kfDude);
                }
            }
        });
    }
}
export = SeizingThePearlOfDeath;
