import { requireCard, requireDude, requireAbility } from '../../types/cardScripts.js';
import DrawCard = require('../../drawcard.js');
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import SpellCard = require('../../spellcard.js');
class MindTwist extends SpellCard {
    static code = '22046';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.spellAction({
            title: 'Noon/Shootout: Boot a spell',
            playType: ['noon', 'shootout'],
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Choose a spell to boot',
                cardCondition: {
                    location: 'play area',
                    controller: 'any',
                    condition: (card, context) => card instanceof DrawCard && card !== this &&
                        card.parent && isDudeCard(card.parent) &&
                        (!this.game.shootout || (this.parent?.isParticipating() && this.parent?.controller !== context.player)) &&
                        card.gamelocation === this.gamelocation
                },
                cardType: ['spell'],
                gameAction: 'boot'
            },
            difficulty: 6,
            onSuccess: (context) => {
                const chosenTarget = requireCard(context.target);
                this.game.resolveGameAction(GameActions.bootCard({ card: chosenTarget }), context).thenExecute(() => {
                    this.game.addMessage('{0} uses {1} to boot {2}', context.player, this, chosenTarget);
                });
            },
        });
        this.spellAction({
            title: 'Noon: Set influence to 1',
            playType: ['noon'],
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Choose a dude',
                cardCondition: {
                    location: 'play area',
                    controller: 'any',
                    condition: card => isDudeCard(card) && (card.gamelocation === this.gamelocation)
                },
                cardType: ['dude']
            },
            difficulty: 6,
            onSuccess: (context) => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: chosenTarget,
                    effect: [
                        ability.effects.setInfluence(1),
                        ability.effects.cannotIncreaseInfluence('any', context => context.source !== this),
                        ability.effects.cannotDecreaseInfluence('any', context => context.source !== this)
                    ]
                }));
                this.game.addMessage('{0} uses {1} to set {2}\'s influence to 1 until after Sundown', context.player, this, chosenTarget);
            },
        });
    }
}
export = MindTwist;
