import { requireDude, requireAbility } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import OutfitCard = require('../../outfitcard.js');
class BlackHillsGuardians extends OutfitCard {
    static code = '24007';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            targetController: 'opponent',
            condition: () => true,
            match: card => card.location === 'play area' &&
                isDudeCard(card) &&
                card.locationCard &&
                card.locationCard.hasKeyword('holy ground'),
            effect: ability.effects.cannotRefuseCallout()
        });
        this.action({
            title: 'Shootout: Black Hills Guardians',
            playType: ['shootout'],
            cost: ability.costs.boot(card => card.location === 'play area' &&
                card.controller === this.owner &&
                card.hasKeyword('holy ground')),
            repeatable: true,
            handler: context => {
                const resolvedAbility = requireAbility(context);
                resolvedAbility.selectAnotherTarget(context.player, context, {
                    activePromptTitle: 'Select a dude to join',
                    waitingPromptTitle: 'Waiting for opponent to select dude',
                    cardCondition: card => isDudeCard(card) && (card.gamelocation === requireDude(context.costs.boot).uuid),
                    cardType: 'dude',
                    gameAction: 'joinPosse',
                    onSelect: (player, card) => {
                        const selectedCard = requireDude(card);
                        this.game.resolveGameAction(GameActions.joinPosse({ card: selectedCard }), context).thenExecute(() => {
                            this.game.addMessage('{0} uses {1} to move {2} into the shootout', player, this, selectedCard);
                        });
                        return true;
                    },
                    source: this
                });
            }
        });
    }
}
export = BlackHillsGuardians;
