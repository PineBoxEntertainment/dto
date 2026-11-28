import DrawCard = require('../../drawcard.js');
import { requireCard, requireAbility } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import NullEvent = require('../../NullEvent.js');
import SpellCard = require('../../spellcard.js');
class PhantomFingers extends SpellCard {
    static code = '10030';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.spellAction({
            title: 'Phantom Fingers',
            playType: ['noon', 'shootout'],
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Choose a goods card',
                cardCondition: {
                    location: 'play area',
                    controller: 'opponent',
                    condition: card => card instanceof DrawCard && (card.gamelocation === this.gamelocation ||
                        !!card.parent && card.parent.isAdjacent(this.gamelocation) &&
                            (!this.game.shootout || card.parent.isParticipating()))
                },
                cardType: ['goods']
            },
            difficulty: 6,
            onSuccess: (context) => {
                const chosenTarget = requireCard(context.target);
                const resolvedAbility = requireAbility(context);
                const event = this.game.resolveGameAction(GameActions.bootCard({ card: chosenTarget }), context);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: chosenTarget,
                    effect: ability.effects.blankExcludingKeywords
                }));
                const msgText = (event instanceof NullEvent) ? 'target' : 'boot';
                this.game.addMessage('{0} uses {1} to {2} {3}, and it loses all traits, abilities, and bullet bonuses', context.player, this, msgText, chosenTarget);
                if (chosenTarget.hasOneOfKeywords(['mystical', 'gadget'])) {
                    context.player.drawCardsToHand(1, context);
                    this.game.addMessage('{0} draws a card thanks to {1}', context.player, this);
                }
            },
        });
    }
}
export = PhantomFingers;
