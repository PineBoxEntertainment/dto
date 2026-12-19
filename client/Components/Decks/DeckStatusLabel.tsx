
import type { DeckStatus as Validation } from '../../contracts/data';
import React from 'react';
import classNames from 'classnames';

import {deckStatusLabel} from './DeckHelper';

interface Props { className?: string; status?: Partial<Validation> }
export default function DeckStatusLabel({className, status}: Props) {
    const text = status ? deckStatusLabel(status) : 'Loading...';
    status = status || {};
    const restrictionsFollowed = status.restrictedRules && status.noUnreleasedCards;
    const fullClassName = classNames(className, 'label', {
        'label-danger': !status.basicRules || !status.noBannedCards,
        'label-warning': status.basicRules && status.noBannedCards && !restrictionsFollowed,
        'label-success': status.basicRules && status.noBannedCards && restrictionsFollowed
    });
    return <span className={ fullClassName }>{ text }</span>;
}
