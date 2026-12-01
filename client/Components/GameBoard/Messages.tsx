import React from 'react';
import Avatar from '../Site/Avatar';
import {ThronesIcons} from '../../constants';
import {processKeywords} from './MessagesTokens';
import type {CardMessageFragment, GameMessage, MessageText} from '../../contracts/data';
export interface MessageProps {messages?: GameMessage[]; onCardMouseOver?: (card: CardMessageFragment) => void; onCardMouseOut?: () => void}
export default function Messages({messages = [],onCardMouseOver,onCardMouseOut}: MessageProps) {
    const text = (message: GameMessage['message']): React.ReactNode => {
        if(typeof message === 'object' && !Array.isArray(message)) {
            const {type,message: content} = message.alert;
            if(['endofround','phasestart','startofround'].includes(type)) {
                return <div className={ 'bold seperator ' + type }><hr className={ type }/>{ text(content) }{ type === 'phasestart' && <hr/> }</div>;
            }
            const icons: Record<string,string> = {success:'ok',info:'info',danger:'exclamation',warning:'warning'};
            return icons[type] ? <div className={ 'alert alert-' + type }><span className={ 'glyphicon glyphicon-' + icons[type] + '-sign' }/>&nbsp;{ text(content) }</div> : text(content);
        }
        const fragments: MessageText = typeof message === 'string' ? [message] : message;
        return fragments.map((fragment,index) => <React.Fragment key={ index }>{ typeof fragment === 'object' ?
            (fragment.argType === 'card' ? <span className='card-link' onMouseOver={ () => onCardMouseOver?.(fragment) } onMouseOut={ onCardMouseOut }>{ fragment.title }</span> :
                fragment.argType === 'player' ? <div className='message-chat'><Avatar username={ fragment.name } float/><span className={ 'username' + (fragment.role ? ' ' + fragment.role + '-role' : '') }>{ fragment.name }</span></div> :
                    <span className={ 'username' + (fragment.role ? ' ' + fragment.role + '-role' : '') }>{ fragment.name }</span>) :
            typeof fragment === 'string' && ThronesIcons.includes(fragment) ? <span className={ 'thronesicon thronesicon-' + fragment }/> : processKeywords(String(fragment)) }</React.Fragment>);
    };
    return <div>{ messages.map((message,index)=><div key={ index } className='message'>{ text(message.message) }</div>) }</div>;
}
