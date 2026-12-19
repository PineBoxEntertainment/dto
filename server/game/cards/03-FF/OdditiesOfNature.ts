import { requireDude } from '../../types/cardScripts.js';
import { requireAbility } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import OutfitCard = require('../../outfitcard.js');
class OdditiesOfNature extends OutfitCard {
    static code = '05001';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            condition: () => true,
            match: card => isDudeCard(card) &&
                card.hasKeyword('abomination') &&
                card.isInTownSquare(),
            effect: ability.effects.modifyInfluence(1)
        });
        this.action({
            title: 'Noon: Oddities of Nature',
            playType: ['noon'],
            cost: [
                ability.costs.bootSelf(),
                ability.costs.boot(card => card.location === 'play area' &&
                    card.controller === this.owner &&
                    isDudeCard(card) &&
                    card.hasKeyword('abomination') &&
                    card.isInTownSquare())
            ],
            message: context => this.game.addMessage('{0} uses {1} and boots {2} to gain 1 GR', context.player, this, context.costs.boot),
            handler: context => {
                const resolvedAbility = requireAbility(context);
                context.player.modifyGhostRock(1);
                resolvedAbility.selectAnotherTarget(context.player, context, {
                    activePromptTitle: 'Choose a dude to boot',
                    cardCondition: card => isDudeCard(card) && (card.location === 'play area' &&
                        card.controller !== context.player &&
                        card.isInTownSquare()),
                    cardType: 'dude',
                    gameAction: 'boot',
                    onSelect: (player, card) => {
                        const selectedCard = requireDude(card);
                        this.game.resolveGameAction(GameActions.bootCard({ card: selectedCard }), context).thenExecute(() => {
                            this.game.addMessage('{0} uses {1} to boot {2}', player, this, selectedCard);
                        });
                        return true;
                    },
                    source: this
                });
            }
        });
    }
}
export = OdditiesOfNature;
