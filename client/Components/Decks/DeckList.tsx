import type { EditableDeck } from '../../reducers/state';

import React from 'react';

import DeckRow from './DeckRow';

interface Props { activeDeck?: EditableDeck; className?: string; decks?: EditableDeck[]; isSolo?: boolean; standaloneDecks?: boolean; onSelectDeck?: (deck: EditableDeck) => void }
type State = object;
class DeckList extends React.Component<Props, State> {
    render() {
        const { activeDeck, className, decks, onSelectDeck } = this.props;
        let availableDecks = decks || [];
        availableDecks = availableDecks.filter(deck => {
            const isSoloDeck = deck.standaloneDeckId && deck.standaloneDeckId.endsWith('Solo');
            if(this.props.isSolo) {
                return isSoloDeck;
            }
            return !isSoloDeck;
        });

        return (
            <div className={ className }>
                {
                    !availableDecks || availableDecks.length === 0
                        ? 'You have no decks, try adding one'
                        : availableDecks.map((deck, index) => <DeckRow active={ activeDeck && activeDeck._id === deck._id } deck={ deck } key={ index } onSelect={ onSelectDeck } />)
                }
            </div>);
    }
}

export default DeckList;
