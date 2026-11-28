import { requireContext, requireAbility, findOpponent, requireCard, requireShootout } from '../../types/cardScripts.js';
import type Player = require('../../player.js');
import type DrawCard = require('../../drawcard.js');
import type { ScriptContext } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
class Skinwalker extends DudeCard {
    static code = '20015';
    private abilityContext?: ScriptContext;
    private bootableAttachments: DrawCard[] = [];
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Skinwalker',
            playType: ['shootout'],
            cost: ability.costs.boot(card => card.location === 'play area' &&
                isDudeCard(card) &&
                card.hasKeyword('abomination') &&
                card.isParticipating()),
            handler: context => {
                this.abilityContext = context;
                this.bootableAttachments = requireShootout(this.game).getPosseByPlayer(findOpponent(this.controller))?.getAttachments(card => !card.booted) ?? [];
                if (this.bootableAttachments.length) {
                    this.game.promptWithMenu(context.player, this, {
                        activePrompt: {
                            menuTitle: 'Choose one',
                            buttons: [
                                { text: 'Boot attachment', method: 'bootAttachment' },
                                { text: 'Give +2 bullets', method: 'giveBullets' }
                            ]
                        },
                        source: this
                    });
                }
                else {
                    this.giveBullets(context.player);
                }
            }
        });
    }
    bootAttachment(player: Player) {
        requireAbility(requireContext(this.abilityContext)).selectAnotherTarget(player, requireContext(this.abilityContext), {
            activePromptTitle: 'Select an attachment to boot',
            cardCondition: card => this.bootableAttachments.some(attachment => attachment === card),
            gameAction: 'boot',
            onSelect: (player, attachment) => {
                const selectedAttachment = requireCard(attachment);
                this.game.resolveGameAction(GameActions.bootCard({ card: selectedAttachment }), requireContext(this.abilityContext));
                this.game.addMessage('{0} uses {1} and boots {2} to boot {3}', player, this, requireContext(this.abilityContext).costs.boot, selectedAttachment);
                return true;
            },
            source: this
        });
        return true;
    }
    giveBullets(player: Player) {
        this.applyAbilityEffect(requireAbility(requireContext(this.abilityContext)), ability => ({
            match: this,
            effect: ability.effects.modifyBullets(2)
        }));
        this.game.addMessage('{0} uses {1} and boots {2} to give {3} +2 bullets', player, this, requireContext(this.abilityContext).costs.boot, this);
        return true;
    }
}
export = Skinwalker;
