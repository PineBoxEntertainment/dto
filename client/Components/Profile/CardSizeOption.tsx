import React from 'react';
import classNames from 'classnames';

interface Props { name: string; label: string; selected?: boolean; onSelect?: (name: string) => void }

function CardSizeOption(props: Props) {
    const { name, label, selected, onSelect } = props;

    const handleClick = () => {
        if(onSelect) {
            onSelect(name);
        }
    };

    return (
        <div key={ name } className='card-settings' onClick={ handleClick }>
            <div className={ classNames('card', 'vertical', name, { 'selected': selected }) }>
                <img className={ classNames('card', 'vertical', name) }
                    src='img/cards/cardback.jpg' />
            </div>
            <span className='bg-label'>{ label }</span>
        </div>);
}

export default CardSizeOption;
