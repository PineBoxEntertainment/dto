import DrawCard = require('../../drawcard.js');
import { isDudeCard } from '../../types/physicalCards.js';
import { requireDude } from '../../types/cardScripts.js';
import { requireCard, requireAbility } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
class BuckinBillyBallard extends DudeCard {
    static code = '16007';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            condition: () => this.hasHorse(),
            match: this,
            effect: [
                ability.effects.modifyBullets(1),
                ability.effects.modifyInfluence(1)
            ]
        });
        this.action({
            title: 'Buckin\' Billy Ballard',
            playType: ['noon', 'shootout'],
            target: {
                activePromptTitle: 'Choose a Horse',
                cardCondition: {
                    location: 'play area',
                    controller: 'current',
                    condition: card => card instanceof DrawCard && card.hasKeyword('horse') && card.parent === this
                },
                cardType: ['goods', 'spell'],
                autoSelect: true,
                gameAction: 'boot'
            },
            message: context => {
                const chosenTarget = requireCard(context.target);
                return this.game.addMessage('{0} uses {1} and boots {2} to draw a card', context.player, this, chosenTarget);
            },
            handler: context => {
                const chosenTarget = requireCard(context.target);
                const resolvedAbility = requireAbility(context);
                this.game.resolveGameAction(GameActions.bootCard({ card: chosenTarget }), context).thenExecute(() => {
                    context.player.drawCardsToHand(1, context);
                });
                resolvedAbility.selectAnotherTarget(context.player, context, {
                    activePromptTitle: 'Select a dude to boot',
                    waitingPromptTitle: 'Waiting for opponent to select dude',
                    cardCondition: card => isDudeCard(card) && (card.location === 'play area' &&
                        card.gamelocation === this.gamelocation),
                    cardType: 'dude',
                    onSelect: (player, card) => {
                        const selectedCard = requireDude(card);
                        this.game.resolveGameAction(GameActions.bootCard({ card: selectedCard }), context).thenExecute(() => {
                            this.game.addMessage('{0} uses {1} to boot {2}', player, this, selectedCard);
                        });
                        return true;
                    }
                });
            }
        });
    }
}
export = BuckinBillyBallard;
