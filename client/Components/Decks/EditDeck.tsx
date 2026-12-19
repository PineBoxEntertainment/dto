import type { EditableDeck } from '../../reducers/state';
import type { RootState } from '../../reducers';
import type { BoundActions } from '../../ReduxActions/connect';
import TimedComponent from '../../Components/Site/TimedComponent';
import React from 'react';
import { connect } from '../../ReduxActions/connect';

import DeckSummary from './DeckSummary';
import DeckEditor from './DeckEditor';
import AlertPanel from '../Site/AlertPanel';
import Panel from '../Site/Panel';
import * as actions from '../../actions';

interface OwnProps { deckId?: string }
interface State { deck?: EditableDeck; error?: string; outfit?: object }
type Props = ReturnType<typeof mapStateToProps> & BoundActions<typeof actions> & OwnProps;
class EditDeck extends TimedComponent<Props, State> {
    static displayName = 'EditDeck';
    constructor(props: Props) {
        super(props);

        this.state = props.deck ? { deck: props.deck } : {};

        this.onEditDeck = this.onEditDeck.bind(this);
        this.onDeckUpdated = this.onDeckUpdated.bind(this);

    }

    componentDidMount() {
        if(this.props.deckId) {
            return this.props.loadDeck(this.props.deckId);
        }
    }

    componentDidUpdate(previous: Props) {
        if(!this.isActivePage) {
            return;
        }
        const props = this.props;
        if(previous.deck !== props.deck) {
            this.setState({ deck: props.deck });
        }
        if(props.deckSaved && !previous.deckSaved) {
            this.props.loadDecks();
            this.props.navigate('/decks');

            return;
        }
    }

    onEditDeck(deck: EditableDeck) {
        if(deck.outfit) {
            this.props.saveDeck({ ...deck, outfit: deck.outfit });
        }
    }

    onDeckUpdated(deck: EditableDeck) {
        this.setState({ deck: deck });
    }

    render() {
        let content;

        if(this.props.apiLoading || !this.props.cards) {
            content = <div>Loading deck from the server...</div>;
        } else if(this.props.apiSuccess === false) {
            content = <AlertPanel type='error' message={ this.props.apiMessage } />;
        } else if(!this.props.deck) {
            content = <AlertPanel message='The specified deck was not found' type='error' />;
        } else {
            content = (
                <div>
                    <div className='col-sm-6'>
                        <Panel title='Deck Editor'>
                            <DeckEditor onDeckSave={ this.onEditDeck } deck={ this.state.deck } onDeckUpdated={ this.onDeckUpdated } />
                        </Panel>
                    </div>
                    <div className='col-sm-6'>
                        <Panel title={ this.props.deck.name }>
                            <DeckSummary cards={ this.props.cards } deck={ this.state.deck } />
                        </Panel>
                    </div>
                </div>);
        }

        return content;
    }
}

function mapStateToProps(state: RootState) {
    return {
        apiLoading: state.api.REQUEST_DECK ? state.api.REQUEST_DECK.loading : undefined,
        apiMessage: state.api.REQUEST_DECK ? state.api.REQUEST_DECK.message : undefined,
        apiSuccess: state.api.REQUEST_DECK ? state.api.REQUEST_DECK.success : undefined,
        cards: state.cards.cards,
        deck: state.cards.selectedDeck,
        deckSaved: state.cards.deckSaved,
        socket: state.lobby.socket
    };
}

export default connect<ReturnType<typeof mapStateToProps>, typeof actions, OwnProps>(mapStateToProps, actions)(EditDeck);
