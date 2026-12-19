interface Props { loading?: boolean; apiError?: string; decks?: import('../../reducers/state').EditableDeck[]; standaloneDecks?: import('../../reducers/state').EditableDeck[]; id?: string; isSolo?: boolean; onDeckSelected?: (deck: import('../../reducers/state').EditableDeck) => void }
type State = object;
import React from 'react';
import { createPortal } from 'react-dom';

import AlertPanel from '../Site/AlertPanel';
import DeckList from '../Decks/DeckList';
import Modal from '../Site/Modal';

class SelectDeckModal extends React.Component<Props, State> {
    render() {
        let decks;

        if(this.props.loading) {
            decks = <div>Loading decks from the server...</div>;
        } else if(this.props.apiError) {
            decks = <AlertPanel type='error' message={ this.props.apiError } />;
        } else {
            decks = (
                <div>
                    { !this.props.isSolo && <DeckList className='deck-list-popup' decks={ this.props.decks } onSelectDeck={ this.props.onDeckSelected } />
                    }
                    { this.props.standaloneDecks && this.props.standaloneDecks.length !== 0 && (
                        <div>
                            <h3 className='deck-list-header'>Or choose a standalone deck:</h3>
                            <DeckList
                                className='deck-list-popup'
                                decks={ this.props.standaloneDecks }
                                onSelectDeck={ this.props.onDeckSelected }
                                isSolo={ this.props.isSolo } />
                        </div>)
                    }
                </div>
            );
        }

        return createPortal(
            <Modal id={ this.props.id } className='deck-popup' title='Select Deck'>
                { decks }
            </Modal>, document.body);
    }
}

export default SelectDeckModal;
