import React, { useEffect, useRef, useState } from 'react';
import { useDrag } from 'react-dnd';
import { ItemTypes } from '../../constants';
import PopupDefaults from './PopupDefaults';

interface Props { children?: React.ReactNode; name: string; side?: 'top' | 'bottom'; title?: string; onCloseClick?: React.MouseEventHandler<HTMLAnchorElement> }
export function popupPosition(width: number, height: number, x: number, y: number): React.CSSProperties {
    return { position: 'fixed', left: Math.max(0, Math.min(x, window.innerWidth - width)),
        top: Math.max(50, Math.min(y, window.innerHeight - height)) };
}
export function readPopupPosition(key: string): React.CSSProperties {
    try {
        const saved: unknown = JSON.parse(localStorage.getItem(key) || 'null');
        if(saved && typeof saved === 'object' && 'left' in saved && 'top' in saved &&
            typeof saved.left === 'number' && Number.isFinite(saved.left) && typeof saved.top === 'number' && Number.isFinite(saved.top)) {
            return popupPosition(0, 0, saved.left, saved.top);
        }
    } catch{ /* Ignore malformed or unavailable saved positions. */ }
    return PopupDefaults[key as keyof typeof PopupDefaults] || {};
}
export default function MovablePanel({ children, name, side, title, onCloseClick }: Props) {
    const key = name + '-' + side;
    const popup = useRef<HTMLDivElement>(null);
    const handle = useRef<HTMLDivElement>(null);
    const lastOffset = useRef<{ x: number; y: number } | null>(null);
    const [position, setPosition] = useState(() => readPopupPosition(key));
    const [{ isDragging, offset }, drag] = useDrag(() => ({
        type: ItemTypes.PANEL, item: { name: key },
        collect: monitor => ({ isDragging: monitor.isDragging(), offset: monitor.getSourceClientOffset() }),
        end: (_item, monitor) => {
            const point = monitor.getSourceClientOffset() || lastOffset.current;
            const node = popup.current;
            if(!point || !node) {
                return;
            }
            const style = popupPosition(node.offsetWidth, node.offsetHeight, point.x, point.y);
            setPosition(style);
            try {
                localStorage.setItem(key, JSON.stringify(style));
            } catch{ /* Storage may be disabled. */ }
        }
    }), [key]);
    drag(handle);
    useEffect(() => {
        if(isDragging && offset && popup.current) {
            lastOffset.current = offset;
            setPosition(popupPosition(popup.current.offsetWidth, popup.current.offsetHeight, offset.x, offset.y));
        }
    }, [isDragging, offset]);
    return <div ref={ popup } className='popup' style={ position }>
        <div ref={ handle } className={ 'panel-title' + (side === 'top' ? ' other-side' : '') }
            onDragStart={ event => event.preventDefault() }
            onClick={ event => event.stopPropagation() }>
            <span className='text-center'>{ title }</span><span className='pull-right'>
                <a className='close-button glyphicon glyphicon-remove' onClick={ onCloseClick } />
            </span>
        </div>
        { children }
    </div>;
}
