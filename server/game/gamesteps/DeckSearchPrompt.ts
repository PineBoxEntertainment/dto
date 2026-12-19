import BaseStep = require('./basestep.js');
import type {SelectableCard, SelectorCardType} from '../types/selectors.js';
import type {CardLocation} from '../types/gameActions.js';
import type {CardSelectionProperties} from '../types/prompts.js';
import type {DeckSearchProperties, DeckSearchContext, DeckSearchingPlayer, DeckSearchingGame} from '../types/specializedPrompts.js';

/**
 * Prompt that will search the player's deck, present them with matching cards,
 * them do something with the chosen card. Whether the player chooses a card or
 * cancels the prompt, their deck will be shuffled.
 *
 * The properties option object has the following properties:
 * numCards           - an integer specifying the number of cards that will be
 *                      searched within the player's deck. If not specified, the
 *                      entire deck will be searched.
 * numToSelect        - integer specifying the number of cards to select, default
 *                      is 1. If > 1, the onSelect callback (see below) will be
 *                      called multiple times, once for each selected card.
 * activePromptTitle  - the title that should be used in the prompt for the
 *                      choosing player.
 * waitingPromptTitle - the title that should be used in the prompt for the
 *                      opponent players.
 * cardCondition      - a function that takes a card and should return a boolean
 *                      on whether that card is elligible to be selected.
 * cardType           - a string or array of strings listing which types of
 *                      cards can be selected. Defaults to the list of draw
 *                      card types.
 * additionalLocations - an optional array of other, non-draw-deck locations to
 *                      include in the search.
 * onSelect           - a callback that is called once the player chooses a
 *                      card.
 * onCancel           - a callback that is called when the player clicks the
 *                      done button without choosing a card.
 * source             - what is at the origin of the user prompt, usually a card;
 *                      used to provide a default waitingPromptTitle, if missing
 */
class DeckSearchPrompt<Card extends SelectableCard = SelectableCard, Player extends DeckSearchingPlayer<Card> = DeckSearchingPlayer<Card>, Game extends DeckSearchingGame<Card, Player> = DeckSearchingGame<Card, Player>> extends BaseStep<Game, Player, Card> {
    choosingPlayer: Player;
    properties: DeckSearchProperties<Card, Player> & {
        additionalLocations: CardLocation[];
        cardCondition: NonNullable<DeckSearchProperties<Card, Player>['cardCondition']>;
        cardType: SelectorCardType[];
        onSelect: NonNullable<DeckSearchProperties<Card, Player>['onSelect']>;
        onCancel: NonNullable<DeckSearchProperties<Card, Player>['onCancel']>;
    };
    constructor(game: Game, choosingPlayer: Player, properties: DeckSearchProperties<Card, Player>) {
        super(game);

        this.choosingPlayer = choosingPlayer;
        this.properties = Object.assign({}, this.defaultProperties(), properties);
        if(!Array.isArray(this.properties.cardType)) {
            this.properties.cardType = [this.properties.cardType];
        }
    }

    defaultProperties() {
        const additionalLocations: CardLocation[] = [];
        const cardType: SelectorCardType[] = ['goods', 'spell', 'dude', 'action', 'deed'];
        return {
            additionalLocations,
            cardCondition: () => true,
            cardType,
            onSelect: (_player: Player, _cards: Card | Card[] | undefined) => true,
            onCancel: (_player: Player, _cards: undefined) => true
        };
    }

    continue() {
        const context: DeckSearchContext<Card> = { selectedCards: [] };
        const validCards = this.searchCards(context);
        const revealFunc = this.revealDrawDeckCards.bind(this);
        const modeProps: {mode?: 'upTo'; numCards?: number} = this.properties.numToSelect ? { mode: 'upTo', numCards: this.properties.numToSelect } : {};

        this.game.cardVisibility.addRule(revealFunc);
        const prompt: CardSelectionProperties<Card, Player, DeckSearchContext<Card>> = Object.assign(modeProps, {
            activePromptTitle: this.properties.activePromptTitle,
            context: context,
            cardCondition: (card: Card, context: DeckSearchContext<Card>) => (validCards.includes(card) || this.inAdditionalLocation(card)) && this.checkCardCondition(card, context),
            onSelect: (player: Player, result: Card | Card[] | undefined) => {
                this.properties.onSelect(player, result);
                return true;
            },
            onCancel: (player: Player) => {
                this.properties.onCancel(player, undefined);
                return true;
            },
            source: this.properties.source
        });
        this.game.promptForSelect(this.choosingPlayer, prompt);
        this.game.queueSimpleStep(() => {
            this.game.cardVisibility.removeRule(revealFunc);
            this.choosingPlayer.shuffleDrawDeck();
            this.game.addMessage('{0} shuffles their deck', this.choosingPlayer);
        });
    }

    revealDrawDeckCards(card: Card, player: unknown) {
        if(player !== this.choosingPlayer) {
            return false;
        }

        if(this.properties.numCards) {
            const cards = this.choosingPlayer.searchDrawDeck(this.properties.numCards);
            return cards.includes(card);
        }

        return card.location === 'draw deck' && card.controller.equals(this.choosingPlayer);
    }

    searchCards(context: DeckSearchContext<Card>) {
        if(this.properties.numCards) {
            return this.choosingPlayer.searchDrawDeck(this.properties.numCards, card => this.checkCardCondition(card, context));
        }

        return this.choosingPlayer.searchDrawDeck(card => this.checkCardCondition(card, context));
    }

    inAdditionalLocation(card: Card) {
        return this.properties.additionalLocations.some(location => location === card.location) && card.controller.equals(this.choosingPlayer);
    }

    checkCardCondition(card: Card, context: DeckSearchContext<Card>) {
        return this.properties.cardType.some(type => type === card.getType()) && this.properties.cardCondition(card, context);
    }
}

export = DeckSearchPrompt;
