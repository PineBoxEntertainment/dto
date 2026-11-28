import DrawCard = require('../../drawcard.js');
import { requireContext, requireAbility } from '../../types/cardScripts.js';
import { requireCard } from '../../types/cardScripts.js';
import { requireDude } from '../../types/cardScripts.js';
import ActionCard = require('../../actioncard.js');
import GameActions = require('../../GameActions/index.js');
class Mugging extends ActionCard {
    static code = '13019';
    setupCardAbilities() {
        this.job({
            title: 'Mugging',
            playType: 'noon',
            target: {
                activePromptTitle: 'Mark an opposing dude',
                cardCondition: { location: 'play area', controller: 'opponent' },
                cardType: ['dude']
            },
            message: context => {
                const chosenTarget = requireDude(context.target);
                return this.game.addMessage('{0} plays {1} on {2}', context.player, this, chosenTarget);
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                this.game.promptForSelect(context.player, {
                    activePromptTitle: 'Select up to 2 attachments',
                    waitingPromptTitle: 'Waiting for opponent to select attachments',
                    cardCondition: card => card instanceof DrawCard && card.parent === chosenTarget,
                    cardType: ['goods', 'spell', 'action'],
                    numCards: 2,
                    multiSelect: true,
                    gameAction: 'boot',
                    onSelect: (player, cards) => {
                        if (!Array.isArray(cards)) {
                            throw new TypeError('This selection requires a card collection');
                        }
                        const selectedCards = cards.map(requireCard);
                        player.bootCards(selectedCards, context);
                        this.game.addMessage('{0} uses {1} to boot {2} attached to {3}', player, this, selectedCards, chosenTarget);
                        return true;
                    }
                });
            },
            onSuccess: (job, jobContext) => {
                const context = requireContext(jobContext);
                this.game.resolveGameAction(GameActions.sendHome({ card: requireDude(job.mark) }), context).thenExecute(() => this.game.addMessage('{0} uses {1} to send {2} home booted', context.player, this, job.mark));
                requireAbility(context).selectAnotherTarget(context.player, context, {
                    activePromptTitle: 'Select up to 2 attachments',
                    waitingPromptTitle: 'Waiting for opponent to select attachments',
                    cardCondition: card => card instanceof DrawCard && card.parent === job.mark && card.booted,
                    cardType: ['goods', 'spell', 'action'],
                    numCards: 2,
                    multiSelect: true,
                    gameAction: 'ace',
                    onSelect: (player, cards) => {
                        if (!Array.isArray(cards)) {
                            throw new TypeError('This selection requires a card collection');
                        }
                        const selectedCards = cards.map(requireCard);
                        player.aceCards(selectedCards, () => this.game.addMessage('{0} uses {1} to ace {2} attached to {3}', player, this, selectedCards, job.mark), {}, context);
                        return true;
                    }
                });
            }
        });
    }
}
export = Mugging;
