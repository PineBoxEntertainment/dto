import { requireContext, requireOpponent, requireCard, requireDude, requireAbility, requireShootout } from '../../types/cardScripts.js';
import DrawCard = require('../../drawcard.js');
import TechniqueCard = require('../../techniquecard.js');
class RabbitsSweepingSnare extends TechniqueCard {
    static code = '24241';
    setupCardAbilities() {
        this.techniqueAction({
            title: 'Shootout: Rabbit\'s Sweeping Snare',
            playType: ['shootout'],
            target: {
                activePromptTitle: 'Choose dude',
                choosingPlayer: 'current',
                cardCondition: { location: 'play area', controller: 'opponent', participating: true },
                cardType: ['dude']
            },
            onSuccess: (context) => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: chosenTarget,
                    effect: ability.effects.setAsDraw()
                }));
                this.game.addMessage('{0} uses {1} to set {2} as draw', context.player, this, chosenTarget);
                const myDudes = requireContext(requireShootout(this.game).getPosseByPlayer(this.controller)).getDudes();
                const oppDudes = requireContext(requireShootout(this.game).getPosseByPlayer(requireOpponent(this.controller))).getDudes();
                if(myDudes.length <= oppDudes.length) {
                    resolvedAbility.selectAnotherTarget(context.player, context, {
                        activePromptTitle: 'Select cards to boot',
                        waitingPromptTitle: 'Waiting for opponent to select cards',
                        cardCondition: card => card instanceof DrawCard && card.parent === chosenTarget,
                        gameAction: 'boot',
                        multiSelect: true,
                        numCards: 2,
                        onSelect: (player, cards) => {
                            if(!Array.isArray(cards)) {
                                throw new TypeError('This selection requires a card collection');
                            }
                            const selectedCards = cards.map(requireCard);
                            player.bootCards(selectedCards, context, bootedCards => this.game.addMessage('{0} uses {1} to boot {2}', player, this, bootedCards));
                            return true;
                        }
                    });
                }
            }
        });
    }
}
export = RabbitsSweepingSnare;
