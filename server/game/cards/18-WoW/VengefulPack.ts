import { requireAbility, requireContext, requireDude, requireShootout } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import SpellCard = require('../../spellcard.js');
import GameActions = require('../../GameActions/index.js');

class VengefulPack extends SpellCard {
    static code = '26049';
    resolutionUsedThisRound = false;

    setupCardAbilities(ability: typeof AbilityDsl) {
        this.traitReaction({
            title: 'Vengeful Pack Resolution Discard',
            triggerBefore: true,
            when: {
                onCardDiscarded: event => event.card === this && event.isCasualty && this.resolutionUsedThisRound
            },
            handler: context => {
                const token = context.player.placeToken('Gunslinger', requireContext(requireShootout(this.game).shootoutLocation.uuid));
                this.game.resolveGameAction(GameActions.joinPosse({ card: requireDude(token), options: { moveToPosse: false } }), context);
                this.game.addMessage('{0} uses {1} to call a {2} into the shootout', context.player, this, token);
            }
        });

        this.spellAction({
            title: 'Vengeful Pack',
            playType: 'resolution',
            cost: ability.costs.bootSelf(),
            difficulty: 5,
            onSuccess: context => {
                this.lastingEffect(requireAbility(context), _ability => ({
                    until: {
                        onShootoutRoundFinished: () => true
                    },
                    match: this,
                    effect: this.vengefulPackEffect()
                }));
            }
        });
    }

    vengefulPackEffect() {
        return {
            title: 'Vengeful Pack Effect',
            apply: () => {
                this.resolutionUsedThisRound = true;
            },
            unapply: () => {
                this.resolutionUsedThisRound = false;
            }
        };
    }
}

export = VengefulPack;
