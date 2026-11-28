import type Player = require('./player.js');
import type {EngineDeckData, EngineCardData, EngineDeckCardEntry} from './types/physicalCards.js';
import type {CardConstructor, RegisteredCardConstructor} from './types/cardRegistry.js';
function getCardScript(code: string | undefined): RegisteredCardConstructor | undefined {
    return Cards[String(code)];
}

interface PreparedDeck {drawCards: DrawCard[]; starting: number; outfit: OutfitCard; legend: LegendCard | undefined; allCards: DrawCard[]}

import Cards = require('./cards/index.js');
import DrawCard = require('./drawcard.js');
import DudeCard = require('./dudecard');
import DeedCard = require('./deedcard');
import GoodsCard = require('./goodscard');
import SpellCard = require('./spellcard.js');
import ActionCard = require('./actioncard.js');
import OutfitCard = require('./outfitcard');
import JokerCard = require('./jokercard');
import LegendCard = require('./legendcard');
import TechniqueCard = require('./techniquecard');

class Deck {
    constructor(public data: EngineDeckData) {
    }

    createOutfitCard(player: Player): OutfitCard {
        let cardData: EngineCardData = { type: 'outfit' };
        if(this.data.outfit) {
            cardData = {
                code: this.data.outfit.code,
                type_code: 'outfit',
                gang_code: this.data.outfit.gang_code,
                title: this.data.outfit.title,
                keywords: this.data.outfit.keywords,
                wealth: this.data.outfit.wealth,
                production: this.data.outfit.production
            };
        }

        cardData.scripted = getCardScript(cardData.code) !== undefined || cardData.text === '';
        const cardClass = getCardScript(cardData.code) || OutfitCard;

        const card = this.instantiateCard(cardClass, player, cardData);
        if(!(card instanceof OutfitCard)) {
            throw new TypeError('An outfit script must create an outfit card');
        }
        return card;
    }

    createLegendCard(player: Player): LegendCard | undefined {
        if(this.data.legend) {
            const cardData: EngineCardData = {
                code: this.data.legend.code,
                type_code: 'legend',
                gang_code: this.data.legend.gang_code,
                title: this.data.legend.title,
                keywords: this.data.legend.keywords,
                wealth: this.data.legend.wealth,
                production: this.data.legend.production
            };

            cardData.scripted = getCardScript(cardData.code) !== undefined || cardData.text === '';
            const cardClass = getCardScript(cardData.code) || LegendCard;

            const card = this.instantiateCard(cardClass, player, cardData);
            if(!(card instanceof LegendCard)) {
                throw new TypeError('A legend script must create a legend card');
            }
            return card;
        }

        return;
    }

    isDrawCard(cardData: EngineCardData) {
        return ['goods', 'spell', 'dude', 'deed', 'action', 'joker'].some(type => type === cardData.type_code);
    }

    prepare(player: Player): PreparedDeck {
        const drawCards: DrawCard[] = [];
        let starting = 0;

        this.eachRepeatedCard(this.data.drawCards || [], cardData => {
            if(this.isDrawCard(cardData)) {
                const drawCard = this.createCardForType(DrawCard, player, cardData);
                drawCard.location = 'draw deck';

                if(!drawCard.starting) {
                    drawCards.push(drawCard);
                } else {
                    starting++;
                    drawCards.unshift(drawCard);
                }
            }
        });

        const outfit = this.createOutfitCard(player);
        outfit.moveTo('outfit');
        const allCards: DrawCard[] = [outfit, ...drawCards];
        const legend = this.createLegendCard(player);
        if(legend) {
            legend.moveTo('legend');
            allCards.push(legend);
        }
        return {drawCards, starting, outfit, legend, allCards};
    }

    eachRepeatedCard(cards: EngineDeckCardEntry[], func: (card: EngineCardData) => void) {
        for(const cardEntry of cards) {
            let starting = cardEntry.starting;
            for(let i = 0; i < cardEntry.count; i++) {
                if(Number(starting) > 0) {
                    cardEntry.card.starting = true;
                    starting = Number(starting) - 1;
                } else {
                    cardEntry.card.starting = false;
                }
                func(cardEntry.card);
            }
        }
    }

    createCardForType(baseClass: typeof DrawCard, player: Player, cardData: EngineCardData): DrawCard {
        let cardClass: CardConstructor = baseClass;

        // maybe do it the same way as cards (card type js files in folder)
        if(cardData.type_code === 'dude') {
            cardClass = DudeCard;
        }
        if(cardData.type_code === 'deed') {
            cardClass = DeedCard;
        }
        if(cardData.type_code === 'goods') {
            cardClass = GoodsCard;
        }
        if(cardData.type_code === 'spell') {
            cardClass = SpellCard;
        }
        if(cardData.type_code === 'action') {
            if(cardData.keywords && cardData.keywords.toLowerCase().includes('technique')) {
                cardClass = TechniqueCard;
            } else {
                cardClass = ActionCard;
            }
        }
        if(cardData.type_code === 'joker') {
            cardClass = JokerCard;
            cardData.scripted = true;
        } else {
            cardData.scripted = getCardScript(cardData.code) !== undefined || cardData.text === '';
        }

        cardClass = getCardScript(cardData.code) || cardClass;

        return this.instantiateCard(cardClass, player, cardData);
    }

    createCard(player: Player, cardData: EngineCardData): DrawCard | undefined {
        if(this.isDrawCard(cardData)) {
            const drawCard = this.createCardForType(DrawCard, player, cardData);
            drawCard.moveTo('draw deck');
            return drawCard;
        }
    }
    private instantiateCard(cardClass: CardConstructor, player: Player, cardData: EngineCardData): DrawCard {
        if(typeof cardClass !== 'function') {
            throw new TypeError('A card script requires a constructor');
        }
        const card = new cardClass(player, cardData);
        if(!(card instanceof DrawCard)) {
            throw new TypeError('A card script must create a physical card');
        }
        return card;
    }
}

export = Deck;
