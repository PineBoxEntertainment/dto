import { requireCard, requireDude, requireAbility } from '../../types/cardScripts.js';
import DrawCard = require('../../drawcard.js');
import { isDudeCard } from '../../types/physicalCards.js';
import type DudeCard = require('../../dudecard.js');
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import GoodsCard = require('../../goodscard.js');
class Scattergun extends GoodsCard {
    static code = '21045';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Shootout: Discard Sidekick or Token',
            playType: ['shootout'],
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Choose Sidekick or Token',
                cardCondition: {
                    location: 'play area',
                    controller: 'any',
                    participating: true,
                    condition: card => card instanceof DrawCard && (card.isToken() || card.hasKeyword('sidekick')) &&
                        Number(card.cost) <= Number(requireDude(this.parent).bullets)
                },
                gameAction: 'discard'
            },
            ifCondition: () => this.parent && Number(requireDude(this.parent).bullets) >= 1,
            ifFailMessage: context => this.game.addMessage('{0} uses {1} to discard {2}, but it fails because {3} does not have enough bullets', context.player, this, context.target, this.parent),
            message: context => {
                const chosenTarget = requireCard(context.target);
                return this.game.addMessage('{0} uses {1} to discard {2}', context.player, this, chosenTarget);
            },
            handler: context => {
                const chosenTarget = requireCard(context.target);
                this.game.resolveGameAction(GameActions.discardCard({ card: chosenTarget }), context);
            }
        });
        this.action({
            title: 'Shootout: Prevent dude from contributing',
            playType: ['shootout'],
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Choose a dude',
                cardCondition: {
                    location: 'play area',
                    controller: 'opponent',
                    participating: true,
                    condition: card => isDudeCard(card) && (card.influence === 0)
                },
                cardType: ['dude']
            },
            message: context => {
                const chosenTarget = requireDude(context.target);
                return this.game.addMessage('{0} uses {1} to prevent {2} from contributing to draw hand bonuses unless they are a shooter', context.player, this, chosenTarget);
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    condition: () => !this.isDudeAShooter(chosenTarget),
                    match: card => card.equals?.(chosenTarget),
                    effect: ability.effects.doesNotProvideBulletRatings()
                }));
            }
        });
    }
    isDudeAShooter(dude: DudeCard) {
        if (!this.game.shootout) {
            return false;
        }
        return this.game.shootout.isShooter(dude);
    }
}
export = Scattergun;
