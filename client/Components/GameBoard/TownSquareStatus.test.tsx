import React from 'react';
import {render, screen} from '@testing-library/react';
import TownSquareStatus from './TownSquareStatus';
import {defaultTownSquare} from '../../contracts/game';

test('shows ordinary, controlled, and unclaimed Town Square states', () => {
    const {rerender} = render(<TownSquareStatus square={ defaultTownSquare } />);
    expect(screen.getByRole('status')).toHaveTextContent('Town Square');
    expect(screen.queryByAltText('CP')).not.toBeInTheDocument();
    rerender(<TownSquareStatus square={ {...defaultTownSquare,controllable:true,control:1,controller:{id:'Alice',name:'Alice'}} } />);
    expect(screen.getByRole('status')).toHaveTextContent('Controlled by Alice');
    expect(screen.getByAltText('CP').parentElement).toHaveTextContent(/^1$/);
    rerender(<TownSquareStatus square={ {...defaultTownSquare,controllable:true,control:1} } />);
    expect(screen.getByRole('status')).toHaveTextContent('Uncontrolled');
    expect(screen.getByRole('status')).not.toHaveTextContent('Alice');
});
