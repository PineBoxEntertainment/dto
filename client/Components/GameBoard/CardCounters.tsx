import type { CounterInfo } from './types';
interface Props { counters: CounterInfo[] }
import React from 'react';
import classNames from 'classnames';

import Counter from './Counter';

class CardCounters extends React.Component<Props> {
    render() {
        if(this.props.counters.length === 0) {
            return null;
        }

        const countersClass = classNames('counters', 'ignore-mouse-events', {
            'many-counters': this.props.counters.length > 3
        });

        const counterDivs = [];

        for(const [key, counter] of Object.entries(this.props.counters)) {
            counterDivs.push(<Counter key={ key }
                name={ counter.name }
                icon={ counter.icon }
                value={ counter.count }
                fade={ counter.fade }
                cancel={ counter.cancel }
                shortName={ counter.shortName } />);
        }

        return (
            <div className={ countersClass }>
                { counterDivs }
            </div>
        );
    }
}

export default CardCounters;
