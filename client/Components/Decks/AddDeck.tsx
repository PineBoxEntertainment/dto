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
export class AddDeck extends TimedComponent<Props, State> {
    static displayName = 'AddDeck';
    constructor(props: Props) {
        super(props);

        this.state = {
            error: '',
            outfit: {},
            deck: undefined
        };

        this.onAddDeck = this.onAddDeck.bind(this);
        this.onDeckUpdated = this.onDeckUpdated.bind(this);
    }

    componentDidMount() {
        this.props.addDeck();
    }

    componentDidUpdate(previous: Props) {
        if(!this.isActivePage) {
            return;
        }
        const props = this.props;

        if(props.deckSaved && !previous.deckSaved) {
            this.props.loadDecks();
            this.props.navigate('/decks');

            return;
        }
    }

    onAddDeck(deck: EditableDeck) {
        if(deck.outfit) {
            this.props.saveDeck({ ...deck, outfit: deck.outfit });
        }
    }

    onDeckUpdated(deck: EditableDeck) {
        this.setState({ deck: deck });
    }

    render() {
        let content;

        if(!this.props.cards) {
            content = <div>Loading decks from the server...</div>;
        } else if(this.props.apiMessage) {
            content = <AlertPanel type='error' message={ this.props.apiMessage } />;
        } else {
            content = (
                <div>
                    <div className='col-sm-6'>
                        <Panel title='Deck Editor'>
                            <DeckEditor onDeckSave={ this.onAddDeck } onDeckUpdated={ this.onDeckUpdated } deck={ this.state.deck } />
                        </Panel>
                    </div>
                    <div className='col-sm-6'>
                        <Panel title={ this.state.deck ? this.state.deck.name : 'New Deck' }>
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
        apiMessage: state.api.SAVE_DECK?.message,
        cards: state.cards.cards,
        deckSaved: state.cards.deckSaved,
        legends: state.cards.legends,
        outfits: state.cards.outfits,
        socket: state.lobby.socket
    };
}

export default connect<ReturnType<typeof mapStateToProps>, typeof actions, OwnProps>(mapStateToProps, actions)(AddDeck);
