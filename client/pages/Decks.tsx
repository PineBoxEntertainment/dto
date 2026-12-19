import type { EditableDeck } from '../reducers/state';
import type { RootState } from '../reducers';
import type { BoundActions } from '../ReduxActions/connect';
import TimedComponent from '../Components/Site/TimedComponent';
import React from 'react';
import { connect } from '../ReduxActions/connect';

import AlertPanel from '../Components/Site/AlertPanel';
import Panel from '../Components/Site/Panel';
import Link from '../Components/Site/Link';
import DeckList from '../Components/Decks/DeckList';
import ViewDeck from '../Components/Decks/ViewDeck';
import * as actions from '../actions';
import RestrictedListDropdown from '../Components/Decks/RestrictedListDropdown';

type OwnProps = object;
type State = object;
type Props = ReturnType<typeof mapStateToProps> & BoundActions<typeof actions> & OwnProps;
class Decks extends TimedComponent<Props, State> {
    static displayName = 'Decks';
    constructor(props: Props) {
        super(props);

        this.handleEditDeck = this.handleEditDeck.bind(this);
        this.handleDeleteDeck = this.handleDeleteDeck.bind(this);
    }

    componentDidMount() {
        this.props.loadDecks();
        this.props.loadStandaloneDecks();
    }

    componentDidUpdate(previous: Props) {
        if(this.props.deckDeleted && !previous.deckDeleted) {
            this.later(() => this.props.clearDeckStatus(), 5000);
        }
    }

    handleEditDeck(deck: EditableDeck) {
        this.props.navigate(`/decks/edit/${deck._id}`);
    }

    handleDeleteDeck(deck: EditableDeck) {
        this.props.deleteDeck(deck);
    }

    render() {
        let content;

        let successPanel = null;

        if(this.props.deckDeleted) {
            successPanel = (
                <AlertPanel message='Deck deleted successfully' type={ 'success' } />
            );
        }

        if(this.props.apiLoading) {
            content = <div>Loading decks from the server...</div>;
        } else if(!this.props.apiSuccess) {
            content = <AlertPanel type='error' message={ this.props.apiMessage } />;
        } else {
            content = (
                <div className='full-height'>
                    <div className='col-xs-12'>
                        { successPanel }
                    </div>
                    <div className='col-sm-5 full-height'>
                        <Panel title='Your decks'>
                            <Link className='btn btn-primary' href='/decks/add'>New Deck</Link>
                            <p/>
                            <div>
                                <RestrictedListDropdown
                                    currentRestrictedList={ this.props.currentRestrictedList }
                                    restrictedLists={ this.props.restrictedLists }
                                    setCurrentRestrictedList={ this.props.setCurrentRestrictedList }
                                    user={ this.props.user } />
                            </div>
                            <DeckList className='deck-list' activeDeck={ this.props.selectedDeck } decks={ this.props.decks } onSelectDeck={ this.props.selectDeck } />
                        </Panel>
                        <Panel title='Standalone decks'>
                            <DeckList className='deck-list' activeDeck={ this.props.selectedDeck } standaloneDecks decks={ this.props.standaloneDecks } onSelectDeck={ this.props.selectDeck } />
                        </Panel>
                    </div>
                    { !!this.props.selectedDeck &&
                        <ViewDeck deck={ this.props.selectedDeck } cards={ this.props.cards } onEditDeck={ this.handleEditDeck } onDeleteDeck={ this.handleDeleteDeck } />
                    }
                </div>);
        }

        return content;
    }
}

function mapStateToProps(state: RootState) {
    return {
        apiLoading: state.api.REQUEST_DECKS ? state.api.REQUEST_DECKS.loading : undefined,
        apiMessage: state.api.REQUEST_DECKS ? state.api.REQUEST_DECKS.message : undefined,
        apiSuccess: state.api.REQUEST_DECKS ? state.api.REQUEST_DECKS.success : undefined,
        cards: state.cards.cards,
        currentRestrictedList: state.cards.currentRestrictedList,
        deckDeleted: state.cards.deckDeleted,
        decks: state.cards.decks,
        restrictedLists: state.cards.restrictedList,
        selectedDeck: state.cards.selectedDeck,
        standaloneDecks: state.cards.standaloneDecks,
        user: state.account.user
    };
}

export default connect<ReturnType<typeof mapStateToProps>, typeof actions, OwnProps>(mapStateToProps, actions)(Decks);
