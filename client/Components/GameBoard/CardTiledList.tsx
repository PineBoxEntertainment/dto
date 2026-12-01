import type { PileProps } from './types';
import type { CardView } from '../../contracts/game';
interface Props extends PileProps {titleCount?: number; onCardMouseOut?: () => void; onCardMouseOver?: (card: CardView) => void}
import React from 'react';

import Card from './Card';

function CardTiledList(props: Props) {
    const cardList = props.cards && props.cards.map((card) => {
        return (<Card
            card={ card }
            disableMouseOver={ props.disableMouseOver }
            key={ card.uuid }
            onClick={ props.onCardClick }
            onMouseOut={ props.onCardMouseOut }
            onMouseOver={ props.onCardMouseOver }
            onTouchMove={ props.onTouchMove }
            orientation={ 'vertical' }
            size={ props.size }
            filter= { props.filter }
            source={ props.source || 'hand' } />);
    });

    const title = props.title && props.cards ? `${props.title} (${props.titleCount ?? props.cards.length})` : props.title;

    return (
        <div className='card-list'>
            { title &&
                <div className='card-list-title'>{ title }</div>
            }
            <div className='card-list-cards'>
                { cardList }
            </div>
        </div>);
}

export default CardTiledList;
