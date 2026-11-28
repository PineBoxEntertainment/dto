import type { CardReference } from '../../contracts/data';
interface Props {card?: CardReference | null; cardName?: string | null; imageUrl?: string; orientation?: 'vertical' | 'horizontal'; show?: boolean}
import React from 'react';
import classNames from 'classnames';

import AltCard from './AltCard';

class CardZoom extends React.Component<Props> {
    render() {
        const zoomClass = classNames('card-large', {
            vertical: this.props.orientation === 'vertical',
            horizontal: this.props.orientation === 'horizontal'
        });

        return (
            <div className={ zoomClass }>
                { this.props.show ?
                    <div className='card-zoomed shadow'>
                        <span className='card-name'>{ this.props.cardName }</span>
                        <img className='image-large img-responsive' src={ this.props.imageUrl } />
                        { this.props.card && <AltCard card={ this.props.card } /> }
                    </div>
                    : null }
            </div>);
    }
}

export default CardZoom;
