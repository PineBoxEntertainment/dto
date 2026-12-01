import React from 'react';
import type {PromptCard} from '../../contracts/game';
export interface PromptCardProps {onMouseOver?: (card: PromptCard) => void; onMouseOut?: () => void; source?: PromptCard; targets?: PromptCard[]}
export default function CardPrompt({source,targets = [],onMouseOver,onMouseOut}: PromptCardProps) {
    const renderCard = (card: PromptCard, key: string) => <div key={ key } className='target-card vertical' onMouseOver={ () => onMouseOver?.(card) } onMouseOut={ onMouseOut }>
        <img className='target-card-image vertical' alt={ card.title || '' } src={ '/img/cards/' + (!card.facedown && card.code ? card.code + '.jpg' : 'cardback.jpg') }/></div>;
    return <div className='prompt-control-targeting'>{ source && renderCard(source,'source') }{ targets.length > 0 && <span className='glyphicon glyphicon-arrow-right targeting-arrow'/> }{ targets.map((card,i)=>renderCard(card,card.uuid || card.code || String(i))) }</div>;
}
