import type { PileProps as Props, PopupItem } from './types';
import React from 'react';

import CardPile from './CardPile';
import Droppable from './Droppable';
import CardFilter from './CardFilter';
class DrawDeck extends CardFilter {
    constructor(props: Props) {
        super(props);

        this.handleShowDeckClick = this.handleShowDeckClick.bind(this);
        this.handleShuffleClick = this.handleShuffleClick.bind(this);
        this.handlePopupChange = this.handlePopupChange.bind(this);
    }

    handleShowDeckClick() {
        if(this.props.onPopupChange) {
            this.props.onPopupChange({ visible: true });
        }
    }

    handleShuffleClick() {
        if(this.props.onShuffleClick) {
            this.props.onShuffleClick();
        }
    }

    handlePopupChange(event: {visible: boolean}) {
        if(this.props.onPopupChange && !event.visible) {
            this.props.onPopupChange({ visible: false });
        }
    }

    renderDroppablePile(source: string, child: React.ReactNode) {
        return this.props.isMe ? <Droppable onDragDrop={ this.props.onDragDrop } source={ source } playerName={ this.props.playerName }>{ child }</Droppable> : child;
    }

    render() {
        const drawDeckPopupMenu: PopupItem[] = [];

        if(this.props.isMe) {
            drawDeckPopupMenu.push({ text: 'Close & Shuffle', icon: 'random', handler: this.handleShuffleClick, close: true });
        }
        this.addFilterButtons(drawDeckPopupMenu);

        const drawDeckMenu = [
            { text: 'Show', handler: this.handleShowDeckClick, showPopup: true },
            { text: 'Shuffle', handler: this.handleShuffleClick}
        ];

        const hasVisibleCards = !!this.props.cards && this.props.cards.some(card => !card.facedown);

        return (<CardPile className='draw'
            cardCount={ this.props.cardCount }
            cards={ this.props.cards }
            filter={ this.state.filter }
            isKeywordFilter={ this.state.isKeywordFilter }
            disablePopup={ !hasVisibleCards && (this.props.spectating || !this.props.isMe) }
            showIfVisible
            handleMenuChange={ this.props.handleMenuChange }
            hiddenTopCard={ !this.props.revealTopCard }
            playerName={ this.props.playerName }
            onCardClick={ this.props.onCardClick }
            onDragDrop={ this.props.onDragDrop }
            onMouseOut={ this.props.onMouseOut }
            onMouseOver={ this.props.onMouseOver }
            onPopupChange={ this.handlePopupChange }
            popupLocation={ this.props.popupLocation }
            popupMenu={ drawDeckPopupMenu }
            menu={ drawDeckMenu }
            size={ this.props.size }
            source='draw deck'
            title='Draw' />);
    }
}

export default DrawDeck;
