import DrawCard = require('../../drawcard.js');
import { requireAbility, requireCard } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');

class BlindMary extends DudeCard {
    static code = '26026';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            condition: () => this.hasAttachmentWithKeywords(['gadget', 'sidekick']),
            match: this,
            effect: ability.effects.setAsStud()
        });
        this.action({
            title: 'Blind Mary',
            playType: 'shootout',
            target: {
                activePromptTitle: 'Select a gadget to boot.',
                cardCondition: {
                    location: 'play area',
                    controller: 'current',
                    condition: card => card instanceof DrawCard && card.parent === this && card.hasKeyword('gadget')
                },
                cardType: 'goods'
            },
            message: context =>
                this.game.addMessage('{0} uses {1}, booting {2} to gain +1 bullet.', context.player, this, context.target),
            handler: context => {
                this.game.resolveGameAction(GameActions.bootCard({ card: requireCard(context.target) }), context).thenExecute(() => {
                    this.applyAbilityEffect(requireAbility(context), ability => ({
                        match: this,
                        effect: ability.effects.modifyBullets(1)
                    }));
                });
            }
        });
    }
}

export = BlindMary;
