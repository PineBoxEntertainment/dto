import DrawCard = require('../../drawcard.js');
import { requireDude, requireCard, requireAbility } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import Factions = require('../../Constants/Factions.js');
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
class JonahEssexExp1 extends DudeCard {
    static code = '22027';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            location: 'any',
            targetController: 'current',
            condition: () => this.controller.getFaction() === Factions.Outlaws,
            effect: ability.effects.reduceSelfCost('any', () => this.getNumOfHexes())
        });
        this.persistentEffect({
            condition: () => this.isParticipating(),
            match: card => !card.equals(this) &&
                card.controller.equals(this.controller) &&
                isDudeCard(card) &&
                card.isParticipating() &&
                card.isWanted(),
            effect: ability.effects.modifyBullets(1)
        });
        this.action({
            title: 'Noon/Shootout: Jonah Essex (Exp.1)',
            playType: ['noon', 'shootout'],
            target: {
                activePromptTitle: 'Choose an attached card',
                cardCondition: {
                    location: 'play area',
                    controller: 'any',
                    condition: card => card instanceof DrawCard && card.parent &&
                        !card.owner.equals(this.controller) &&
                        card.gamelocation === this.gamelocation &&
                        Number(card.cost) <= this.bounty
                },
                gameAction: 'discard'
            },
            message: context => {
                const chosenTarget = requireCard(context.target);
                return this.game.addMessage('{0} uses {1} to discard {2}', context.player, this, chosenTarget);
            },
            handler: context => {
                const chosenTarget = requireCard(context.target);
                const resolvedAbility = requireAbility(context);
                this.game.resolveGameAction(GameActions.discardCard({ card: chosenTarget }), context);
                resolvedAbility.selectAnotherTarget(context.player, context, {
                    activePromptTitle: 'Select dude to raise bounty',
                    waitingPromptTitle: 'Waiting for opponent to select dude',
                    cardCondition: card => isDudeCard(card) && (card.gamelocation === this.gamelocation),
                    cardType: 'dude',
                    onSelect: (player, card) => {
                        const selectedCard = requireDude(card);
                        this.game.resolveGameAction(GameActions.addBounty({ card: selectedCard }), context).thenExecute(() => {
                            this.game.addMessage('{0} uses {1} to raise bounty on {2} by 1', player, this, selectedCard);
                        });
                        return true;
                    },
                    source: this
                });
            }
        });
    }
    getNumOfHexes() {
        const arrayDiffHexes: DrawCard[] = [];
        this.controller.cardsInPlay.forEach(card => {
            if (card.hasKeyword('hex') && !arrayDiffHexes.some(hex => hex.code === card.code)) {
                arrayDiffHexes.push(card);
            }
        });
        return arrayDiffHexes.length;
    }
}
export = JonahEssexExp1;
