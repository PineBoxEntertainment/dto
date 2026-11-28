import type AbilityDsl = require('../../abilitydsl.js');
import SpellCard = require('../../spellcard.js');
class StoicBuffalo extends SpellCard {
    static code = '25048';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.spellAction({
            title: 'Draw card after pass',
            playType: ['shootout'],
            cost: ability.costs.bootSelf(),
            difficulty: 9,
            onSuccess: (context) => {
                const eventHandler = (event: import('../../types/gameEvents.js').CardScriptEvent<'onPassAction'>) => {
                    if (event.playWindow.name === 'shootout plays' && context.player.equals(event.player)) {
                        context.player.drawCardsToHand(1, context).thenExecute(() => this.game.addMessage('{0} draws a card thanks to {1}', context.player, this));
                    }
                };
                this.game.on('onPassAction', eventHandler);
                this.game.once('onShootoutRoundFinished', () => {
                    this.game.removeListener('onPassAction', eventHandler);
                });
                this.game.addMessage('{0} uses {1} to draw a card each time they pass this shootout round', context.player, this);
            },
        });
    }
}
export = StoicBuffalo;
