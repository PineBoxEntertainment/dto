import React from 'react';
import { DndProvider } from 'react-dnd';
import { TouchBackend } from 'react-dnd-touch-backend';

const options = { enableMouseEvents: true };
export default function GameDragProvider({ children }: { children?: React.ReactNode }) {
    return <DndProvider backend={ TouchBackend } options={ options }>{ children }</DndProvider>;
}
