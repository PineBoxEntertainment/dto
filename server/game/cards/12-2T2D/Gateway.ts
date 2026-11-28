import { requireBoardCard, requireDude } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import SpellCard = require('../../spellcard.js');
class Gateway extends SpellCard {
    static code = '20046';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.spellAction({
            title: 'Noon: Move Abomination',
            playType: ['noon'],
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Choose your dude to move',
                cardCondition: {
                    location: 'play area',
                    controller: 'current',
                    keyword: 'abomination',
                    condition: card => isDudeCard(card) && (card.gamelocation === this.gamelocation)
                },
                cardType: ['dude'],
                gameAction: 'moveDude'
            },
            difficulty: 6,
            onSuccess: (context) => {
                const chosenTarget = requireDude(context.target);
                this.game.promptForLocation(context.player, {
                    activePromptTitle: 'Select where to move ' + chosenTarget.title,
                    onSelect: (player, location) => {
                        const selectedLocation = requireBoardCard(location);
                        this.game.resolveGameAction(GameActions.moveDude({
                            card: chosenTarget,
                            targetUuid: selectedLocation.uuid
                        }), context);
                        this.game.addMessage('{0} uses {1} to move {2} to {3}', player, this, chosenTarget, selectedLocation);
                        return true;
                    },
                    source: this
                });
            },
        });
        this.spellAction({
            title: 'Shootout: Join Abomination',
            playType: ['shootout:join'],
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Choose your dude to join',
                cardCondition: {
                    location: 'play area',
                    controller: 'current',
                    keyword: 'abomination',
                    participating: false
                },
                cardType: ['dude'],
                gameAction: 'joinPosse'
            },
            difficulty: 6,
            onSuccess: (context) => {
                const chosenTarget = requireDude(context.target);
                this.game.resolveGameAction(GameActions.joinPosse({ card: chosenTarget }), context).thenExecute(() => {
                    this.game.addMessage('{0} uses {1} to join {2} to posse', context.player, this, chosenTarget);
                });
            },
        });
    }
}
export = Gateway;
