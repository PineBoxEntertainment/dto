import BaseStep = require('./basestep.js');
import type {NamedCardData, CardNameProperties, CardNameGame} from '../types/specializedPrompts.js';

class CardNamePrompt<Player, Data extends NamedCardData = NamedCardData, Game extends CardNameGame<Player, Data> = CardNameGame<Player, Data>> extends BaseStep<Game, Player> {
    player: Player;
    source: CardNameProperties<Player, Data>['source'];
    title: string;
    match: (data: Data) => boolean;
    onSelect: CardNameProperties<Player, Data>['onSelect'];
    onCancel: CardNameProperties<Player, Data>['onCancel'];
    cards: Data[];
    constructor(game: Game, {player, source, title, match, onSelect, onCancel}: CardNameProperties<Player, Data>) {
        super(game);

        this.player = player;
        this.source = source;
        this.title = title || 'Name a card';
        this.match = match || (() => true);
        this.onSelect = onSelect;
        this.onCancel = onCancel;
        this.cards = Object.values(this.game.cardData);
    }

    continue() {
        this.game.promptWithMenu(this.player, this, {
            activePrompt: {
                menuTitle: this.title,
                controls: [
                    { type: 'card-name', command: 'menuButton', method: 'handleSelectCardName' }
                ]
            },
            source: this.source
        });
    }

    handleSelectCardName(player: Player, cardName: string | null | undefined) {
        if(!cardName || cardName.length === 0) {
            this.handleCancel();
            return true;
        }

        if(!this.isMatch(cardName)) {
            return false;
        }

        this.onSelect(player, cardName);

        return true;
    }

    isMatch(cardName: string) {
        return this.cards.some(cardData => (
            cardData.title === cardName &&
            this.match(cardData)
        ));
    }

    handleCancel() {
        if(this.onCancel) {
            this.onCancel();
        } else {
            this.game.addAlert('warning', '{0} does not name a card for {1}', this.player, this.source);
        }
    }
}

export = CardNamePrompt;
