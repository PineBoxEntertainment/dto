import type Game = require('../../game.js');
import type Player = require('../../player.js');
import type DrawCard = require('../../drawcard.js');
import type TownsquareCard = require('../../townsquarecard.js');
type Target = DrawCard | TownsquareCard;
type TradingDude = DrawCard & {canTradeGoods(card: DrawCard): boolean; hasAttachmentForTrading(): boolean};
function isPhysical(card: Target): card is DrawCard {
    return 'attachments' in card;
}
function isTradingDude(card: Target | null | undefined): card is TradingDude {
    return !!card && isPhysical(card) && card.getType() === 'dude' && typeof Reflect.get(card, 'canTradeGoods') === 'function' && typeof Reflect.get(card, 'hasAttachmentForTrading') === 'function';
}
function requireTradingDude(card: Target | Target[] | null | undefined) {
    if(Array.isArray(card) || !isTradingDude(card)) {
        throw new TypeError('Trading requires a dude capable of trading goods');
    }
    return card;
}
function requireAttachments(cards: Target | Target[] | undefined) {
    if(!Array.isArray(cards) || !cards.every(isPhysical)) {
        throw new TypeError('Trading requires a physical attachment collection');
    }
    return cards;
}
import PlayingTypes = require('../../Constants/PlayingTypes.js');
import UiPrompt = require('../uiprompt.js');

class TradingPrompt extends UiPrompt<DrawCard, Player, Game> {
    player: Player;
    attachments: DrawCard[];
    fromDudeCard: TradingDude;
    tradingLocationUuid: string;
    tradingDone: boolean;
    isFirstTrading: boolean;

    constructor(game: Game, player: Player, attachments: DrawCard | DrawCard[]) {
        super(game);
        this.player = player;
        if(Array.isArray(attachments)) {
            this.attachments = attachments;
        } else {
            this.attachments = [attachments];
        }
        this.fromDudeCard = requireTradingDude(this.attachments[0]?.parent);
        this.tradingLocationUuid = this.fromDudeCard.gamelocation;
        this.tradingDone = false;
        this.isFirstTrading = true;
    }

    activeCondition() {
        return !this.tradingDone;
    }

    isComplete() {
        return this.tradingDone;
    }

    continue() {
        if(!this.tradingDone) {
            if(this.isFirstTrading) {
                this.performTrading();
                this.isFirstTrading = false;
            } else {
                this.selectFromDude();
            }
        }
        return super.continue();
    }

    performTrading() {
        this.game.promptForSelect(this.player, {
            promptTitle: 'Tradin\' action',
            activePromptTitle: 'Select dude to receive goods',
            cardCondition: (card: Target) => isTradingDude(card) && card.controller.equals(this.player) &&
                card.getType() === 'dude' &&
                !card.booted &&
                card.gamelocation === this.fromDudeCard.gamelocation &&
                card !== this.fromDudeCard,
            onSelect: (_player: Player, selected: Target | Target[] | undefined) => {
                const toDudeCard = requireTradingDude(selected);
                const targetPlayer = toDudeCard.controller;
                if(toDudeCard.hasAttachmentForTrading()) {
                    this.game.promptForSelect(targetPlayer, {
                        promptTitle: 'Tradin\' action',
                        activePromptTitle: 'Select attachment(s) for swapping',
                        multiSelect: true,
                        numCards: 0,
                        cardCondition: (swapCard: Target) => isPhysical(swapCard) && swapCard.getType() === 'goods' &&
                            swapCard.parent === toDudeCard &&
                            !swapCard.wasTraded?.() &&
                            !swapCard.cannotBeTraded(),
                        onSelect: (_tradingPlayer: Player, selected: Target | Target[] | undefined) => {
                            const swapCards = requireAttachments(selected);
                            swapCards.forEach(swapCard => toDudeCard.removeAttachment(swapCard));
                            this.attachAttachments(this.attachments, this.fromDudeCard, toDudeCard, 'traded');
                            this.attachAttachments(swapCards, toDudeCard, this.fromDudeCard, 'swapped back');
                            return true;
                        },
                        onCancel: () => {
                            this.attachAttachments(this.attachments, this.fromDudeCard, toDudeCard, 'traded');
                        }
                    });
                } else {
                    this.attachAttachments(this.attachments, this.fromDudeCard, toDudeCard, 'traded');
                }
                return true;
            }
        });
    }

    selectFromDude() {
        this.game.promptForSelect(this.player, {
            promptTitle: 'Tradin\' action',
            activePromptTitle: 'Select another dude to trade goods from',
            waitingPromptTitle: 'Waiting for opponent to select dude',
            cardCondition: (card: Target) => isTradingDude(card) && card.location === 'play area' &&
                card.hasAttachmentForTrading() &&
                this.tradingLocationUuid === card.gamelocation,
            cardType: 'dude',
            onSelect: (player: Player, selected: Target | Target[] | undefined) => {
                const dude = requireTradingDude(selected);
                this.fromDudeCard = dude;
                this.game.promptForSelect(player, {
                    activePromptTitle: 'Select attachment(s) to trade',
                    multiSelect: true,
                    numCards: 0,
                    cardCondition: (card: Target) => isPhysical(card) && card.controller.equals(player) && dude.canTradeGoods(card),
                    onSelect: (_player: Player, selected: Target | Target[] | undefined) => {
                        const cards = requireAttachments(selected);
                        this.attachments = cards;
                        this.performTrading();
                        return true;
                    }
                });
                return true;
            },
            onCancel: () => {
                this.tradingDone = true;
            }
        });
    }

    attachAttachments(attachments: DrawCard[], fromDude: TradingDude, toDude: TradingDude, actionWord: string) {
        attachments.forEach(fromAttachment => {
            if(this.player.attach(fromAttachment, toDude, PlayingTypes.Trading)) {
                this.game.addMessage('{0} {1} {2} from {3} to {4}', this.player, actionWord, fromAttachment, fromDude, toDude);
            }
        });
    }
}

export = TradingPrompt;
