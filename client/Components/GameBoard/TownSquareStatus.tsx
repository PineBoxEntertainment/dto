import React from 'react';
import type {TownSquareState} from '../../contracts/game';

export default function TownSquareStatus({square}: {square: TownSquareState}) {
    return <div className='townsquare-status' role='status' aria-live='polite' aria-atomic='true'>
        <span className='townsquare-title'>Town Square</span>
        { square.controllable && <>
            <span className='townsquare-controller'>{ square.controller ? `Controlled by ${square.controller.name}` : 'Uncontrolled' }</span>
            <span className='townsquare-control'>{ square.control }<img src='/img/icons/control.png' alt='CP' /></span>
        </> }
    </div>;
}
