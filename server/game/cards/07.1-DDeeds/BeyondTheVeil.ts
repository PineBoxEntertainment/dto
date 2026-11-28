import { requireCard, type ScriptContext } from '../../types/cardScripts.js';
import { requireDude } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import OutfitCard = require('../../outfitcard.js');
class BeyondTheVeil extends OutfitCard {
    static code = '11002';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            condition: () => true,
            match: card => card.location === 'play area' &&
                isDudeCard(card) &&
                card.locationCard &&
                card.locationCard.hasAttachmentWithKeywords(['totem']),
            effect: [
                ability.effects.modifyInfluence(1)
            ]
        });
        this.action({
            title: 'Noon: Beyond the Veil',
            playType: ['noon'],
            cost: [
                ability.costs.bootSelf(),
                ability.costs.boot<ScriptContext>((card, context) => card.parent &&
                    card.controller === this.owner &&
                    card.hasKeyword('totem') &&
                    (!context.target || card.gamelocation !== requireDude(context.target).gamelocation))
            ],
            target: {
                activePromptTitle: 'Choose a dude to move',
                cardCondition: {
                    location: 'play area',
                    controller: 'current'
                },
                cardType: ['dude'],
                gameAction: 'moveDude'
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                this.game.resolveGameAction(GameActions.moveDude({
                    card: chosenTarget,
                    targetUuid: requireCard(context.costs.boot).gamelocation
                }), context).thenExecute(() => {
                    this.game.addMessage('{0} uses {1} and boots {2} to move {3} to {4}', context.player, this, context.costs.boot, chosenTarget, requireCard(context.costs.boot).parent);
                });
            }
        });
    }
}
export = BeyondTheVeil;
