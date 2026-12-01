import type { EditableDeck } from '../../reducers/state';
import type { CardData, CardReference } from '../../contracts/data';
import React from 'react';
import classNames from 'classnames';

import DeckStatus from './DeckStatus';
import AltCard from '../GameBoard/AltCard';

interface Props { cards?: Record<string, CardData>; deck?: EditableDeck }
type State = { cardToShow?: CardReference };
class DeckSummary extends React.Component<Props, State> {
    constructor(props: Props) {
        super(props);

        this.onCardMouseOut = this.onCardMouseOut.bind(this);
        this.onCardMouseOver = this.onCardMouseOver.bind(this);

        this.state = {
            cardToShow: undefined
        };
    }

    onCardMouseOver(event: React.MouseEvent<HTMLSpanElement>) {
        const cardToDisplay = Object.values(this.props.deck?.drawCards || []).filter(card => {
            return event.currentTarget.textContent === card.card.title;
        });

        this.setState({ cardToShow: cardToDisplay[0]?.card || this.props.deck?.legend || undefined });
    }

    onCardMouseOut() {
        this.setState({ cardToShow: undefined });
    }

    getCardsToRender() {
        const cardsToRender = [];
        const groupedCards: Record<string, EditableDeck['drawCards']> = {};
        const combinedCards = this.props.deck?.drawCards || [];

        for(const card of combinedCards) {
            const type = card.card.type || card.card.type_code || 'Card';
            if(!groupedCards[type]) {
                groupedCards[type] = [card];
            } else {
                groupedCards[type].push(card);
            }
        }

        for(const [key, cardList] of Object.entries(groupedCards)) {
            const cards = [];
            let count = 0;
            let index = 0;

            for(const card of cardList) {
                let cardClassName = 'card-link';
                if(card.starting) {
                    cardClassName += ' starting';
                }
                cards.push(
                    <div key={ `${card.card.code}${index++}` }>
                        <span>{ card.count + 'x ' }</span>
                        <span className={ cardClassName } onMouseOver={ this.onCardMouseOver } onMouseOut={ this.onCardMouseOut }>
                            { card.card.title }
                        </span>
                    </div>);
                count += card.count;
            }

            cardsToRender.push(
                <div className='cards-no-break' key={ key }>
                    <div className='card-group-title'>{ key + ' (' + count.toString() + ')' }</div>
                    <div key={ key } className='card-group'>{ cards }</div>
                </div>);
        }

        return cardsToRender;
    }

    render() {
        if(!this.props.deck || !this.props.cards) {
            return <div>Waiting for selected deck...</div>;
        }

        const cardsToRender = this.getCardsToRender();

        return (
            <div className='deck-summary col-xs-12'>
                { this.state.cardToShow ?
                    <div className={ classNames('hover-card') }>
                        <img className='hover-image' src={ '/img/cards/' + this.state.cardToShow.code + '.jpg' } />
                        <AltCard card={ this.state.cardToShow } />
                    </div> : null }
                <div className='decklist'>
                    <div className='col-xs-2 col-sm-3 no-x-padding'>{ this.props.deck.outfit ? <img className='img-responsive' src={ '/img/cards/' + this.props.deck.outfit?.code + '.jpg' } /> : null }</div>
                    <div className='col-xs-8 col-sm-6'>
                        <div className='info-row row'><span>Outfit:</span>{ this.props.deck.outfit ? <span className={ 'pull-right' }>{ this.props.deck.outfit.title }</span> : null }</div>
                        <div className='info-row row' ><span>Legend:</span> { this.props.deck.legend && this.props.deck.legend.title ? <span className='pull-right card-link' onMouseOver={ this.onCardMouseOver }
                            onMouseOut={ this.onCardMouseOut }>{ this.props.deck.legend.title }</span> : <span>None</span> }</div>
                        <div className='info-row row' ><span>Draw deck:</span><span className='pull-right'>{ this.props.deck.status?.drawCount } cards</span></div>
                        <div className='info-row row'><span>Validity:</span>
                            <DeckStatus className='pull-right' status={ this.props.deck.status || {} } />
                        </div>
                    </div>
                    <div className='col-xs-2 col-sm-3 no-x-padding'>{ this.props.deck.legend && this.props.deck.legend?.code ? <img className='img-responsive' src={ '/img/cards/' + this.props.deck.legend?.code + '.jpg' } /> : null }</div>
                </div>
                <div className='col-xs-12 no-x-padding'>
                    <div className='cards'>
                        { cardsToRender }
                    </div>
                </div>
            </div>);
    }
}

export default DeckSummary;
