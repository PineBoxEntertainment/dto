import { requireDude, requireCard, requireAbility } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import NullEvent = require('../../NullEvent.js');
import OutfitCard = require('../../outfitcard.js');
class HouseOfManyFaiths extends OutfitCard {
    static code = '21001';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'House of Many Faiths',
            playType: ['noon'],
            cost: ability.costs.bootSelf(),
            targets: {
                blessedDude: {
                    activePromptTitle: 'Choose a dude',
                    cardCondition: {
                        location: 'play area',
                        controller: 'current',
                        condition: card => isDudeCard(card) && (card.hasAttachmentWithKeywords('miracle'))
                    },
                    cardType: ['dude']
                },
                handCard: {
                    activePromptTitle: 'Choose a card from hand',
                    cardCondition: { location: 'hand', controller: 'current' },
                    cardType: ['dude', 'deed', 'action', 'spell', 'goods', 'joker']
                },
                discardCard: {
                    activePromptTitle: 'Choose a card from discard',
                    cardCondition: { location: 'discard pile', controller: 'current' },
                    cardType: ['dude', 'deed', 'action', 'spell', 'goods', 'joker']
                }
            },
            handler: context => {
                const resolvedAbility = requireAbility(context);
                let msgText = '{0} uses {1}';
                let shuffleText = '';
                if (context.player.hand.length > 0) {
                    context.player.shuffleCardIntoDeck(requireCard(context.targets.getTarget('handCard')));
                    shuffleText += ', shuffles card from hand';
                }
                if (context.player.discardPile.length > 0) {
                    context.player.shuffleCardIntoDeck(requireCard(context.targets.getTarget('discardCard')));
                    if (shuffleText !== '') {
                        shuffleText += ', ';
                    }
                    else {
                        shuffleText += ', shuffles ';
                    }
                    shuffleText += 'card from discard';
                }
                if (shuffleText !== '') {
                    msgText += shuffleText + ' into their deck';
                }
                let otherText = '';
                if (this.gamelocation !== this.game.townsquare.uuid) {
                    const event = this.game.resolveGameAction(GameActions.moveDude({
                        card: requireDude(context.targets.getTarget('blessedDude')),
                        targetUuid: this.game.townsquare.uuid
                    }), context);
                    if (!(event instanceof NullEvent)) {
                        otherText += 'moves to Town Square ';
                    }
                }
                if (this.booted) {
                    const event = this.game.resolveGameAction(GameActions.unbootCard({ card: requireDude(context.targets.getTarget('blessedDude')) }), context);
                    if (!(event instanceof NullEvent)) {
                        if (otherText !== '') {
                            otherText += 'and ';
                        }
                        otherText += 'unboots ';
                    }
                }
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: requireDude(context.targets.getTarget('blessedDude')),
                    effect: ability.effects.modifyInfluence(1)
                }));
                msgText += ' and chooses {2} who ';
                if (otherText !== '') {
                    msgText += otherText + 'and ';
                }
                msgText += 'gets +1 influence';
                this.game.addMessage(msgText, context.player, this, requireDude(context.targets.getTarget('blessedDude')));
            }
        });
    }
}
export = HouseOfManyFaiths;
