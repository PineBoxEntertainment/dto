import React from 'react';
import GameLocation from './GameLocation';
import type {LocationProps} from './GameLocation';
import type {BoardPlayer} from './types';
export interface StreetProps extends Omit<LocationProps, 'location'> {owner?: BoardPlayer; handleTownsquareWidth?: () => void}
export default class PlayerStreet extends React.Component<StreetProps> {
    componentDidMount() {
        this.props.handleTownsquareWidth?.();
    }
    componentDidUpdate(previous: StreetProps) {
        if(previous.owner !== this.props.owner) {
            this.props.handleTownsquareWidth?.();
        }
    }
    render() {
        const {owner, thisPlayer, className, style, ...callbacks} = this.props;
        const locations = (owner?.locations || []).filter(location => location.order !== null).sort((a,b) => (a.order ?? 0) - (b.order ?? 0));
        const cards = locations.flatMap(location => {
            const card = owner?.cardPiles.cardsInPlay.find(card => card.uuid === location.uuid);
            return card ? [{card, location}] : [];
        });
        const street = cards.map(({card,location}, index) => <GameLocation { ...callbacks } key={ card.uuid } location={ card } thisPlayer={ thisPlayer } side={ className } order={ location.order }
            hasLeftDeed={ location.order === 0 && owner?.id === thisPlayer?.id && index > 0 }
            hasRightDeed={ location.order === 0 && owner?.id === thisPlayer?.id && index < cards.length - 1 } />);
        if(street.length) {
            street.unshift(<GameLocation key='empty-left' source='street-left' location={ {} } thisPlayer={ thisPlayer }/>);
            street.push(<GameLocation key='empty-right' source='street-right' location={ {} } thisPlayer={ thisPlayer }/>);
        } else {
            street.push(<GameLocation key='empty' side={ className } location={ {facedown: true} } thisPlayer={ thisPlayer }/>);
        }
        return <div style={ style }><div className={ 'in-town ' + (className || '') }>{ street }</div></div>;
    }
}
