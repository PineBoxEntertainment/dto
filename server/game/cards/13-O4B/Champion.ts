import { requireCard, requireDude, requireAbility } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import SpellCard = require('../../spellcard.js');
class Champion extends SpellCard {
    static code = '21049';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.spellAction({
            title: 'Cheatin\' Resolution: Gain 1 GR',
            playType: ['cheatin resolution'],
            cost: ability.costs.bootSelf(),
            difficulty: 6,
            onSuccess: (context) => {
                this.game.addMessage('{0} uses {1} to gain 1 GR', context.player, this);
                context.player.modifyGhostRock(1);
            },
        });
        this.spellAction({
            title: 'Shootout: Boot to make stud',
            playType: ['shootout'],
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Choose a card to boot',
                cardCondition: {
                    location: 'play area',
                    controller: 'current',
                    participating: true,
                    booted: false
                },
                cardType: ['dude'],
                gameAction: 'boot'
            },
            difficulty: 8,
            onSuccess: (context) => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                this.game.resolveGameAction(GameActions.bootCard({ card: chosenTarget }), context).thenExecute(() => {
                    this.applyAbilityEffect(resolvedAbility, ability => ({
                        match: chosenTarget,
                        effect: ability.effects.setAsStud()
                    }));
                    this.game.addMessage('{0} uses {1} and boots {2} to make them a stud', context.player, this, chosenTarget);
                });
                const eventHandler = () => {
                    context.player.modifyGhostRock(1);
                    this.game.addMessage('{0} gains 1 GR thanks to {1}', context.player, this);
                };
                this.game.onceConditional('onCardAced', {
                    until: 'onShootoutPhaseFinished',
                    condition: event => event.card.equals(requireCard(context.costs.boot))
                }, eventHandler);
                this.game.onceConditional('onCardDiscarded', {
                    until: 'onShootoutPhaseFinished',
                    condition: event => event.card.equals(requireCard(context.costs.boot))
                }, eventHandler);
            },
        });
    }
}
export = Champion;
