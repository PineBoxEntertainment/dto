
import type { DeckStatus as Validation } from '../../contracts/data';
import React from 'react';
import classNames from 'classnames';
import {deckStatusLabel} from './DeckHelper';

import DeckStatusSummary from './DeckStatusSummary';
import StatusPopOver from './StatusPopOver';

interface Props { className?: string; status?: Partial<Validation> }
type State = object;
class DeckStatus extends React.Component<Props, State> {
    render() {
        const status = this.props.status || {};
        const restrictionsFollowed = status.restrictedRules && status.noUnreleasedCards;
        const className = classNames('deck-status', this.props.className, {
            'invalid': !status.basicRules || !status.noBannedCards,
            'casual-play': status.basicRules && status.noBannedCards && !restrictionsFollowed,
            'valid': status.basicRules && status.noBannedCards && restrictionsFollowed
        });

        return (
            <span className={ className }>
                <StatusPopOver status={ deckStatusLabel(status) } show>
                    <div>
                        <DeckStatusSummary status={ status } />
                        { status.extendedStatus && status.extendedStatus.length !== 0 &&
                            <ul className='deck-status-errors'>
                                { status.extendedStatus.map((error, index) => <li key={ index }>{ error }</li>) }
                            </ul>
                        }
                    </div>
                </StatusPopOver>
            </span>);
    }
}

export default DeckStatus;
