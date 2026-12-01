import React from 'react';
import { connect } from '../../ReduxActions/connect';
import type { BoundActions } from '../../ReduxActions/connect';
import type { RootState } from '../../reducers';
import type { EditableDeck } from '../../reducers/state';
import type { PendingGameState, PlayerSummary } from '../../contracts/game';
import TimedComponent from '../Site/TimedComponent';
import Panel from '../Site/Panel';
import Avatar from '../Site/Avatar';
import Messages from '../GameBoard/Messages';
import DeckStatus from '../Decks/DeckStatus';
import SelectDeckModal from './SelectDeckModal';
import $ from 'jquery';
import * as actions from '../../actions';
type PendingPlayer = PlayerSummary | NonNullable<PendingGameState['soloPlayer']>;
type OwnProps = object;
type Props = ReturnType<typeof mapStateToProps> & BoundActions<typeof actions>;
interface State { message: string; waiting: boolean; selectSoloDeck: boolean }
class PendingGame extends TimedComponent<Props, State> {
    state: State = { message: '', waiting: false, selectSoloDeck: false };
    private audio = React.createRef<HTMLAudioElement>();
    private notifications = new Set<Notification>();
    private deckClosing = false;
    private queuedDeckPlayer?: PendingPlayer;
    private onDeckClosing = (event: Event) => {
        if(event.target instanceof Element && event.target.id === 'decks-modal' && event.target.classList.contains('in')) {
            this.deckClosing = true;
        }
    };
    private onDeckHidden = (event: Event) => {
        if(!(event.target instanceof Element) || event.target.id !== 'decks-modal') {
            return;
        }
        this.deckClosing = false;
        const player = this.queuedDeckPlayer;
        this.queuedDeckPlayer = undefined;
        if(player && this.props.currentGame && this.isActivePage) {
            this.choose(player);
        }
    };
    componentDidMount() {
        $('#decks-modal').on('hide.bs.modal', this.onDeckClosing);
        $('#decks-modal').on('hidden.bs.modal', this.onDeckHidden);
        this.props.setCurrentRestrictedList(this.props.currentGame?.restrictedList);
        this.props.loadDecks(); this.props.loadStandaloneDecks();
    }
    componentDidUpdate(previous: Props) {
        if(this.props.connecting && this.state.waiting) {
            this.setState({ waiting: false });
        }
        const game = this.props.currentGame;
        if(!game || !this.props.user || previous.currentGame === game) {
            return;
        }
        if(Object.keys(previous.currentGame?.players || {}).length === 1 && Object.keys(game.players).length === 2 && game.owner === this.props.user.username) {
            void this.audio.current?.play()?.catch(() => {});
            const other = Object.values(game.players).find(player => player.name !== this.props.user?.username);
            if(other && window.Notification && Notification.permission === 'granted') {
                const notification = new Notification('Doomtown Online', { body: other.name + ' has joined your game', icon: '/img/avatar/' + other.name + '.png' });
                this.notifications.add(notification);
                this.later(() => {
                    notification.close(); this.notifications.delete(notification);
                }, 5000);
            }
        }
    }
    componentWillUnmount() {
        $('#decks-modal').off('hide.bs.modal', this.onDeckClosing);
        $('#decks-modal').off('hidden.bs.modal', this.onDeckHidden);
        this.queuedDeckPlayer = undefined;
        this.props.setCurrentRestrictedList(undefined);
        for(const notification of this.notifications) {
            notification.close();
        }
        super.componentWillUnmount();
    }
    private ready() {
        const game = this.props.currentGame;
        return !!game && !!this.props.user && game.owner === this.props.user.username &&
            Object.values(game.players).every(player => player.deck.selected) && (!game.soloPlayer || !!game.soloPlayer.deck?.selected);
    }
    private selectDeck = (deck: EditableDeck) => {
        if(!deck._id || !this.props.currentGame) {
            return;
        }
        this.props.sendSocketMessage('selectdeck', this.props.currentGame.id, deck._id, this.state.selectSoloDeck);
        $('#decks-modal').modal('hide');
    };
    private choose(player: PendingPlayer) {
        // Bootstrap removes its backdrop after hiding the dialog itself. Reopening
        // during that interval would remove the new backdrop and lose its show callback.
        if(this.deckClosing) {
            this.queuedDeckPlayer = player; return;
        }
        this.setState({ selectSoloDeck: 'isAutomaton' in player && player.isAutomaton }, () => {
            $('#decks-modal').modal('show');
        });
    }
    private player(player: PendingPlayer, username: string) {
        const mine = player.name === username || 'isAutomaton' in player;
        const deck = player.deck;
        return <div className='player-row' key={ player.name }><Avatar username={ player.name } /><span>{ player.name }</span>
            { mine ? <span className={ deck?.selected ? 'deck-selection clickable' : 'card-link' } onClick={ () => this.choose(player) }>
                { deck?.selected ? deck.name : 'Select deck...' }</span> : deck?.selected ? <span className='deck-selection'>Deck Selected</span> : null }
            { deck?.selected && <DeckStatus status={ deck.status } /> }
        </div>;
    }
    private send = () => {
        if(this.state.message) {
            this.props.sendSocketMessage('chat', this.state.message); this.setState({ message: '' });
        }
    };
    render() {
        const game = this.props.currentGame;
        const user = this.props.user;
        if(!game || !user) {
            return <div>Loading game, please wait...</div>;
        }
        const status = this.props.connecting ? 'Connecting to game server: ' + this.props.host : this.state.waiting ? 'Waiting for lobby server...' :
            Object.keys(game.players).length < 2 ? 'Waiting for players...' : !Object.values(game.players).every(player => player.deck.selected) ?
                'Waiting for players to select decks' : game.owner === user.username ? 'Ready to begin, click start to begin the game' : 'Ready to begin, waiting for opponent to start the game';
        return <div>
            <audio ref={ this.audio }><source src='/sound/gun_cock.mp3' type='audio/mpeg' /><source src='/sound/gun_cock.ogg' type='audio/ogg' /></audio>
            <Panel title={ game.event?.name ? game.name + ' - ' + game.event.name : game.name }>
                <div className='btn-group'><button className='btn btn-primary' disabled={ !this.ready() || this.props.connecting || this.state.waiting }
                    onClick={ () => {
                        this.setState({ waiting: true }); this.props.startGame(game.id);
                    } }>Start</button>
                <button className='btn btn-primary' onClick={ () => this.props.leaveGame() }>Leave</button></div>
                <div className='game-status'>{ status }</div>
            </Panel>
            <Panel title='Players'>{ Object.values(game.players).map(player => this.player(player, user.username)) }
                { game.gameType === 'solo' && game.soloPlayer && this.player(game.soloPlayer, user.username) }</Panel>
            <Panel title={ 'Spectators(' + game.spectators.length + ')' }>{ game.spectators.map(spectator => <div key={ spectator.name }>{ spectator.name }</div>) }</Panel>
            <Panel title='Chat'><div className='message-list'><Messages messages={ game.messages || [] } /></div>
                <form className='form form-hozitontal' onSubmit={ event => {
                    event.preventDefault(); this.send();
                } }><div className='form-group'>
                        <input className='form-control' type='text' placeholder='Enter a message...' value={ this.state.message }
                            onChange={ event => this.setState({ message: event.currentTarget.value }) } />
                    </div></form>
            </Panel>
            <SelectDeckModal apiError={ this.props.apiError } decks={ this.props.decks } standaloneDecks={ this.props.standaloneDecks }
                id='decks-modal' loading={ this.props.loading } onDeckSelected={ this.selectDeck } isSolo={ this.state.selectSoloDeck } />
        </div>;
    }
}
function mapStateToProps(state: RootState) {
    const game = state.lobby.currentGame;
    return { currentGame: game && !game.started ? game : undefined, connecting: state.games.connecting,
        host: state.games.gameHost, decks: state.cards.decks, standaloneDecks: state.cards.standaloneDecks,
        loading: state.api.REQUEST_DECKS?.loading || state.api.REQUEST_STANDALONE_DECKS?.loading,
        apiError: state.api.REQUEST_DECKS?.success === false ? state.api.REQUEST_DECKS.message :
            state.api.REQUEST_STANDALONE_DECKS?.success === false ? state.api.REQUEST_STANDALONE_DECKS.message : undefined,
        user: state.account.user };
}
export default connect<ReturnType<typeof mapStateToProps>, typeof actions, OwnProps>(mapStateToProps, actions)(PendingGame);
