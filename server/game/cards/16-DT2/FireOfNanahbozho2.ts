import { requireDude } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import SpellCard = require('../../spellcard.js');
class FireOfNanahbozho2 extends SpellCard {
    static code = '24210';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.attachmentRestriction({ type: 'deed' });
        this.whileAttached({
            effect: ability.effects.addKeyword('holy ground')
        });
        this.persistentEffect({
            targetController: 'any',
            condition: () => true,
            match: card => card.location === 'play area' &&
                isDudeCard(card) &&
                card.gamelocation === this.gamelocation &&
                card.hasKeyword('shaman') &&
                !this.isAffectedByFire(card),
            effect: ability.effects.modifySkillRating('shaman', 2)
        });
        this.spellAction({
            title: 'Fire of Nanahbozho',
            playType: ['noon', 'shootout'],
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Select a dude',
                cardCondition: {
                    location: 'play area',
                    controller: 'any',
                    condition: card => isDudeCard(card) && (card.isNearby(this.gamelocation) &&
                        card.isAtDeed())
                },
                cardType: ['dude'],
                gameAction: 'unboot'
            },
            difficulty: 10,
            message: context => {
                const chosenTarget = requireDude(context.target);
                return this.game.addMessage('{0} uses {1} to unboot {2} and make another play', context.player, this, chosenTarget);
            },
            onSuccess: (context) => {
                const chosenTarget = requireDude(context.target);
                this.game.resolveGameAction(GameActions.unbootCard({ card: chosenTarget }), context);
                if (chosenTarget.gamelocation === this.gamelocation) {
                    this.game.makePlayOutOfOrder(context.player, this, { title: 'Make another play' });
                }
            },
        });
    }
    isAffectedByFire(card: import('../../drawcard.js')) {
        const effects = this.game.effectEngine.getAppliedEffectsOnTarget(card);
        return effects && effects.some(effect => effect.source && ['25257', '10033'].includes(('code' in effect.source && typeof effect.source.code === 'string' ? effect.source.code : '')));
    }
}
export = FireOfNanahbozho2;
