import React, { useRef } from 'react';
import { useDrop } from 'react-dnd';
import classNames from 'classnames';
import { ItemTypes } from '../../constants';
import type { CardView } from '../../contracts/game';
import type { CardDragItem } from './useCardDrag';

export const validTargets: Record<string, string[]> = {
    'hand': [
        'play area',
        'discard pile',
        'draw deck',
        'dead pile',
        'out of game',
        'draw hand',
        'townsquare',
        'being played'
    ],
    'play area': [
        'play area',
        'discard pile',
        'hand',
        'draw deck',
        'dead pile',
        'out of game'
    ],
    'discard pile': [
        'dead pile',
        'hand',
        'draw deck',
        'play area',
        'draw hand',
        'out of game'
    ],
    'dead pile': [
        'hand',
        'draw deck',
        'play area',
        'discard pile',
        'out of game'
    ],
    'draw deck': [
        'hand',
        'discard pile',
        'dead pile',
        'play area',
        'draw hand',
        'out of game',
        'being played'
    ],
    'draw hand': [
        'hand',
        'discard pile',
        'dead pile'
    ],
    'being played': [
        'hand',
        'play area',
        'discard pile',
        'dead pile'
    ],
    'out of game': [
        'draw deck',
        'play area',
        'discard pile',
        'hand',
        'dead pile'
    ]
};

export interface DropLocation { uuid?: string }
interface Props { children?: React.ReactNode; source: string; location?: DropLocation; playerName?: string;
    onDragDrop?: (card: CardView, source: string, target: string, location?: DropLocation, playerName?: string) => void }
export function validLocation(card: CardView | undefined, source: string, location?: DropLocation) {
    if(!card || source !== 'play area' || !location) {
        return true;
    }
    if(card.type_code === 'dude') {
        return !!location.uuid && card.gamelocation !== location.uuid;
    }
    if(card.type_code === 'deed') {
        return !location.uuid;
    }
    if(card.type_code === 'goods' || card.type_code === 'spell') {
        return !!location.uuid;
    }
    return true;
}
export default function Droppable({ children, source, location, playerName, onDragDrop }: Props) {
    const node = useRef<HTMLDivElement>(null);
    const [{ isOver, canDrop, item }, drop] = useDrop<CardDragItem, void, { isOver: boolean; canDrop: boolean; item: CardDragItem | null }>(() => ({
        accept: ItemTypes.CARD,
        canDrop: item => !!validTargets[item.source]?.includes(source),
        drop: (item, monitor) => {
            if(!monitor.didDrop()) {
                onDragDrop?.(item.card, item.source, source, location, playerName);
            }
        },
        collect: monitor => ({ isOver: monitor.isOver(), canDrop: monitor.canDrop(), item: monitor.getItem() })
    }), [source, location, playerName, onDragDrop]);
    drop(node);
    const overlay = validLocation(item?.card, source, location) ? classNames('overlay', {
        'drop-ok': isOver && canDrop,
        'no-drop': isOver && !canDrop && item && source !== item.source,
        'can-drop': !isOver && canDrop
    }) : 'overlay';
    return <div className='drop-target' data-drop-source={ source } ref={ node }>
        <div className={ overlay } />{ children }
    </div>;
}
