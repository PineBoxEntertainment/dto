import React, { useCallback } from 'react';
import { useDrag } from 'react-dnd';
import type { CardView } from '../../contracts/game';
import { ItemTypes } from '../../constants';

export interface CardDragItem { card: CardView; source: string }
export function useCardDrag(card: CardView, source: string) {
    const [state, drag, preview] = useDrag(() => ({
        type: ItemTypes.CARD,
        item: { card, source },
        collect: monitor => ({ isDragging: monitor.isDragging(), dragOffset: monitor.getSourceClientOffset() })
    }), [card, source]);
    const sourceRef = useCallback((node: HTMLDivElement | null) => {
        drag(node);
    }, [drag]);
    const previewRef = useCallback((node: HTMLDivElement | null) => {
        drag(node); preview(node);
    }, [drag, preview]);
    return { ...state,
        connectDragSource: (element: React.ReactElement<React.RefAttributes<HTMLDivElement>>) => React.cloneElement(element, { ref: sourceRef }),
        connectDragPreview: (element: React.ReactElement<React.RefAttributes<HTMLDivElement>>) => React.cloneElement(element, { ref: previewRef }) };
}
