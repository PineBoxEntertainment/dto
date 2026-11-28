import uuid = require('uuid');
import NullCard = require('./nullcard.js');
import KeywordsProperty = require('./PropertyTypes/KeywordsProperty.js');
import ReferenceCountedSetProperty = require('./PropertyTypes/ReferenceCountedSetProperty.js');
import Constants = require('./Constants/index.js');
import type {CardLocation} from './types/gameActions.js';
import type Game = require('./game.js');
import type Player = require('./player.js');
import type { EngineCardData, NumericStat, PrintedNumber } from './types/physicalCards.js';
const {Tokens} = Constants;

/** Printed data and mutable stats shared by physical cards. */
abstract class CardState extends NullCard {
    game: Game;
    owner: Player;
    controllingPlayer: Player;
    declare keywords: KeywordsProperty;
    uuid: string;
    code: string | undefined;
    title: string | undefined;
    gang_code: (string | undefined)[];
    facedown: boolean;
    blankCount: number;
    gameLoc: string;
    blanks: ReferenceCountedSetProperty;
    cost: PrintedNumber;
    currentValue: NumericStat;
    suitReferenceArray: {source: unknown; suit: string | null | undefined}[];
    type: string | undefined;
    type_code: EngineCardData['type_code'];
    currentBullets: NumericStat;
    currentInfluence: NumericStat;
    currentProduction: NumericStat;
    wealth: NumericStat;
    permanentBullets: number;
    permanentInfluence: number;
    permanentProduction: number;
    permanentValue: number;
    startingSize: number;
    startingCondition: () => boolean;
    maxBullets: number | null;
    minBullets: number;
    tokens: Record<string, number>;
    declare location: CardLocation | undefined;
    declare new: boolean;
    declare isDirty: boolean;

    constructor(owner: Player, public cardData: EngineCardData) {
        super();
        this.owner = owner;
        this.controllingPlayer = owner;
        this.game = owner.game;
        this.uuid = uuid.v1();
        this.code = cardData.code;
        this.title = cardData.title;
        this.gang_code = Array.isArray(cardData.gang_code) ? cardData.gang_code : [cardData.gang_code];
        this.facedown = false;
        this.blankCount = 0;
        this.gameLoc = '';
        this.blanks = new ReferenceCountedSetProperty();

        this.cost = cardData.cost;
        this.currentValue = cardData.rank;
        this.suitReferenceArray = [];
        this.suitReferenceArray.unshift({ source: 'default', suit: this.cardData.suit});
        this.type = cardData.type;
        this.type_code = cardData.type_code;
        this.currentBullets = cardData.bullets;
        this.currentInfluence = cardData.influence;
        this.currentProduction = cardData.production;
        this.wealth = cardData.wealth;
        this.permanentBullets = 0;
        this.permanentInfluence = 0;
        this.permanentProduction = 0;
        this.permanentValue = 0;
        this.startingSize = 1;
        this.startingCondition = () => true;
        this.maxBullets = null;
        this.minBullets = 0;        

        this.tokens = {};

    }

    get value() {
        if(Number(this.currentValue) <= 0) {
            return 1;
        }
        if(Number(this.currentValue) > 13) {
            return 13;
        }
        return this.currentValue;
    }

    set value(amount: NumericStat) {
        this.currentValue = amount;
    }

    get suit() {
        return this.suitReferenceArray[0].suit || '';
    }

    get bullets() {
        if(Number(this.currentBullets) < this.minBullets) {
            return this.minBullets;
        }
        return this.currentBullets;
    }

    set bullets(amount: NumericStat) {
        this.currentBullets = amount;
    }

    get influence() {
        if(Number(this.currentInfluence) < 0) {
            return 0;
        }
        return this.currentInfluence;
    }

    set influence(amount: NumericStat) {
        this.currentInfluence = amount;
    }

    get production() {
        if(Number(this.currentProduction) < 0) {
            return 0;
        }
        return this.currentProduction;
    }

    set production(amount: NumericStat) {
        this.currentProduction = amount;
    }

    getValueText() {
        switch(this.value) {
            case 1:
                return 'A';
            case 11:
                return 'J';
            case 12:
                return 'Q';
            case 13:
                return 'K';  
            default:
                return this.value;
        }
    }

    addSuitEffect(source: unknown, suit = '') {
        let newSuit = suit.toLowerCase();
        if(!newSuit) {
            return;
        }
        newSuit = newSuit[0].toUpperCase() + newSuit.slice(1);
        this.suitReferenceArray.unshift({ source, suit: newSuit });
    }

    removeSuitEffect(source: unknown) {
        this.suitReferenceArray = this.suitReferenceArray.filter(suitRef => suitRef.source !== source);
    }

    findKeywords(condition: (keyword: string) => unknown) {
        return this.keywords.getValues().filter(keyword => condition(keyword.toLowerCase()));
    }

    hasKeyword(keyword: string) {
        return this.keywords.contains(keyword.toLowerCase());
    }

    hasOneOfKeywords(keywords: string | string[]) {
        if(!Array.isArray(keywords)) {
            return this.hasKeyword(keywords);
        }
        return keywords.some(keyword => this.hasKeyword(keyword.toLowerCase()));
    }

    hasAllOfKeywords(keywords: string | string[]) {
        if(!Array.isArray(keywords)) {
            return this.hasKeyword(keywords);
        }
        return keywords.every(keyword => this.hasKeyword(keyword.toLowerCase()));
    }

    hasPrintedKeyword(keyword: string) {
        return this.keywords.hasPrintedKeyword(keyword.toLowerCase());
    }

    getPrintedNumberFor(value: PrintedNumber) {
        return (value === 'X' ? 0 : value) || 0;
    }

    translateXValue(value: PrintedNumber) {
        return value === '-' ? 0 : value;
    }

    getType() {
        return this.type_code;
    }

    getPrintedType() {
        return this.cardData.type_code;
    }

    getPrintedStat(stat: string) {
        switch(stat) {
            case 'suit': return this.cardData.suit;
            case 'value': return this.cardData.rank;
            case 'bullets': return this.cardData.bullets;
            case 'influence': return this.cardData.influence;
            case 'control': return this.cardData.control;
            case 'upkeep': return this.cardData.upkeep;
            case 'production': return this.cardData.production;
            case 'cost': return this.cardData.cost;
        }
    }

    resetStats() {
        this.suitReferenceArray = [];
        this.suitReferenceArray.unshift({ source: 'default', suit: this.cardData.suit});
        this.value = Number(this.currentValue) - this.permanentValue;
        this.permanentValue = 0;
        this.bullets = Number(this.currentBullets) - this.permanentBullets;
        this.permanentBullets = 0;
        this.influence = Number(this.currentInfluence) - this.permanentInfluence;
        this.permanentInfluence = 0;
        this.production = Number(this.currentProduction) - this.permanentProduction;
        this.permanentProduction = 0;        
    }

    addKeyword(keyword: string) {
        this.keywords.addKeyword(keyword);
    }

    removeKeyword(keyword: string) {
        this.keywords.removeKeyword(keyword);
    }

    clearNew() {
        this.new = false;
    }

    isScripted() {
        return this.cardData.scripted;
    }

    get gamelocation() {
        if(this.location !== 'play area') {
            return '';
        }
        if(this.getType() === 'dude') {
            return this.gameLoc;
        }
        if(this.getType() === 'deed' || this.getType() === 'outfit') {
            return this.uuid;
        }

        return '';
    }

    set gamelocation(gamelocation: string) {
        this.gameLoc = gamelocation;
    }

    get ghostrock() {
        return this.tokens[Tokens.ghostrock] || 0;
    }

    set ghostrock(amount: number) {
        this.tokens[Tokens.ghostrock] = amount;
        if(this.tokens[Tokens.ghostrock] === 0) {
            delete this.tokens[Tokens.ghostrock];
        }
    }

    modifyGhostRock(amount: number) {
        this.modifyToken(Tokens.ghostrock, amount);
    }

    modifyValue(amount: number, applying = true, fromEffect = false) {
        this.currentValue = Number(this.currentValue) + amount;
        if(!fromEffect) {
            this.permanentValue += amount;
        }

        let params = {
            card: this,
            amount: amount,
            applying: applying
        };
        this.game.raiseEvent('onCardValueChanged', params);
    }

    modifyBullets(amount: number, applying = true, fromEffect = false) {
        this.currentBullets = Number(this.currentBullets) + amount;
        if(!fromEffect) {
            this.permanentBullets += amount;
        }

        let params = {
            card: this,
            amount: amount,
            applying: applying,
            fromEffect
        };
        this.game.raiseEvent('onCardBulletsChanged', params);
    }

    modifyInfluence(amount: number, applying = true, fromEffect = false) {
        this.currentInfluence = Number(this.currentInfluence) + amount;
        if(!fromEffect) {
            this.permanentInfluence += amount;
        }

        let params = {
            card: this,
            amount: amount,
            applying: applying
        };
        this.game.raiseEvent('onCardInfluenceChanged', params);
    }

    modifyProduction(amount: number, applying = true, fromEffect = false) {
        this.currentProduction = Number(this.currentProduction) + amount;
        if(!fromEffect) {
            this.permanentProduction += amount;
        }

        let params = {
            card: this,
            amount: amount,
            applying: applying
        };
        this.game.raiseEvent('onCardProductionChanged', params);
    }

    modifySkillRating(skillName: string, amount: number, applying = true) {
        this.keywords.modifySkillRating(skillName, amount); 

        let params = {
            card: this,
            amount: amount,
            type: skillName,
            applying: applying
        };
        this.game.raiseEvent('onCardSkillRatingChanged', params);
    }

    addToken(type: string, number: number) {
        if(this.tokens[type] === undefined) {
            this.tokens[type] = 0;
        }

        this.tokens[type] += number;
    }

    hasToken(type: string) {
        return !!this.tokens[type];
    }

    removeToken(type: string, number: number) {
        this.tokens[type] -= number;

        if(this.tokens[type] < 0) {
            this.tokens[type] = 0;
        }

        if(this.tokens[type] === 0) {
            delete this.tokens[type];
        }
    }

    modifyToken(type: string, number: number) {
        if(!this.tokens[type]) {
            this.tokens[type] = 0;
        }

        this.tokens[type] += number;

        if(this.tokens[type] < 0) {
            this.tokens[type] = 0;
        }

        if(this.tokens[type] === 0) {
            delete this.tokens[type];
        }

        this.markAsDirty();
    }

    markAsDirty() {
        this.isDirty = true;
    }

    clearDirty() {
        this.isDirty = false;
    }
}

export = CardState;
