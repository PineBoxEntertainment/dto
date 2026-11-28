import type { PileProps as Props, PopupItem } from './types';
import type { CardView } from '../../contracts/game';
import { isVisibleCard } from '../../contracts/game';
interface State {showPopup: boolean; showMenu: boolean}
import React from 'react';
import classNames from 'classnames';

import Card from './Card';
import MovablePanel from './MovablePanel';
import Droppable from './Droppable';
import CardTiledList from './CardTiledList';

class SquishableCardPanel extends React.Component<Props, State> {
    static defaultProps = {popupLocation: 'bottom' as const, orientation: 'vertical' as const};
    constructor(props: Props) {
        super(props);

        this.state = {
            showPopup: !!props.cards && props.cards.some(card => card.selectable),
            showMenu: false
        };

        this.onPanelClick = this.onPanelClick.bind(this);
        this.onCardClick = this.onCardClick.bind(this);
        this.onCloseClick = this.onCloseClick.bind(this);
    }

    componentDidUpdate(previous: Props) {
        if(previous.cards === this.props.cards && previous.popupStayOpen === this.props.popupStayOpen && previous.showIfVisible === this.props.showIfVisible) {
            return;
        }
        const props = this.props;
        const hasNewSelectableCard = props.cards && props.cards.some(card => card.selectable);
        const didHaveSelectableCard = previous.cards && previous.cards.some(card => card.selectable);

        if(!didHaveSelectableCard && hasNewSelectableCard) {
            this.updatePopupVisibility(true);
        } else if(!props.popupStayOpen && didHaveSelectableCard && !hasNewSelectableCard) {
            this.updatePopupVisibility(false);
        }
    }

    onCardClick(card: CardView) {
        if(this.props.disablePopup || this.state.showPopup) {
            if(this.props.onCardClick) {
                this.props.onCardClick(card);
            }
            return;
        }

        this.togglePopup();
    }

    onCloseClick(event: React.MouseEvent) {
        event.preventDefault();
        event.stopPropagation();

        this.togglePopup();
        if(this.props.onPopupClose) {
            this.props.onPopupClose();
        }
    }

    onPopupMenuItemClick(menuItem: PopupItem) {
        if(menuItem.handler) {
            menuItem.handler();
        }
    }

    onPanelClick(event: React.MouseEvent) {
        event.preventDefault();
        this.togglePopup();
    }

    togglePopup() {
        this.updatePopupVisibility(!this.state.showPopup && !!this.props.cards?.length);
    }

    updatePopupVisibility(value: boolean) {
        this.setState({ showPopup: value });
    }

    getPopup() {
        let cardList: React.ReactNode[] = [];

        const listProps = {
            onCardClick: this.onCardClick.bind(this),
            onCardMouseOut: this.props.onMouseOut,
            onCardMouseOver: this.props.onMouseOver,
            size: this.props.popupCardSize,
            source: this.props.source || 'hand'
        };

        if(this.props.cards && (this.props.cards || []).some(card => (isVisibleCard(card) ? card.group : undefined))) {
            const cardGroup = this.props.cards.reduce((grouping, card) => {
                const key = isVisibleCard(card) ? card.group || '' : '';
                (grouping[key] ||= []).push(card);

                return grouping;
            }, {} as Record<string, CardView[]>);
            const sortedKeys = Object.keys(cardGroup).sort();
            for(const key of sortedKeys) {
                cardList.push(
                    <CardTiledList cards={ cardGroup[key] } key={ key } title={ key } { ...listProps } />
                );
            }
        } else {
            cardList = [<CardTiledList key='all' cards={ this.props.cards } { ...listProps } />];
        }

        if(this.props.disablePopup || !this.state.showPopup) {
            return null;
        }

        const popupClass = classNames('panel', {
            'our-side': this.props.popupLocation === 'bottom'
        });

        const innerClass = classNames('inner', this.props.cardSize);

        let linkIndex = 0;

        const popupMenu = this.props.popupMenu && (
            <div className='card-pile-buttons'>
                { this.props.popupMenu.map(menuItem => {
                    if(!menuItem.disabled) {
                        return (
                            <a className='btn btn-default' key={ linkIndex++ } onClick={ () => this.onPopupMenuItemClick(menuItem) }>
                                { menuItem.icon && <span className={ `glyphicon glyphicon-${menuItem.icon}` }/> }
                                { ' ' }
                                { menuItem.text }
                            </a>);
                    }
                }) }
            </div>
        );

        const popup = (
            <MovablePanel title={ this.props.title } name={ this.props.source || 'hand' } onCloseClick={ this.onCloseClick } side={ this.props.popupLocation }>
                <Droppable onDragDrop={ this.props.onDragDrop } source={ this.props.source || 'hand' } playerName={ this.props.playerName }>
                    <div className={ popupClass } onClick={ event => event.stopPropagation() }>
                        { popupMenu }
                        <div className={ innerClass }>
                            { cardList }
                        </div>
                    </div>
                </Droppable>
            </MovablePanel>
        );

        return popup;
    }

    getCards(needsSquish: boolean) {
        const overallDimensions = this.getOverallDimensions();
        const dimensions = this.getCardDimensions();

        let cards = this.props.cards || [];
        let cardIndex = 0;
        const handLength = cards ? cards.length : 0;
        const cardWidth = dimensions.width;

        const requiredWidth = handLength * cardWidth;
        const overflow = requiredWidth - overallDimensions.width;
        const offset = overflow / (handLength - 1);

        if(this.props.groupVisibleCards && this.hasMixOfVisibleCards()) {
            cards = [...(this.props.cards || [])].sort((a, b) => a.facedown && !b.facedown ? -1 : 1);
        }

        const hand = cards.map(card => {
            const left = (cardWidth - offset) * cardIndex++;

            let style = {};
            if(needsSquish) {
                style = {
                    left: left + 'px'
                };
            }

            return (<Card key={ card.uuid }
                card={ card }
                disableMouseOver={ !card.code }
                handleMenuChange={ this.props.handleMenuChange }
                onClick={ this.onCardClick }
                onMouseOver={ this.props.onMouseOver }
                onMouseOut={ this.props.onMouseOut }
                onMenuItemClick={ this.props.onMenuItemClick }
                size={ this.props.cardSize }
                style={ style }
                source={ this.props.source || 'hand' } />);
        });

        return hand;
    }

    hasMixOfVisibleCards() {
        return (this.props.cards || []).some(card => !!card.code) && (this.props.cards || []).some(card => !card.code);
    }

    getCardDimensions() {
        const multiplier = this.getCardSizeMultiplier();
        return {
            width: 65 * multiplier,
            height: 91 * multiplier
        };
    }

    getCardSizeMultiplier() {
        switch(this.props.cardSize) {
            case 'small':
                return 0.8;
            case 'large':
                return 1.4;
            case 'x-large':
                return 2;
        }

        return 1;
    }

    getOverallDimensions() {
        const cardDimensions = this.getCardDimensions();
        return {
            width: (cardDimensions.width + 5) * (this.props.maxCards ?? 5),
            height: cardDimensions.height
        };
    }

    render() {
        const dimensions = this.getOverallDimensions();
        const maxCards = this.props.maxCards ?? 5;
        const needsSquish = this.props.cards && this.props.cards.length > maxCards;
        const cards = this.getCards(!!needsSquish);

        const className = classNames('squishable-card-panel', this.props.className, {
            [this.props.cardSize || 'normal']: this.props.cardSize !== 'normal',
            'squish': needsSquish
        });

        const style = {
            width: dimensions.width + 'px',
            height: dimensions.height + 'px'
        };

        return (
            <div className={ className } style={ style } onClick= { this.onPanelClick }>
                { this.props.title &&
                    <div className='panel-header'>
                        { `${this.props.title} (${cards.length})` }
                    </div>
                }
                { cards }
                { this.getPopup() }
            </div>
        );
    }
}

export default SquishableCardPanel;
