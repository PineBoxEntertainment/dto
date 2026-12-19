import type { PileProps as Props, PopupItem } from './types';
import type { CardView } from '../../contracts/game';
import { isVisibleCard } from '../../contracts/game';
interface State {showPopup: boolean; showMenu: boolean}
import React from 'react';
import classNames from 'classnames';

import Card from './Card';
import CardTiledList from './CardTiledList';
import Droppable from './Droppable';
import MovablePanel from './MovablePanel';
import KeywordLookup from './KeywordLookup';

class CardPile extends React.Component<Props, State> {
    static defaultProps = {popupLocation: 'bottom' as const, orientation: 'vertical' as const};
    constructor(props: Props) {
        super(props);

        this.state = {
            showPopup: (!!props.cards && props.cards.some(card => card.selectable)) ||
                (!!this.props.showIfVisible && !!props.cards && props.cards.some(card => !card.facedown)),
            showMenu: false
        };

        this.onCollectionClick = this.onCollectionClick.bind(this);
        this.onTopCardClick = this.onTopCardClick.bind(this);
        this.onCloseClick = this.onCloseClick.bind(this);
    }

    componentDidUpdate(previous: Props) {
        if(previous.cards === this.props.cards && previous.popupStayOpen === this.props.popupStayOpen && previous.showIfVisible === this.props.showIfVisible) {
            return;
        }
        const props = this.props;
        const hasNewSelectableCard = props.cards && props.cards.some(card => card.selectable);
        const didHaveSelectableCard = previous.cards && previous.cards.some(card => card.selectable);
        const hasNewVisibleCard = props.cards && props.cards.some(card => !card.facedown);
        const didHaveVisibleCard = previous.cards && previous.cards.some(card => !card.facedown);

        if((!didHaveSelectableCard && hasNewSelectableCard) ||
            (!!this.props.showIfVisible && !didHaveVisibleCard && hasNewVisibleCard)) {
            this.updatePopupVisibility(true);
        } else if((didHaveSelectableCard && !hasNewSelectableCard) ||
            (this.props.showIfVisible === false || (didHaveVisibleCard && !hasNewVisibleCard))) {
            this.updatePopupVisibility(false);
        }
    }

    togglePopup() {
        this.updatePopupVisibility(!this.state.showPopup);
    }

    updatePopupVisibility(value: boolean) {
        this.setState({ showPopup: value });

        if(this.props.onPopupChange) {
            this.props.onPopupChange({ source: this.props.source || 'hand', visible: value });
        }
    }

    onCollectionClick(event: React.MouseEvent) {
        event.preventDefault();

        if(this.props.menu) {
            const currentShowMenu = !this.state.showMenu;
            this.setState({ showMenu: currentShowMenu });
            if(this.props.handleMenuChange) {
                this.props.handleMenuChange(this, currentShowMenu);
            }
            return;
        }

        if(!this.props.disablePopup) {
            this.togglePopup();
        }
    }

    onMenuItemClick(menuItem: PopupItem) {
        if(menuItem.showPopup) {
            this.togglePopup();
        }

        if(menuItem.handler) {
            menuItem.handler();
        }
    }

    onCloseClick(event: React.MouseEvent) {
        event.preventDefault();
        event.stopPropagation();

        this.togglePopup();
    }

    onPopupMenuItemClick(menuItem: PopupItem) {
        if(menuItem.handler) {
            menuItem.handler();
        }

        if(menuItem.close) {
            this.togglePopup();
        }
    }

    onTopCardClick() {
        if(this.props.menu) {
            const currentShowMenu = !this.state.showMenu;
            this.setState({ showMenu: currentShowMenu });
            if(this.props.handleMenuChange) {
                this.props.handleMenuChange(this, currentShowMenu);
            }
            if(currentShowMenu && this.props.cards && (this.props.cards || []).some(card => !card.facedown)) {
                this.updatePopupVisibility(true);
            }
            return;
        }

        if(this.props.disablePopup || this.isTopCardSelectable) {
            if(this.props.onCardClick && this.props.topCard) {
                this.props.onCardClick(this.props.topCard);
            }

            return;
        }

        this.togglePopup();
    }

    get isTopCardSelectable() {
        if(!this.props.topCard) {
            return false;
        }

        return this.props.topCard.selectable && (!this.props.cards || this.props.cards.every(card => card.unselectable));
    }

    onCardClick(card: CardView) {
        if(this.props.closeOnClick) {
            this.updatePopupVisibility(false);
        }

        if(this.props.onCardClick) {
            this.props.onCardClick(card);
        }
    }

    getPopup() {
        let cardList: React.ReactNode[] = [];

        const listProps = {
            disableMouseOver: this.props.disableMouseOver,
            filter: this.props.filter,
            onCardClick: this.onCardClick.bind(this),
            onCardMouseOut: this.props.onMouseOut,
            onCardMouseOver: this.props.onMouseOver,
            onTouchMove: this.props.onTouchMove,
            size: this.props.size,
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

        const innerClass = classNames('inner', this.props.size);
        let linkIndex = 0;

        const popupMenu = this.props.popupMenu && (
            <div>
                <div className='card-pile-buttons'>
                    { this.props.popupMenu.filter(menuItem => !menuItem.isKeywordFilter).map(menuItem => {
                        let className = 'btn btn-default';
                        if(menuItem.filterProperty === 'keywords' && this.props.isKeywordFilter) {
                            className = className + ' btn-keyword-on';
                        }
                        if(menuItem.filterProperty && this.props.filter && this.props.filter[menuItem.filterProperty]) {
                            if(Array.isArray(this.props.filter[menuItem.filterProperty])) {
                                if(this.props.filter[menuItem.filterProperty]?.length) {
                                    className = className + ' btn-tertiary';
                                }
                            } else {
                                className = className + ' btn-tertiary';
                            }
                        }
                        return (
                            <a className={ className } key={ linkIndex++ } onClick={ () => this.onPopupMenuItemClick(menuItem) }>
                                { menuItem.icon && <span className={ `glyphicon glyphicon-${menuItem.icon}` }/> }
                                { ' ' }
                                { menuItem.text }
                            </a>);
                    }) }
                </div>
                { this.props.isKeywordFilter && <div className='card-pile-keywords'>
                    { this.props.popupMenu.filter(menuItem => menuItem.isKeywordFilter).map(menuItem =>
                        (<KeywordLookup key={ linkIndex++ }
                            cards={ this.props.cards }
                            onKeywordsSelected={ menuItem.keywordHandler }
                            selectedKeywords={ this.props.filter ? this.props.filter.keywords : [] }
                        />)
                    ) }
                </div> }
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

    getMenu() {
        let menuIndex = 0;

        const menu = (this.props.menu || []).map(item => {
            return <div key={ (menuIndex++).toString() } className='menu-item' onClick={ this.onMenuItemClick.bind(this, item) }>{ item.text }</div>;
        });

        return (
            <div className='panel menu'>
                { menu }
            </div>);
    }

    render() {
        const className = classNames('panel', 'card-pile', this.props.className, {
            [this.props.size || 'normal']: this.props.size !== 'normal',
            'horizontal': this.props.orientation === 'horizontal' || this.props.orientation === 'booted',
            'vertical': this.props.orientation === 'vertical'
        });

        const cardCount = this.props.cardCount || (this.props.cards ? this.props.cards.length : '0');
        const headerText = this.props.title ? this.props.title + ' (' + (cardCount) + ')' : '';
        const topCard = this.props.topCard || (this.props.cards ? this.props.cards[0] : null);
        const cardOrientation = this.props.orientation === 'horizontal' && topCard && topCard.facedown ? 'booted' : this.props.orientation;

        return (
            <div className={ className } onClick={ this.onCollectionClick }>
                <div className='panel-header'>
                    { headerText }
                </div>
                { topCard ? <Card card={ topCard } source={ this.props.source || 'hand' }
                    onMouseOver={ this.props.onMouseOver }
                    onMouseOut={ this.props.onMouseOut }
                    disableMouseOver={ this.props.hiddenTopCard }
                    handleMenuChange={ this.props.handleMenuChange }
                    onClick={ this.onTopCardClick }
                    onMenuItemClick={ this.props.onMenuItemClick }
                    orientation={ cardOrientation }
                    size={ this.props.size } /> : <div className='card-placeholder' /> }
                { this.state.showMenu ? this.getMenu() : null }
                { this.getPopup() }
            </div>);
    }
}

export default CardPile;
