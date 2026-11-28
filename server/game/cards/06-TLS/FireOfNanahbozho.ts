import { requireDude } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import SpellCard = require('../../spellcard.js');
class FireOfNanahbozho extends SpellCard {
    static code = '10033';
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
                card.hasKeyword('shaman'),
            effect: ability.effects.modifySkillRating('shaman', 2)
        });
        this.spellAction({
            title: 'Fire of Nanahbozho',
            playType: ['noon', 'shootout'],
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Select a dude',
                cardCondition: { location: 'play area', controller: 'any', condition: card => isDudeCard(card) && (card.gamelocation === this.gamelocation) },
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
                this.game.makePlayOutOfOrder(context.player, this, { title: 'Make another play' });
            },
        });
    }
}
export = FireOfNanahbozho;
