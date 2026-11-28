import type {RootState} from '../../reducers';
import type {BoundActions} from '../../ReduxActions/connect';
import type {ContextMenuItem} from '../../reducers/state';
import type {CardView, PlayerView, RunningGameState, PromptButton, PromptCard} from '../../contracts/game';
import type {CardMessageFragment, UserDetails} from '../../contracts/data';
import type {CardMenuItem, GameCommandPayloads} from '../../contracts/socket';
import type {BoardPlayer, EffectsObject, MenuOwner} from './types';
import type {GameLocation as TownsquareLocation} from './GameLocation';
type Props = ReturnType<typeof mapStateToProps> & BoundActions<typeof actions>;
type HoverObject = EffectsObject | PromptCard | CardMessageFragment;
interface State {cardToZoom?: PromptCard; showEffectsWindows: boolean; effectsObject?: EffectsObject; showMessages: boolean; lastMessageCount: number; newMessages: number; ootExpanded: boolean}
import React from 'react';
import { connect } from '../../ReduxActions/connect';
import $ from 'jquery';
import { toastr } from '../Site/Notifications';
import classNames from 'classnames';

import PlayerStats from './PlayerStats';
import PlayerRow from './PlayerRow';
import GameLocation from './GameLocation';
import PlayerStreet from './PlayerStreet';
import OutOfTown from './OutOfTown';
import ActivePlayerPrompt from './ActivePlayerPrompt';
import CardZoom from './CardZoom';
import GameChat from './GameChat';
import GameConfigurationModal from './GameConfigurationModal';
import * as actions from '../../actions';
import StatusPanel from './StatusPanel';
import EffectsPanel from './EffectsPanel';

const placeholderPlayer: BoardPlayer = {
    legend: null,
    cardPiles: {
        drawDeck: [],
        beingPlayed: [],
        cardsInPlay: [],
        deadPile: [],
        discardPile: [],
        hand: [],
        drawHand: [],
        outOfGamePile: []
    },
    handRank: 0,
    locations: [],
    totalControl: 0,
    outfit: null,
    inCheck: false,
    firstPlayer: false,
    numDrawCards: 0,
    stats: null,
    user: null
};

export class GameBoard extends React.Component<Props, State> {
    townsquare: TownsquareLocation | null = null;
    componentWithMenu: MenuOwner | null = null;
    get game(): RunningGameState | undefined {
        return this.props.currentGame?.started ? this.props.currentGame : undefined;
    }
    get spectating() {
        return !this.props.user || !this.game?.players[this.props.user.username];
    }
    constructor(props: Props) {
        super(props);

        this.onMouseOut = this.onMouseOut.bind(this);
        this.onMouseOver = this.onMouseOver.bind(this);
        this.onCardClick = this.onCardClick.bind(this);
        this.handleDrawPopupChange = this.handleDrawPopupChange.bind(this);
        this.handleMenuChange = this.handleMenuChange.bind(this);
        this.handleTownsquareWidth = this.handleTownsquareWidth.bind(this);
        this.onDragDrop = this.onDragDrop.bind(this);
        this.onCommand = this.onCommand.bind(this);
        this.onConcedeClick = this.onConcedeClick.bind(this);
        this.onLeaveClick = this.onLeaveClick.bind(this);
        this.onShuffleClick = this.onShuffleClick.bind(this);
        this.onDiscardFromDrawHandClick = this.onDiscardFromDrawHandClick.bind(this);
        this.onDrawPopupClose = this.onDrawPopupClose.bind(this);
        this.onMenuItemClick = this.onMenuItemClick.bind(this);
        this.onOotExpandClick = this.onOotExpandClick.bind(this);
        this.sendChatMessage = this.sendChatMessage.bind(this);
        this.onSettingsClick = this.onSettingsClick.bind(this);
        this.onEffectsClick = this.onEffectsClick.bind(this);
        this.onMessagesClick = this.onMessagesClick.bind(this);
        this.onOutfitCardClick = this.onOutfitCardClick.bind(this);
        this.onPauseClick = this.onPauseClick.bind(this);
        this.setTownsquareComponent = this.setTownsquareComponent.bind(this);
        this.getUpdatedEffectsObject = this.getUpdatedEffectsObject.bind(this);

        this.state = {
            cardToZoom: undefined,
            showEffectsWindows: false,
            effectsObject: undefined,
            showMessages: true,
            lastMessageCount: props.currentGame?.messages?.length || 0,
            newMessages: 0,
            ootExpanded: false
        };
    }

    componentDidMount() {
        this.updateContextMenu(this.props);
        if(this.game && !this.props.user) {
            this.props.navigate('/');
        }
        document.querySelectorAll('.modal-backdrop').forEach(node => node.remove());
    }

    componentDidUpdate(previous: Props) {
        if(previous.currentGame !== this.props.currentGame || previous.user !== this.props.user) {
            this.updateContextMenu(this.props);
        }
        if(previous.currentGame?.messages !== this.props.currentGame?.messages) {
            const count = this.props.currentGame?.messages?.length || 0;
            if(this.state.showMessages) {
                this.setState({lastMessageCount:count,newMessages:0});
            } else {
                this.setState({newMessages:Math.max(0,count - this.state.lastMessageCount)});
            }
        }
        if(previous.user && !this.props.user) {
            this.props.navigate('/');
        }
    }

    getUpdatedEffectsObject(effectsObject?: EffectsObject): EffectsObject | undefined {
        if(!this.game || !effectsObject) {
            return effectsObject;
        }
        const game = this.game;
        if('classType' in effectsObject && effectsObject.classType === 'shootout') {
            return game.shootout || undefined;
        }
        for(const playerName in game.players) {
            const player = game.players[playerName];
            if('classType' in effectsObject && effectsObject.classType === 'player' && player.id === effectsObject.id) {
                return player;
            }
            const allCards = Object.values(player.cardPiles).flat();
            const foundEffectsObject = allCards.find(card => 'uuid' in effectsObject && card.uuid === effectsObject.uuid);
            if(foundEffectsObject) {
                return foundEffectsObject;
            }
        }
        return effectsObject;
    }

    updateContextMenu(props: Props) {
        if(!props.currentGame || !props.user) {
            return;
        }

        const menuOptions: ContextMenuItem[] = [
            { text: 'Leave Game', onClick: this.onLeaveClick }
        ];

        if(props.currentGame && props.currentGame.started) {
            if(props.currentGame.players[props.user.username]) {
                menuOptions.unshift({ text: 'Concede', onClick: this.onConcedeClick });
            }

            const spectators = props.currentGame.spectators.map(spectator => {
                return <li key={ spectator.id }>{ spectator.name }</li>;
            });

            const spectatorPopup = (
                <ul className='spectators-popup absolute-panel'>
                    { spectators }
                </ul>
            );

            menuOptions.unshift({ text: 'Spectators: ' + props.currentGame.spectators.length, popup: spectatorPopup });

            this.setContextMenu(menuOptions);
        } else {
            this.setContextMenu([]);
        }
    }

    setContextMenu(menu: ContextMenuItem[]) {
        if(this.props.setContextMenu) {
            this.props.setContextMenu(menu);
        }
    }

    setTownsquareComponent(tsComponent: TownsquareLocation | null) {
        this.townsquare = tsComponent;
    }

    onConcedeClick() {
        this.props.sendGameMessage('concede');
    }

    isGameActive() {
        const game = this.game;
        const user = this.props.user;
        if(!game || !user) {
            return false;
        }

        if(this.game?.winner) {
            return false;
        }

        let thisPlayer = game.players[user.username];
        if(!thisPlayer) {
            thisPlayer = Object.values(game.players)[0];
        }

        const otherPlayer = Object.values(game.players).find(player => {
            return player.name !== thisPlayer?.name;
        });

        if(!thisPlayer || !otherPlayer) {
            return false;
        }

        if(otherPlayer.disconnected || otherPlayer.left) {
            return false;
        }

        return true;
    }

    onLeaveClick() {
        if(!this.spectating && this.isGameActive()) {
            toastr.confirm('Your game is not finished, are you sure you want to leave?', {
                onOk: () => {
                    this.props.sendGameMessage('leavegame');
                    this.props.closeGameSocket();
                }
            });

            return;
        }

        this.props.sendGameMessage('leavegame');
        this.props.closeGameSocket();
    }

    onMouseOver(object?: HoverObject | null) {
        let effectsObject: EffectsObject | undefined;
        if(object && ('tokens' in object || 'cardPiles' in object || 'playerStats' in object)) {
            effectsObject = object;
        } else if(object && 'uuid' in object && typeof object.uuid === 'string') {
            effectsObject = {classType:'card',uuid:object.uuid};
        }
        this.setState({effectsObject,
            cardToZoom: object && 'code' in object && typeof object.code === 'string' ? object : undefined});
    }

    onMouseOut() {
        this.setState({ cardToZoom: undefined, effectsObject: undefined });
    }

    onCardClick(card: CardView) {
        this.props.stopAbilityTimer();
        this.props.sendGameMessage('cardClicked', card.uuid);
    }

    onOutfitCardClick() {
        this.props.sendGameMessage('outfitCardClicked');
    }

    handleMenuChange(component: MenuOwner, showMenuState: boolean) {
        if(this.componentWithMenu) {
            this.componentWithMenu.setState({ showMenu: false });
        }
        if(showMenuState) {
            this.componentWithMenu = component;
        } else {
            this.componentWithMenu = null;
        }
    }

    handleTownsquareWidth() {
        if(this.townsquare) {
            const widthMy = document.getElementById('mystreet')?.clientWidth || 0;
            const widthOther = document.getElementById('otherstreet')?.clientWidth || 0;
            const width = Math.max(0, Math.max(widthMy, widthOther) - 20);
            if(this.townsquare.state.width !== width) {
                this.townsquare.setState({width});
            }
        }
    }

    handleDrawPopupChange(event: {visible: boolean}) {
        this.props.sendGameMessage('showDrawDeck', event.visible);
    }

    sendChatMessage(message: string) {
        this.props.sendGameMessage('chat', message);
    }

    onDiscardFromDrawHandClick(discardType: string) {
        this.props.sendGameMessage('discardFromDrawHand', discardType);
    }

    onDrawPopupClose() {
        this.props.sendGameMessage('clearDrawHandSelection');
    }

    onShuffleClick() {
        this.props.sendGameMessage('shuffleDeck');
    }

    onDragDrop(card: CardView, source: string, target: string, gameLocation?: {uuid?: string}, targetPlayerName?: string) {
        this.props.sendGameMessage('drop', card.uuid, target, gameLocation?.uuid, targetPlayerName);
    }

    onCommand(button: PromptButton) {
        if(button.command === 'menuButton' && !button.disabled) {
            this.props.sendGameMessage('menuButton', button.arg, button.method, button.promptId);
        }
    }

    onMenuItemClick(card: CardView, menuItem: CardMenuItem) {
        this.props.stopAbilityTimer();
        this.props.sendGameMessage('menuItemClick', card.uuid, menuItem);
    }

    onTimerSettingToggle(...args: GameCommandPayloads['toggleTimerSetting']) {
        this.props.sendGameMessage('toggleTimerSetting', ...args);
    }

    onSettingsClick() {
        $('#settings-modal').modal('show');
    }

    onEffectsClick() {
        this.setState({ showEffectsWindows: !this.state.showEffectsWindows });
    }

    onPauseClick() {
        this.props.sendGameMessage('togglePauseTimer');
    }

    onMessagesClick() {
        const showState = !this.state.showMessages;

        const newState: Pick<State, 'showMessages'> & Partial<State> = {
            showMessages: showState
        };

        if(showState) {
            newState.newMessages = 0;
            newState.lastMessageCount = (this.props.currentGame?.messages?.length || 0);
        }

        this.setState(previous => ({...previous,...newState}));
    }

    onOotExpandClick() {
        this.setState({ ootExpanded: !this.state.ootExpanded });
    }

    defaultPlayerInfo(source?: PlayerView): BoardPlayer {
        return {...placeholderPlayer, ...source, cardPiles: {...placeholderPlayer.cardPiles, ...source?.cardPiles}};
    }

    renderBoard(thisPlayer: BoardPlayer, otherPlayer: BoardPlayer, game: RunningGameState, user: UserDetails) {
        const boardClassName = classNames('board-middle', { 'oot-expanded': this.state.ootExpanded });
        return [
            <div key='board-middle' className={ boardClassName }>
                <div className='player-home-row'>
                    <div className='player-stats-row other-side'>
                        <PlayerStats player={ otherPlayer } sendGameMessage={ this.props.sendGameMessage }
                            onMouseOver={ this.onMouseOver } onMouseOut={ this.onMouseOut }/>
                    </div>
                    <PlayerRow
                        hand={ otherPlayer.cardPiles.hand } isMe={ false }
                        drawHand={ otherPlayer.cardPiles.drawHand }
                        numDrawCards={ otherPlayer.numDrawCards }
                        discardPile={ otherPlayer.cardPiles.discardPile }
                        deadPile={ otherPlayer.cardPiles.deadPile }
                        drawDeck={ otherPlayer.cardPiles.drawDeck }
                        beingPlayed={ otherPlayer.cardPiles.beingPlayed }
                        onCardClick={ this.onCardClick }
                        onMouseOver={ this.onMouseOver }
                        onMouseOut={ this.onMouseOut }
                        onDragDrop={ this.onDragDrop }
                        outOfGamePile={ otherPlayer.cardPiles.outOfGamePile }
                        revealTopCard={ otherPlayer.revealTopCard }
                        spectating={ this.spectating }
                        playerName={ otherPlayer.name }
                        side='top'
                        isSolo={ game.gameType === 'solo' }
                        cardSize={ user.settings.cardSize } />
                </div>
                <StatusPanel
                    otherPlayer={ otherPlayer }
                    thisPlayer={ thisPlayer }
                    currentGame={ game }
                    spectating={ this.spectating }
                    onEffectsClick={ this.onEffectsClick }
                    onMouseOver={ this.onMouseOver }
                    onMouseOut={ this.onMouseOut }
                    onPauseClick={ this.onPauseClick }/>
                <div id='play-area' className='play-area' >
                    <div id='otherstreet' className='player-street other-side'>
                        <PlayerStreet onMouseOver={ this.onMouseOver } onMouseOut={ this.onMouseOut } onClick={ this.onCardClick } onDragDrop={ this.onDragDrop }
                            onMenuItemClick={ this.onMenuItemClick } className='other-side' owner={ otherPlayer } otherPlayer={ otherPlayer }
                            handleMenuChange={ this.handleMenuChange } handleTownsquareWidth={ this.handleTownsquareWidth } thisPlayer={ thisPlayer }/>
                    </div>

                    <div className='townsquare-container'>
                        <GameLocation location={ {uuid:'townsquare', name:'Town Square'} }
                            cardLocation='townsquare' className='townsquare'
                            handleMenuChange={ this.handleMenuChange }
                            onMouseOver={ this.onMouseOver }
                            onMouseOut={ this.onMouseOut }
                            onDragDrop={ this.onDragDrop }
                            onMenuItemClick={ this.onMenuItemClick }
                            onClick={ this.onCardClick }
                            setTownsquareComponent = { this.setTownsquareComponent }
                            otherPlayer={ otherPlayer }
                            thisPlayer={ thisPlayer }/>
                    </div>

                    <div id='mystreet' className='player-street'>
                        <PlayerStreet onMouseOver={ this.onMouseOver } onMouseOut={ this.onMouseOut } onClick={ this.onCardClick } onDragDrop={ this.onDragDrop } className='our-side'
                            handleMenuChange={ this.handleMenuChange } onMenuItemClick={ this.onMenuItemClick } owner={ thisPlayer } otherPlayer={ otherPlayer }
                            handleTownsquareWidth={ this.handleTownsquareWidth } thisPlayer={ thisPlayer }/>
                    </div>

                </div>
                <div className='cliff'>
                    <div className='panel' onClick={ this.onOotExpandClick }>
                        <span className={ 'glyphicon ' + (this.state.ootExpanded ? 'glyphicon-arrow-right' : 'glyphicon-arrow-left') }/>
                    </div>
                </div>
                <div className='out-of-town-area'>
                    <div className='out-of-town' >
                        <OutOfTown onMouseOver={ this.onMouseOver } onMouseOut={ this.onMouseOut } onClick={ this.onCardClick } onMenuItemClick={ this.onMenuItemClick }
                            handleMenuChange={ this.handleMenuChange } className={ 'other-side' } owner={ otherPlayer } otherPlayer={ otherPlayer } thisPlayer={ thisPlayer }/>
                    </div>

                    <div className='out-of-town' >
                        <OutOfTown onMouseOver={ this.onMouseOver } onMouseOut={ this.onMouseOut } onClick={ this.onCardClick } onMenuItemClick={ this.onMenuItemClick }
                            handleMenuChange={ this.handleMenuChange } className={ 'our-side' } owner={ thisPlayer } otherPlayer={ otherPlayer } thisPlayer={ thisPlayer }/>
                    </div>
                </div>
                <div className='player-home-row our-side'>
                    <div className='player-stats-row'>
                        <PlayerStats sendGameMessage={ this.props.sendGameMessage } player={ thisPlayer } showControls={ !this.spectating } onSettingsClick={ this.onSettingsClick }
                            onEffectsClick={ this.onEffectsClick }
                            onMouseOver={ this.onMouseOver } onMouseOut={ this.onMouseOut }/>
                    </div>
                    <PlayerRow isMe={ !this.spectating }
                        hand={ thisPlayer.cardPiles.hand }
                        drawHand={ thisPlayer.cardPiles.drawHand }
                        onCardClick={ this.onCardClick }
                        onMouseOver={ this.onMouseOver }
                        onMouseOut={ this.onMouseOut }
                        numDrawCards={ thisPlayer.numDrawCards }
                        onDiscardSelectedClick={ this.onDiscardFromDrawHandClick }
                        onDrawPopupChange={ this.handleDrawPopupChange }
                        onShuffleClick={ this.onShuffleClick }
                        onDrawPopupClose={ this.onDrawPopupClose }
                        outOfGamePile={ thisPlayer.cardPiles.outOfGamePile }
                        drawDeck={ thisPlayer.cardPiles.drawDeck }
                        onDragDrop={ this.onDragDrop }
                        discardPile={ thisPlayer.cardPiles.discardPile }
                        deadPile={ thisPlayer.cardPiles.deadPile }
                        beingPlayed={ thisPlayer.cardPiles.beingPlayed }
                        revealTopCard={ thisPlayer.revealTopCard }
                        showDeck={ thisPlayer.showDeck }
                        spectating={ this.spectating }
                        handleMenuChange={ this.handleMenuChange }
                        onMenuItemClick={ this.onMenuItemClick }
                        cardSize={ user.settings.cardSize }
                        popupStayOpen={ thisPlayer.popupStayOpen }
                        playerName={ thisPlayer.name }
                        isSolo={ game.gameType === 'solo' }
                        side='bottom' />
                </div>
            </div>
        ];
    }

    render() {
        const game = this.game;
        const user = this.props.user;
        if(!game || !this.props.cards) {
            return <div>Waiting for server...</div>;
        }

        if(!user) {
            return <div>You are not logged in, redirecting...</div>;
        }

        let wirePlayer = game.players[user.username];
        if(!wirePlayer) {
            wirePlayer = Object.values(game.players)[0];
        }

        if(!wirePlayer) {
            return <div>Waiting for game to have players or close...</div>;
        }

        const wireOpponent = Object.values(game.players).find(player => {
            return player.name !== wirePlayer.name;
        });

        // Default any missing information
        const thisPlayer = this.defaultPlayerInfo(wirePlayer);
        const otherPlayer = this.defaultPlayerInfo(wireOpponent);
        // Additional settings for the player
        thisPlayer.showBgTexture = user.settings.showBgTexture;

        const effectsObject = this.getUpdatedEffectsObject(this.state.effectsObject);

        const boardClass = classNames('game-board', {
            'select-cursor': thisPlayer && thisPlayer.selectCard
        });

        return (
            <div className={ boardClass }>
                <GameConfigurationModal
                    id='settings-modal'
                    onTimerSettingToggle={ this.onTimerSettingToggle.bind(this) }
                    timerSettings={ thisPlayer.timerSettings || {} }
                    user={ user }
                />
                <div className='main-window'>
                    { this.renderBoard(thisPlayer, otherPlayer, game, user) }
                    <div className='inset-pane'>
                        <ActivePlayerPrompt
                            cards={ this.props.cards }
                            buttons={ thisPlayer.buttons }
                            controls={ thisPlayer.controls }
                            promptText={ thisPlayer.menuTitle }
                            promptTitle={ thisPlayer.promptTitle }
                            promptInfo={ thisPlayer.promptInfo }
                            onButtonClick={ this.onCommand }
                            onMouseOver={ this.onMouseOver }
                            onMouseOut={ this.onMouseOut }
                            phase={ thisPlayer.phase }
                            timerLimit={ this.props.timerLimit ?? undefined }
                            timerStartTime={ this.props.timerStartTime ?? undefined }
                            stopAbilityTimer={ this.props.stopAbilityTimer } />
                    </div>
                    <CardZoom imageUrl={ this.state.cardToZoom ? '/img/cards/' + this.state.cardToZoom.code + '.jpg' : '' }
                        orientation='vertical'
                        show={ !!this.state.cardToZoom } cardName={ this.state.cardToZoom ? this.state.cardToZoom.title : null }
                        card={ this.state.cardToZoom?.code ? this.props.cards[this.state.cardToZoom.code] : null } />
                    { this.state.showMessages && <div className='right-side'>
                        <div className='effects'>
                            <EffectsPanel show={ this.state.showEffectsWindows } onEffectsClick={ this.onEffectsClick }
                                effectsObject={ effectsObject } updateEffectsObject={ this.getUpdatedEffectsObject }/>
                        </div>
                        <div className='gamechat'>
                            <GameChat key='gamechat'
                                messages={ game.messages }
                                onCardMouseOut={ this.onMouseOut }
                                onCardMouseOver={ this.onMouseOver }
                                onSendChat={ this.sendChatMessage }
                            />
                        </div>
                    </div>
                    }
                    <div className='chat-status' onClick={ this.onMessagesClick }>
                        <button className='btn btn-transparent'>
                            <span className='glyphicon glyphicon-envelope' />
                            <span className='chat-badge badge progress-bar-danger'>{ this.state.newMessages || null }</span>
                        </button>
                    </div>
                </div>
            </div >);
    }
}

function mapStateToProps(state: RootState) {
    return {
        cards: state.cards.cards,
        currentGame: state.lobby.currentGame,
        packs: state.cards.packs,
        restrictedList: state.cards.restrictedList,
        socket: state.lobby.socket,
        timerLimit: state.prompt.timerLimit,
        timerStartTime: state.prompt.timerStartTime,
        user: state.account.user
    };
}

export default connect(mapStateToProps, actions)(GameBoard);
