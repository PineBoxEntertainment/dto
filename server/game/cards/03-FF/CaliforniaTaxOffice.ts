import { requireDude, requireAbility } from '../../types/cardScripts.js';
import type Player = require('../../player.js');
import type { EngineCardData } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import PhaseNames = require('../../Constants/PhaseNames.js');
import DeedCard = require('../../deedcard.js');
import GameActions = require('../../GameActions/index.js');
class CaliforniaTaxOffice extends DeedCard {
    static code = '05021';
    constructor(owner: Player, cardData: EngineCardData) {
        super(owner, cardData);
        this.entersPlayBooted = true;
    }
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'California Tax Office',
            playType: ['noon'],
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Choose a dude',
                cardCondition: { location: 'play area', controller: 'opponent' },
                cardType: ['dude']
            },
            message: context => this.game.addMessage('{0} uses {1} to demand upkeep for {2}', context.player, this, context.target),
            handler: context => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                const taxPayer = chosenTarget.controller;
                if (taxPayer.getSpendableGhostRock() >= Number(chosenTarget.upkeep)) {
                    this.game.promptForYesNo(taxPayer, {
                        title: `Do you want to pay ${Number(chosenTarget.upkeep)} GR upkeep for ${chosenTarget.title} ?`,
                        onYes: player => {
                            player.spendGhostRock(Number(chosenTarget.upkeep));
                            this.untilEndOfPhase(resolvedAbility, ability => ({
                                condition: () => true,
                                match: chosenTarget,
                                effect: ability.effects.modifyUpkeep(-1 * Number(chosenTarget.upkeep))
                            }), PhaseNames.Upkeep);
                            this.game.addMessage('{0} decided to pay upkeep for {1} to {2}', player, chosenTarget, this);
                        },
                        onNo: player => {
                            this.game.resolveGameAction(GameActions.discardCard({ card: chosenTarget }), context);
                            this.game.addMessage('{0} decided not to pay upkeep for {1} to {2} and discard them', player, chosenTarget, this);
                        }
                    });
                }
                else {
                    this.game.resolveGameAction(GameActions.discardCard({ card: chosenTarget }), context);
                    this.game.addMessage('{0} has to discard {1} because they do not have enough GR to pay upkeep to {2}', taxPayer, chosenTarget, this);
                }
            }
        });
    }
}
export = CaliforniaTaxOffice;
