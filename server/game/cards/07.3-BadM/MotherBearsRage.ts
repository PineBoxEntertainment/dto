import NatureSpirit = require('../05-IOUF/NatureSpirit.js');
import { isDudeCard } from '../../types/physicalCards.js';
import { requireDude } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import SpellCard = require('../../spellcard.js');
class MotherBearsRage extends SpellCard {
    static code = '13017';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.spellAction({
            title: 'Noon: Call Out a Dude',
            playType: 'noon',
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Select a dude to call out',
                waitingPromptTitle: 'Waiting for opponent to select a dude',
                cardCondition: { controller: 'opponent', condition: card => isDudeCard(card) && ((card.gamelocation === this.gamelocation ||
                        card.isAdjacent(this.gamelocation) && card.locationCard.getType() === 'deed')) },
                cardType: ['dude'],
                gameAction: 'callout'
            },
            difficulty: 5,
            onSuccess: (context) => {
                const chosenTarget = requireDude(context.target);
                let naturespirit = context.player.placeToken('09042', chosenTarget.gamelocation);
                if (chosenTarget.canBeCalledOut()) {
                    this.game.resolveGameAction(GameActions.callOut({
                        caller: naturespirit,
                        callee: chosenTarget,
                        isCardEffect: true,
                        canReject: true
                    }), context);
                    this.game.addMessage('{0} uses {1} to summon a Nature Spirit to call out {2}.', context.player, this, chosenTarget);
                }
                else {
                    if (!(naturespirit instanceof NatureSpirit)) {
                        throw new TypeError('Expected a Nature Spirit token');
                    }
                    naturespirit.removeFromGame();
                    this.game.addMessage('{0} Uses {1} to summon a Nature Spirit to call out {2}, but they cannot be called out', context.player, this, chosenTarget);
                }
            },
        });
    }
}
export = MotherBearsRage;
