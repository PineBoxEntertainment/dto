import type Game = require('../../server/game/game.js');
import type Player = require('../../server/game/player.js');
import type DrawCard = require('../../server/game/drawcard.js');
import type DeckBuilder = require('./DeckBuilder.js');
import Socket = require('../../server/socket.js');
import uuid = require('uuid');

import { matchCardByNameAndPack } from './cardutil.js';
import { detectBinary } from '../../server/util.js';
import type TownsquareCard = require('../../server/game/townsquarecard.js');

class PlayerInteractionWrapper {
    startingPosse = 0;
    constructor(readonly game: Game, readonly player: Player) {
        this.game = game;
        this.player = player;

        player.noTimer = true;
        player.user = {
            username: player.name, settings: {}
        };
    }

    get name() {
        return this.player.name;
    }

    get firstPlayer() {
        return this.player.firstPlayer;
    }

    currentPrompt() {
        return this.player.currentPrompt();
    }

    formatPrompt() {
        const prompt = this.currentPrompt();

        if(!prompt) {
            return 'no prompt active';
        }

        const buttons = prompt.buttons.map(button => {
            const text = button.disabled ? button.text + ' (Disabled)' : button.text;
            return `[${text}]`;
        });

        return prompt.menuTitle + '\n' + buttons.join('\n');
    }

    findCardByName(name: string, location = 'any') {
        return this.filterCardsByName(name, location)[0];
    }

    filterCardsByName(name: string, location = 'any') {
        const matchFunc = matchCardByNameAndPack(name);
        const cards = this.game.allCards.filter(card =>
            card.controller.equals(this.player) &&
            matchFunc(card.cardData) &&
            (location === 'any' || card.location === location)
        );

        if(cards.length === 0) {
            const locationString = location === 'any' ? 'any location' : location;
            throw new Error(`Could not find any matching card "${name}" for ${this.player.name} in ${locationString}`);
        }

        return cards;
    }

    drawCardsToHand(num: number) {
        for(let i = 0; i < num; i++) {
            if(this.player.drawDeck.length > 0) {
                this.dragCard(this.player.drawDeck[0], 'hand');
            }
        }
    }

    findCard(condition: (card: DrawCard) => boolean) {
        return this.filterCards(condition)[0];
    }

    filterCards(condition: (card: DrawCard) => boolean) {
        const cards = this.game.allCards.filter(card => card.controller.equals(this.player) && condition(card));

        if(cards.length === 0) {
            throw new Error(`Could not find any matching cards for ${this.player.name}`);
        }

        return cards;
    }

    hasPromptButton(buttonText: string) {
        const buttons = this.player.currentPrompt().buttons;
        return buttons.find(button => button.text === buttonText);
    }

    hasPrompt(title: string) {
        const currentPrompt = this.player.currentPrompt();
        return !!currentPrompt && currentPrompt.menuTitle.toLowerCase() === title.toLowerCase();
    }

    selectDeck(deck: ReturnType<DeckBuilder['buildDeck']>) {
        this.game.selectDeck(this.player.name, deck);
        this.startingPosse = deck.starting;
    }

    nameTrait(trait: string) {
        const currentPrompt = this.player.currentPrompt();
        const traitControl = currentPrompt.controls.find(control => control.type === 'trait-name');

        if(!traitControl) {
            throw new Error(`Couldn't name a trait for ${this.player.name}. Current prompt is:\n${this.formatPrompt()}`);
        }

        this.game.menuButton(this.player.name, trait, traitControl.method, traitControl.promptId);
        this.game.continue();
        this.checkUnserializableGameState();
    }

    clickPrompt(text: string) {
        const currentPrompt = this.player.currentPrompt();
        const promptButton = currentPrompt.buttons.find(button => String(button.text).toLowerCase() === text.toLowerCase());

        if(!promptButton) {
            throw new Error(`Couldn't click on "${text}" for ${this.player.name}. Current prompt is:\n${this.formatPrompt()}`);
        }

        if(promptButton.disabled) {
            throw new Error(`Couldn't click on "${text}" for ${this.player.name} because it is disabled. Current prompt is:\n${this.formatPrompt()}`);
        }

        this.game.menuButton(this.player.name, promptButton.arg, promptButton.method, promptButton.promptId);
        this.game.continue();
        this.checkUnserializableGameState();
    }

    clickCard(card: DrawCard | TownsquareCard | string, location = 'any') {
        if(typeof (card) === 'string') {
            card = this.findCardByName(card, location);
        }

        this.game.cardClicked(this.player.name, card.uuid);
        this.game.continue();
        this.checkUnserializableGameState();
    }

    clickMenu(card: DrawCard | string, menuText: string) {
        if(typeof (card) === 'string') {
            card = this.findCardByName(card);
        }

        const items = (card.getMenu(this.player) || []).filter(item => item.text === menuText);

        if(items.length === 0) {
            throw new Error(`Card ${card.title} does not have a menu item "${menuText}"`);
        }

        this.game.menuItemClick(this.player.name, card.uuid, items[0]);
        this.game.continue();
        this.checkUnserializableGameState();
    }

    triggerAbility(cardOrCardName: DrawCard | string) {
        if(!this.game.hasOpenReactionWindow()) {
            throw new Error(`Couldn't trigger ability for ${this.name}. Not in an ability window. Current prompt is:\n${this.formatPrompt()}`);
        }

        const selectableCards = this.player.getSelectableCards();
        let card;
        let cardTitle;

        if(typeof cardOrCardName === 'string') {
            card = selectableCards.find(c => c.title === cardOrCardName);
            cardTitle = cardOrCardName;
        } else {
            card = cardOrCardName;
            cardTitle = cardOrCardName.title;
        }

        if(!card || !selectableCards.includes(card)) {
            throw new Error(`Couldn't trigger ability ${cardTitle} for ${this.name}. Current available abilities: ${selectableCards.map(c => c.title).join(', ')}`);
        }

        if(card.location === 'draw deck') {
            // Abilities on cards that are still in the draw deck,
            // are presented as buttons instead.
            this.clickPrompt(`${card.title} (${card.location})`);
        } else {
            this.clickCard(card);
        }
    }

    startPosse() {
        this.player.hand.forEach(card => {
            this.dragCard(card, 'play area', this.player.requireOutfit().uuid);
        });

        this.player.posse = true;
        this.player.readyToStart = true;
    }

    moveDude(dude: DrawCard, locationUuid: string) {
        this.dragCard(dude, 'play area', locationUuid);
    }

    dragCard(card: DrawCard, targetLocation: string, gameLocation?: string) {
        this.game.drop(this.player.name, card.uuid, targetLocation, gameLocation);
        this.game.continue();
        this.checkUnserializableGameState();
    }

    sendChat(text: string) {
        this.game.chat(this.player.name, text);
        this.game.continue();
        this.checkUnserializableGameState();
    }

    // TODO M2 keep this, probably change later for hands discard
    discardToReserve() {
        const needsDiscard = this.player.hand.length - this.player.handSize;
        for(let i = 0; i < needsDiscard; ++i) {
            this.clickCard(this.player.hand[i]);
        }
        this.clickPrompt('Done');
    }

    prepareHand(cards?: DrawCard[]) {
        while(!this.hasPromptButton('Draw 5 Cards')) {
            this.clickPrompt(' - Cards');
        }
        this.clickPrompt('Draw 5 Cards');
        if(cards && cards.length === 5) {
            this.discardDrawHand();
            cards.forEach(card => this.dragCard(card, 'draw hand'));
        }
        if(this.hasPromptButton('Done')) {
            this.clickPrompt('Done');
        }
    }

    discardDrawHand() {
        this.player.drawHand.forEach(card => this.dragCard(card, 'discard pile'));
    }

    reconnect() {
        const newSocket = new Socket({ id: uuid.v1(), request: {}, on() {}, emit() {} } as unknown as ConstructorParameters<typeof Socket>[0]);
        this.game.reconnect(newSocket, this.player.name);
    }

    mockShuffle(func: Player['shuffleArray']) {
        this.player.shuffleArray = func;
    }

    checkUnserializableGameState() {
        const state = this.game.getState(this.player.name);
        const results = detectBinary(state);

        if(results.length !== 0) {
            throw new Error('Unable to serialize game state back to client:\n' + JSON.stringify(results));
        }
    }
}

export = PlayerInteractionWrapper;
