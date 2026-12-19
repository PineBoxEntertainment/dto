import React from 'react';
import type { CardReference } from '../../contracts/data';
export default function AltCard({card}: {card: CardReference}) {
    return <div className='card-alt'>
        <div className='card-top-row'><div className='card-cost card-icon'><span className='card-cost-number'>{ card.cost }</span><div className='card-type'>{ card.type_code }</div></div></div>
        <div className='card-name-row'><div className='card-name'>{ card.title }</div></div>
        <div className='card-text'><span className='text-inner' dangerouslySetInnerHTML={ {__html: (card.text || '').replace(/\n/g, '<br />')} } /></div>
    </div>;
}
