import type { EditableDeck } from '../../reducers/state';
import type { CardData } from '../../contracts/data';
import React from 'react';

import ConfirmedButton from '../Form/ConfirmedButton';
import DeckSummary from './DeckSummary';
import Panel from '../Site/Panel';

interface Props { cards?: Record<string, CardData>; deck: EditableDeck; onEditDeck: (deck: EditableDeck) => void; onDeleteDeck: (deck: EditableDeck) => void }
type State = object;
class ViewDeck extends React.Component<Props, State> {
    constructor(props: Props) {
        super(props);

        this.handleDeleteClick = this.handleDeleteClick.bind(this);
        this.handleEditClick = this.handleEditClick.bind(this);
    }

    handleEditClick(event: React.MouseEvent<HTMLButtonElement>) {
        event.preventDefault();
        this.props.onEditDeck(this.props.deck);
    }

    handleDeleteClick(event: React.MouseEvent<HTMLButtonElement>) {
        event.preventDefault();
        this.props.onDeleteDeck(this.props.deck);
    }

    render() {
        const { deck, cards } = this.props;

        return (
            <div className='col-sm-7'>
                <Panel title={ deck.name }>
                    { !deck.standaloneDeckId ?
                        <div className='btn-group col-xs-12'>
                            <button className='btn btn-primary' onClick={ this.handleEditClick }>Edit</button>
                            <ConfirmedButton onClick={ this.handleDeleteClick }>Delete</ConfirmedButton>
                        </div>
                        : null
                    }
                    <DeckSummary deck={ deck } cards={ cards } />
                </Panel>
            </div>);
    }
}

export default ViewDeck;
