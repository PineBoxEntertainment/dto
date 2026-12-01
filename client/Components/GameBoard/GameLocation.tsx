import type { CardView, TownSquareState } from '../../contracts/game';
import type { CardCallbacks, BoardPlayer, SendGameMessage } from './types';
import { connect } from '../../ReduxActions/connect';
export interface LocationProps extends CardCallbacks {location: CardView | TownSquareState | {uuid?: string; name?: string; code?: never; facedown?: boolean; type_code?: never}; className?: string; source?: string; side?: string; style?: React.CSSProperties; thisPlayer?: BoardPlayer; otherPlayer?: BoardPlayer; spectating?: boolean; isOutOfTown?: boolean; hasLeftDeed?: boolean; hasRightDeed?: boolean; order?: number | null; setTownsquareComponent?: (component: GameLocation | null) => void; onClick?: (card: CardView) => void; cardLocation?: string}
type Props = LocationProps & {sendGameMessage: SendGameMessage};
interface State {width: string | number}
import React from 'react';

import Card from './Card';
import Droppable from './Droppable';
import TownSquareStatus from './TownSquareStatus';

import * as actions from '../../actions';

export class GameLocation extends React.Component<Props, State> {
    constructor(props: Props) {
        super(props);

        this.onMouseOut = this.onMouseOut.bind(this);
        this.onMouseOver = this.onMouseOver.bind(this);
        this.onCardClick = this.onCardClick.bind(this);
        this.onDragDrop = this.onDragDrop.bind(this);

        this.state = {
            width: '100%'
        };
    }

    componentDidMount() {
        if(this.props.className === 'townsquare') {
            this.props.setTownsquareComponent?.(this);
        }
    }

    componentWillUnmount() {
        this.props.setTownsquareComponent?.(null);
    }

    // TODO M2 remove
    onCardClick(card: CardView) {
        this.props.sendGameMessage('cardClicked', card.uuid);
    }

    onMouseOut() {
        if(this.props.onMouseOut) {
            this.props.onMouseOut();
        }
    }

    onMouseOver(card: CardView) {
        if(this.props.onMouseOver) {
            this.props.onMouseOver(card);
        }
    }

    onDragDrop(card: CardView, source: string, target: string) {
        let gameLocation = this.props.location.uuid;
        if(this.isStreetSide()) {
            gameLocation = this.props.source;
        }
        this.props.sendGameMessage('drop', card.uuid, target, gameLocation);
    }

    isStreetSide() {
        return this.props.source === 'street-right' || this.props.source === 'street-left';
    }

    cardsHereByPlayer(player?: BoardPlayer) {
        if(!player || this.isStreetSide()) {
            return <div className='card-row'/>;
        }

        const cardRow = player.cardPiles.cardsInPlay.map((card) => {
            if(card.gamelocation === this.props.location.uuid && card.type_code === 'dude') {
                return (<Card
                    key={ card.uuid }
                    source='play area'
                    card={ card }
                    disableMouseOver={ card.facedown && !card.code }
                    handleMenuChange={ this.props.handleMenuChange }
                    onMenuItemClick={ this.props.onMenuItemClick }
                    onMouseOver={ this.onMouseOver }
                    onMouseOut={ this.onMouseOut }
                    onClick={ this.props.onClick }
                    onDragDrop={ this.onDragDrop }
                    isOpponent={ this.props.otherPlayer === player }
                    side={ this.props.side }
                />);
            }
        });

        return <div className='card-row'>{ cardRow }</div>;
    }

    getImageLocation(imageClass: string) {
        if(!this.props.location.uuid || this.props.location.uuid === 'townsquare') {
            return <div/>;
        }
        return (<img className={ imageClass } src={ '/img/' + (this.props.location.uuid + '.jpg') } />);
    }

    getCardLocation(card: CardView) {
        return (
            <Card key={ card.uuid } source='play area' card={ card } disableMouseOver={ card.facedown && !card.code } onMenuItemClick={ this.props.onMenuItemClick }
                handleMenuChange={ this.props.handleMenuChange } onMouseOver={ this.onMouseOver } onMouseOut={ this.onMouseOut } onClick={ this.props.onClick }
                onDragDrop={ this.onDragDrop }/>
        );
    }

    getLocation(isCard: boolean) {
        if('controllable' in this.props.location) {
            const square = this.props.location;
            return <div className='townsquare-content'>
                <TownSquareStatus square={ square } />
                { square.attachments.length > 0 && <div className='townsquare-attachments' aria-label='Town Square attachments'>
                    { square.attachments.map(card => this.getCardLocation(card)) }
                </div> }
            </div>;
        }
        let locationClass = 'location';
        const imageClass = 'location-image';
        let frameClass = 'location-frame';

        if(!this.props.location || this.isStreetSide()) {
            return <div />;
        }

        if(this.props.className) {
            locationClass += ' ' + this.props.className;
        }

        if(isCard) {
            frameClass += ' ' + this.props.location.type_code;
        }

        return (
            <div className={ frameClass } >
                <div className={ locationClass } >
                    { 'tokens' in this.props.location ? this.getCardLocation(this.props.location) : this.getImageLocation(imageClass) }
                </div>
            </div>);
    }

    render() {

        let className;

        if(this.props.className === 'townsquare') {
            className = 'townsquare-wrapper';
            const square = this.props.location;
            if('controllable' in square && square.controller) {
                const relation = this.props.spectating ? 'neutral' : square.controller.id === this.props.thisPlayer?.id ? 'friendly' : 'opposing';
                className += ` townsquare-controlled-${relation}`;
            }
        } else {
            className = 'location-wrapper';
        }
        const style: React.CSSProperties = {...this.props.style};
        style.width = this.state.width;
        const cardRegEx = /\d{5}/;
        const isCard = 'code' in this.props.location && cardRegEx.test(this.props.location.code || '') ||
            'facedown' in this.props.location && !!this.props.location.facedown;
        const showBgTexture = this.props.thisPlayer && this.props.thisPlayer.showBgTexture;
        if(!showBgTexture) {
            style.backgroundColor = 'rgba(0, 0, 0, 0.3)';
        }

        return (
            <Droppable onDragDrop={ this.onDragDrop } source='play area' location={ this.props.location }>
                { isCard && !this.props.isOutOfTown && showBgTexture &&
                    <div className={ 'sidewalk ' + this.props.side }>
                        <img className={ this.props.order === 0 ? 'outfit' : '' } src='img/arrow_move.png'/>
                    </div>
                }
                { this.props.hasLeftDeed && showBgTexture &&
                    <div className={ 'sidewalk horizontal street-left' }>
                        <img src='img/arrow_move.png'/>
                    </div>
                }
                { this.props.hasRightDeed && showBgTexture &&
                    <div className={ 'sidewalk horizontal street-right' }>
                        <img src='img/arrow_move.png'/>
                    </div>
                }
                { this.props.className !== 'townsquare' && !this.props.isOutOfTown && showBgTexture &&
                    <div className='deed-bg'>
                        <div className='bg-left'/>
                        <div className='bg-middle'/>
                        <div className='bg-right'/>
                    </div>
                }
                { this.props.className === 'townsquare' && showBgTexture &&
                    <div className='townsquare-bg' style={ style }/>
                }
                <div className={ className } style={ style }>
                    { this.cardsHereByPlayer(this.props.otherPlayer) }
                    { this.getLocation(isCard) }
                    { this.cardsHereByPlayer(this.props.thisPlayer) }
                </div>
            </Droppable>
        );

    }
}

export default connect<object, typeof actions, LocationProps>(() => ({}), actions)(GameLocation);
