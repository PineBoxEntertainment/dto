import { requireDude, requireContext, requireBoardCard, requireAbility } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import SpellCard = require('../../spellcard.js');
class GhostlyCommunion2 extends SpellCard {
    static code = '24209';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.spellAction({
            title: 'Noon: Move Dude',
            playType: 'noon',
            cost: ability.costs.bootSelf(),
            difficulty: 5,
            target: {
                activePromptTitle: 'Choose a location to move your dude to',
                waitingPromptTitle: 'Waiting for opponent to choose a location',
                cardCondition: {
                    location: 'play area',
                    condition: card => card.hasKeyword('holy ground') ||
                        card.adjacentLocations().some(location => typeof location === 'object' && location !== null && 'locationCard' in location && requireBoardCard(location.locationCard).hasKeyword('holy ground')) ||
                        card.isNearby(this.controller.requireOutfit().uuid)
                },
                cardType: 'location'
            },
            actionContext: { card: this.parent, gameAction: 'moveDude' },
            onSuccess: (context) => {
                const chosenTarget = requireBoardCard(context.target);
                this.game.resolveGameAction(GameActions.moveDude({
                    card: requireDude(this.parent),
                    targetUuid: chosenTarget.gamelocation
                }));
            },
        });
        this.spellAction({
            title: 'Shootout: Join Posse',
            playType: 'shootout:join',
            cost: ability.costs.bootSelf(),
            difficulty: 7,
            actionContext: { card: this.parent, gameAction: 'joinPosse' },
            condition: () => this.game.shootout &&
                (this.game.getShootoutLocationCard().hasKeyword('holy ground') ||
                    this.game.getShootoutLocationCard().adjacentLocations().some(location => typeof location === 'object' && location !== null && 'locationCard' in location && requireBoardCard(location.locationCard).hasKeyword('holy ground')) ||
                    this.game.getShootoutLocationCard().isNearby(this.controller.requireOutfit().uuid)),
            onSuccess: (context) => {
                const resolvedAbility = requireAbility(context);
                this.game.resolveGameAction(GameActions.joinPosse({ card: requireDude(this.parent) }), context);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: requireDude(this.parent),
                    effect: [
                        ability.effects.setAsStud()
                    ]
                }));
                this.game.addMessage('{0} uses {1} to move {2} and have them join the posse and make them a stud', context.player, this, this.parent);
            },
        });
    }
}
export = GhostlyCommunion2;
