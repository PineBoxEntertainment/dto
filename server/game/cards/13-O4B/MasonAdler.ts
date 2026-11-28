import { requireShootout, requireContext, requireCard, requireDude, requireAbility } from '../../types/cardScripts.js';
import DrawCard = require('../../drawcard.js');
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
class MasonAdler extends DudeCard {
    static code = '21022';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            match: this,
            effect: ability.effects.cannotAttachCards(this, attachment => attachment instanceof DrawCard && attachment.hasKeyword('weapon') && !attachment.hasKeyword('melee'))
        });
        this.job({
            title: 'Job: Ace Mark',
            playType: 'noon',
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Mark an opposing dude',
                cardCondition: {
                    location: 'play area',
                    controller: 'opponent',
                    condition: (card, context) => isDudeCard(card) && Number(card.getGrit(context)) >= 11
                },
                cardType: ['dude']
            },
            message: context => {
                const chosenTarget = requireDude(context.target);
                return this.game.addMessage('{0} plays {1} on {2}', context.player, this, chosenTarget);
            },
            handler: context => {
                const resolvedAbility = requireAbility(context);
                this.lastingEffect(resolvedAbility, ability => ({
                    until: {
                        onShootoutPossesGathered: () => true,
                        onShootoutPhaseFinished: () => true
                    },
                    match: this.controller,
                    effect: ability.effects.otherDudesCannotJoin()
                }));
                this.lastingEffect(resolvedAbility, ability => ({
                    until: {
                        onShootoutPhaseFinished: () => true
                    },
                    match: requireShootout(this.game),
                    effect: ability.effects.cannotBringDudesIntoPosse('any', effectContext => 'card' in effectContext && isDudeCard(effectContext.card) && !effectContext.card.equals(this) && context.player.equals(effectContext.card.controller))
                }));
            },
            onSuccess: (job, context) => {
                if (job.mark.location === 'play area') {
                    this.game.resolveGameAction(GameActions.aceCard({ card: requireCard(job.mark) }), context).thenExecute(() => {
                        this.game.addMessage('{0} uses {1} to ace {2}', requireContext(context).player, this, job.mark);
                    });
                }
            }
        });
        this.action({
            title: 'Shootout: Become Abomination',
            playType: ['shootout'],
            repeatable: true,
            limit: 1,
            ifCondition: context => {
                const oppCards = this.controller.getOpponent().cardsInPlay;
                let highestGrit = 0;
                const highestGritDudes = oppCards.reduce<DudeCard[]>((result, card) => {
                    if (isDudeCard(card)) {
                        const dudeGrit = Number(card.getGrit(context));
                        if (dudeGrit > highestGrit) {
                            highestGrit = dudeGrit;
                            result = [card];
                        }
                        else if (dudeGrit === highestGrit) {
                            result.push(card);
                        }
                    }
                    return result;
                }, []);
                return highestGritDudes.some(dude => dude.isParticipating());
            },
            ifFailMessage: context => this.game.addMessage('{0} uses {1} but opposing dude with the highest grit is not in the opposing posse', context.player, this),
            message: context => this.game.addMessage('{0} uses {1} to gain Abomination keyword and become a stud', context.player, this),
            handler: context => {
                const resolvedAbility = requireAbility(context);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: this,
                    effect: [
                        ability.effects.setAsStud(),
                        ability.effects.addKeyword('abomination')
                    ]
                }));
            }
        });
    }
}
export = MasonAdler;
