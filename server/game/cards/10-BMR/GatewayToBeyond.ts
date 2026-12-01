import {requireCard} from '../../types/cardScripts.js';
import {requireAbility} from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import OutfitCard = require('../../outfitcard.js');

class GatewayToBeyond extends OutfitCard {
    static code = '18002';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Noon: Gateway to Beyond',
            playType: ['noon'],
            cost: ability.costs.bootSelf(),
            handler: context => {
                const resolvedAbility = requireAbility(context);

                const controlledHolyGrounds = context.player.cardsInPlay.reduce((total, card) =>
                    card.hasKeyword('holy ground') ? total + 1 : total, 0);
                resolvedAbility.selectAnotherTarget(context.player, context, {
                    activePromptTitle: `Choose up to ${controlledHolyGrounds} spirits`,
                    cardCondition: {
                        location: 'play area',
                        controller: 'current',
                        keyword: 'spirit'
                    },
                    cardType: ['spell'],
                    gameAction: 'unboot',
                    multiSelect: true,
                    numCards: controlledHolyGrounds,
                    onSelect: (player, spirits) => {
                        if(!Array.isArray(spirits)) {
                            throw new TypeError('This selection requires a card collection');
                        }
                        const selectedSpirits = spirits.map(requireCard);

                        const action = GameActions.simultaneously(
                            selectedSpirits.map(spirit => GameActions.unbootCard({ card: spirit }))
                        );
                        this.game.resolveGameAction(action, context).thenExecute(() => {
                            selectedSpirits.forEach(spirit => spirit.resetAbilities());
                            this.game.addMessage('{0} uses {1} to unboot {2} and their abilities can be used again this turn',
                                player, this, selectedSpirits);
                        });
                        return true;
                    },
                    source: this,
                    context
                });
            }
        });
    }
}

export = GatewayToBeyond;
