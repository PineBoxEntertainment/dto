import type { CardView } from '../../contracts/game';
import type { PileProps } from './types';
interface Props extends PileProps {beingPlayed?: CardView[]; deadPile?: CardView[]; discardPile?: CardView[]; drawDeck?: CardView[]; drawHand?: CardView[]; hand?: CardView[]; outOfGamePile?: CardView[]; isSolo?: boolean; numDrawCards?: number; onDrawPopupChange?: PileProps['onPopupChange']; onDrawPopupClose?: () => void}
import React from 'react';

import CardPile from './CardPile';
import SquishableCardPanel from './SquishableCardPanel';
import DrawDeck from './DrawDeck';
import Droppable from './Droppable';
import DrawHandPanel from './DrawHandPanel';
import DiscardPile from './DiscardPile';

class PlayerRow extends React.Component<Props> {
    getOutOfGamePile() {
        const pile = this.props.outOfGamePile || [];

        if(pile.length === 0) {
            return;
        }

        const outOfGamePile = (<CardPile
            cards={ pile }
            className='additional-cards'
            handleMenuChange={ this.props.handleMenuChange }
            onCardClick={ this.props.onCardClick }
            onDragDrop={ this.props.onDragDrop }
            onMenuItemClick={ this.props.onMenuItemClick }
            onMouseOut={ this.props.onMouseOut }
            onMouseOver={ this.props.onMouseOver }
            popupLocation={ this.props.side }
            source='out of game'
            title='Out of Game'
            size={ this.props.cardSize } />);

        if(this.props.isMe) {
            return (<Droppable onDragDrop={ this.props.onDragDrop } source='out of game'>
                { outOfGamePile }
            </Droppable>);
        }

        return outOfGamePile;
    }

    renderDroppablePile(source: string, child: React.ReactNode) {
        if(!this.props.isMe && !this.props.isSolo) {
            return <div style={ { display: 'inline-block', position: 'relative' } }>{ child }</div>;
        }
        return <Droppable onDragDrop={ this.props.onDragDrop } source={ source } playerName={ this.props.playerName }>{ child }</Droppable>;
    }

    render() {
        const defaultProps = {
            onCardClick: this.props.onCardClick,
            onMouseOut: this.props.onMouseOut,
            onMouseOver: this.props.onMouseOver,
            playerName: this.props.playerName
        };
        const popupProps = {
            onDragDrop: this.props.onDragDrop,
            popupLocation: this.props.side,
            popupStayOpen: this.props.popupStayOpen,
            size: this.props.cardSize
        };
        const cardPileProps = Object.assign(popupProps, defaultProps);

        const hand = (<SquishableCardPanel
            cards={ this.props.hand }
            className='panel hand'
            groupVisibleCards
            maxCards={ 5 }
            handleMenuChange={ this.props.handleMenuChange }
            onMenuItemClick={ this.props.onMenuItemClick }
            disablePopup
            source='hand'
            title='Hand'
            cardSize={ this.props.cardSize }
            { ...defaultProps } />);
        const drawHand = (<DrawHandPanel
            cards={ this.props.drawHand }
            className='panel hand'
            groupVisibleCards
            isMe={ this.props.isMe }
            maxCards={ 5 }
            onDiscardSelectedClick={ this.props.onDiscardSelectedClick }
            onMenuItemClick={ this.props.onMenuItemClick }
            onPopupClose={ this.props.onDrawPopupClose }
            source='draw hand'
            title='Draw Hand'
            cardSize={ this.props.cardSize }
            { ...cardPileProps } />);
        const drawDeck = (<DrawDeck
            cardCount={ this.props.numDrawCards }
            cards={ this.props.drawDeck }
            isMe={ this.props.isMe }
            handleMenuChange={ this.props.handleMenuChange }
            onPopupChange={ this.props.onDrawPopupChange }
            onShuffleClick={ this.props.onShuffleClick }
            showDeck={ this.props.showDeck }
            spectating={ this.props.spectating }
            { ...cardPileProps } />);
        const discardPile = <DiscardPile cards={ this.props.discardPile } { ...cardPileProps } />;
        const deadPile = (<CardPile className='dead' title='Boot Hill' source='dead pile' cards={ this.props.deadPile }
            orientation='booted'
            { ...cardPileProps } />);
        const beingPlayed = (<CardPile className='beingPlayed' title='Played/ Pulled' source='being played' cards={ this.props.beingPlayed }
            { ...cardPileProps } />);
        // <HandRank onMouseOver={this.props.onMouseOver} onMouseOut={this.props.onMouseOut} handrank={this.props.handrank} />
        return (
            <div className='player-home-row-container'>
                { this.renderDroppablePile('hand', hand) }
                { this.renderDroppablePile('draw deck', drawDeck) }
                { this.renderDroppablePile('discard pile', discardPile) }
                { this.renderDroppablePile('dead pile', deadPile) }
                { this.renderDroppablePile('being played', beingPlayed) }
                { this.renderDroppablePile('draw hand', drawHand) }

                { this.getOutOfGamePile() }
            </div>
        );
    }
}

export default PlayerRow;
