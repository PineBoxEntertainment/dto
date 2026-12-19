import React from 'react';
import classNames from 'classnames';

interface Props { name: string; label: string; imageUrl: string; selected?: boolean; onSelect?: (name: string) => void }

function GameBackgroundOption(props: Props) {
    const { name, label, imageUrl, selected, onSelect } = props;

    const handleClick = () => {
        if(onSelect) {
            onSelect(name);
        }
    };

    return (
        <div className='col-sm-4' onClick={ handleClick }>
            <img className={ classNames('img-responsive', { 'selected': selected }) } src={ imageUrl } />
            <span className='bg-label'>{ label }</span>
        </div>);
}

export default GameBackgroundOption;
