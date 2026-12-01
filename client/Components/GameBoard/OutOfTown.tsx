import React from 'react';
import GameLocation from './GameLocation';
import type {StreetProps} from './PlayerStreet';
export default function OutOfTown({owner, className, style, ...callbacks}: StreetProps) {
    return <div style={ style }><div className={ 'out-of-town ' + (className || '') }>
        { owner?.locations.filter(location => location.order === null).map(location => {
            const card = owner.cardPiles.cardsInPlay.find(card => card.uuid === location.uuid);
            return card && <GameLocation { ...callbacks } key={ location.uuid } location={ card } side={ className } isOutOfTown/>;
        }) }
    </div></div>;
}
