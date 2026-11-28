import DrawCard = require('../../drawcard.js');
import type { GhostRockSpend } from '../../types/ghostRock.js';
import { requireCard } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DeedCard = require('../../deedcard.js');
class OldMargesManor extends DeedCard {
    static code = '12012';
    entersPlay() {
        super.entersPlay();
        this.game.addAlert('warning', '{0}\'s React ability has to be used as a regular Noon ability ' +
            'that is triggered from the menu', this);
    }
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            match: this,
            effect: ability.effects.canSpendGhostRock(spendParams => !!this.game.shootout && spendParams.activePlayer === this.controller && this.isValidSpendingSource(spendParams))
        });
        this.action({
            title: 'React: Move GR to Old Marge\'s Manor',
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Choose a card to transfer GR from',
                cardCondition: {
                    location: 'play area',
                    controller: 'current',
                    condition: card => card instanceof DrawCard && !!card.ghostrock && card !== this
                },
                cardType: ['dude', 'deed', 'goods', 'spell', 'action']
            },
            message: context => {
                const chosenTarget = requireCard(context.target);
                return this.game.addMessage('{0} uses {1} to transfer all GR from {2} before making a play', context.player, this, chosenTarget);
            },
            handler: context => {
                const chosenTarget = requireCard(context.target);
                this.game.transferGhostRock({ from: chosenTarget, to: this, amount: chosenTarget.ghostrock });
                this.game.makePlayOutOfOrder(context.player, this);
            }
        });
        this.action({
            title: 'Noon: Place 1 GR on Old Marge\'s Manor',
            playType: ['noon'],
            cost: ability.costs.bootSelf(),
            message: context => this.game.addMessage('{0} uses {1} to place 1 GR on it', context.player, this),
            handler: () => {
                this.modifyGhostRock(1);
            }
        });
    }
    private isValidSpendingSource(spendParams: Partial<GhostRockSpend>): boolean {
        const context = spendParams.context;
        if (!context || typeof context !== 'object') {
            return false;
        }
        const source = Reflect.get(context, 'source');
        return source instanceof DrawCard && (source.getType() === 'action' || source.hasKeyword('gadget') && this.isCardAbility(spendParams));
    }
    isCardAbility(spendParams: Partial<GhostRockSpend>): boolean {
        const context = spendParams.context;
        if (!context || typeof context !== 'object') {
            return false;
        }
        const ability = Reflect.get(context, 'ability');
        if (!ability || typeof ability !== 'object') {
            return false;
        }
        const isCardAbility = Reflect.get(ability, 'isCardAbility');
        return typeof isCardAbility === 'function' && !!Reflect.apply(isCardAbility, ability, []);
    }
}
export = OldMargesManor;
