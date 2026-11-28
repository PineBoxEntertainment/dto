interface Props { game: import('../../contracts/game').GameSummary; isAdmin?: boolean; onJoinGame?: () => void; onWatchGame?: () => void; onRemoveGame?: () => void; showJoinButton?: boolean; showWatchButton?: boolean }
import React from 'react';
import classNames from 'classnames';
import moment from 'moment';

import GamePlayer from './GamePlayer';
import { createGameTitle } from './GameHelper';

function Game(props: Props) {
    const game = props.game;

    const getPlayers = function(game: Props['game']) {
        let firstPlayer = true;
        const players = Object.values(game.players).map(player => {
            const row = <GamePlayer key={ player.name } player={ player } firstPlayer={ firstPlayer } />;

            firstPlayer = false;

            return row;
        });

        if(players.length === 1) {
            if(props.showJoinButton) {
                players.push(
                    <div key={ 'other-player' } className={ 'game-player-row other-player' }>
                        <div className='game-outfit-row other-player'>
                            <button className='btn btn-primary gamelist-button img-responsive' onClick={ props.onJoinGame }>Join</button>
                        </div>
                    </div>);
            } else {
                players.push(<div key={ 'other-player' } className='game-outfit-row other-player' />);
            }
        }

        return players;
    };

    const players = getPlayers(game);

    const rowClass = classNames('game-row', {
        [game.node || '']: !!game.node && props.isAdmin
    });

    let timeDifference = moment().diff(moment(game.createdAt));
    if(timeDifference < 0) {
        timeDifference = 0;
    }

    const formattedTime = moment.utc(timeDifference).format('HH:mm');

    const title = createGameTitle(game.name, game.event?.name, game.restrictedList?.cardSet);

    return (<div key={ game.id }>
        <hr />
        <div className={ rowClass }>
            <div className={ `game-header-row ${game.gameType}` }>
                <span className='game-type'>
                    ({ game.gameType })
                </span>
                <span className='game-title'>
                    <b>{ title }</b>
                </span>
                <span className='game-time'>{ `[${formattedTime}]` }</span>
                <span className='game-icons'>
                    { game.showHand && <img src='/img/ShowHandIcon.png' className='game-list-icon' alt='Show hands to spectators' /> }
                    { game.needsPassword && <span className='password-game glyphicon glyphicon-lock' /> }
                    { game.useGameTimeLimit && <img src='/img/Timelimit.png' className='game-list-icon' alt='Time limit used' /> }
                </span>
            </div>
            <div className='game-middle-row'>
                { players }
            </div>
            <div className='game-row-buttons'>
                { props.showWatchButton &&
                    <button className='btn btn-primary gamelist-lower-button' onClick={ props.onWatchGame }>Watch</button> }
                { props.isAdmin && <button className='btn btn-primary gamelist-lower-button' onClick={ props.onRemoveGame }>Remove</button> }
            </div>
        </div>
    </div>);

}

export default Game;
