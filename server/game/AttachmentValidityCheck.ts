import type Game = require('./game.js');
import type Player = require('./player.js');
import type DrawCard = require('./drawcard.js');
import DudeCard = require('./dudecard.js');
import type TownsquareCard = require('./townsquarecard.js');
interface AttachmentLimit {limit: number; cards: DrawCard[]}
class AttachmentValidityCheck {
    game: Game;
    beingDiscarded: DrawCard[];
    constructor(game: Game) {
        this.game = game;
        this.beingDiscarded = [];
    }

    enforceValidity() {
        const invalidAttachments = this.filterInvalidAttachments();
        const needsDiscard = invalidAttachments.filter(attachment => !this.beingDiscarded.includes(attachment));

        if(needsDiscard.length > 0) {
            this.beingDiscarded = this.beingDiscarded.concat(needsDiscard);

            this.game.queueSimpleStep(() => {
                for(const [owner, cards] of this.groupAttachmentsByOwner(needsDiscard)) {
                    owner.discardCards(cards, (discarded: DrawCard | DrawCard[]) => {
                        this.game.addMessage('{0} is forced to discard {1} due to being invalidly attached', owner, discarded);
                    });
                }
            });
            this.game.queueSimpleStep(() => {
                this.beingDiscarded = this.beingDiscarded.filter(attachment => !needsDiscard.includes(attachment));
            });
        }

        this.game.queueSimpleStep(() => {
            const allParents: DrawCard[] = this.game.filterCardsInPlay((card: DrawCard) => card instanceof DudeCard && card.hasAttachment() && !card.facedown);
            for(const parent of allParents) {
                if(!(parent instanceof DudeCard)) {
                    continue;
                }
                const weaponLimit = parent.checkWeaponLimit();
                if(weaponLimit) {
                    this.discardByType(parent.controller, 'weapon', weaponLimit);
                }
                const horseLimit = parent.checkHorseLimit();
                if(horseLimit) {
                    this.discardByType(parent.controller, 'horse', horseLimit);
                }
                const attireLimit = parent.checkAttireLimit();
                if(attireLimit) {
                    this.discardByType(parent.controller, 'attire', attireLimit);
                }
                for(const attLimit of parent.attachmentLimits) {
                    const limitedAttachments = parent.getAttachmentsByKeywords([attLimit.keyword]);
                    if(limitedAttachments.length > attLimit.limit) {
                        this.discardByType(parent.controller, attLimit.keyword, { limit: attLimit.limit, cards: limitedAttachments });
                    }
                }
            }
        });
    }

    discardByType(player: Player, attType: string, limitObject: AttachmentLimit) {
        this.game.promptForSelect(player, {
            activePromptTitle: `Select ${attType}(s) to discard down to limit ${limitObject.limit}`,
            waitingPromptTitle: `Waiting for opponent to discard ${attType}(s) over limit`,
            cardCondition: (card: DrawCard | TownsquareCard) => limitObject.cards.some(attachment => attachment === card),
            multiSelect: true,
            numCards: limitObject.cards.length - limitObject.limit,
            onSelect: (player: Player, cards: DrawCard | TownsquareCard | (DrawCard | TownsquareCard)[] | undefined) => {
                if(!Array.isArray(cards) || !cards.every((card): card is DrawCard => limitObject.cards.some(attachment => attachment === card))) {
                    throw new TypeError('Discarding over-limit attachments requires physical attachments');
                }
                player.discardCards(cards, () =>
                    this.game.addMessage('{0} discards over the limit {1}(s): {2}', player, attType, cards)
                );
                return true;
            },
            onCancel: (player: Player) => this.game.addAlert('danger', '{0} does not discard attachments with keyword {1} over the limit {2}',
                player, attType, limitObject.limit)
        });
    }

    filterInvalidAttachments(): DrawCard[] {
        const allAttachments: DrawCard[] = this.game.filterCardsInPlay((card: DrawCard) =>
            card.parent && ['goods', 'spell', 'action'].some(type => type === card.getType()) && !card.isBeingRemoved && !card.facedown);
        if(!allAttachments || allAttachments.length === 0) {
            return [];
        }
        return allAttachments.filter(card => !!card.parent && !card.controller.canAttach(card, card.parent, 'validityCheck'));
    }

    groupAttachmentsByOwner(cards: DrawCard[]) {
        return cards.reduce((map, card) => {
            const cardsForOwner = map.get(card.owner) || [];
            map.set(card.owner, cardsForOwner.concat([card]));
            return map;
        }, new Map<Player, DrawCard[]>());
    }
}

export = AttachmentValidityCheck;
