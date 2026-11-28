import type { LobbyMessage } from '../../contracts/data';
import React from 'react';
import moment from 'moment';

import Avatar from '../Site/Avatar';

interface Props { messages: LobbyMessage[]; isModerator?: boolean; onRemoveMessageClick?: (id: string) => void }
type State = { canScroll: boolean };
class LobbyChat extends React.Component<Props, State> {
    private messages = React.createRef<HTMLDivElement>();
    constructor(props: Props) {
        super(props);

        this.onScroll = this.onScroll.bind(this);

        this.state = {
            canScroll: true
        };
    }

    componentDidMount() {
        if(this.messages.current) {
            this.messages.current.scrollTop = 999999;
        }
    }

    componentDidUpdate() {
        if(this.state.canScroll) {
            if(this.messages.current) {
                this.messages.current.scrollTop = 999999;
            }
        }
    }

    onScroll() {
        const messages = this.messages.current;
        if(messages) {
            this.setState({ canScroll: messages.scrollTop >= messages.scrollHeight - messages.offsetHeight - 20 });
        }
    }

    onRemoveMessageClick(messageId: string | undefined, event: React.MouseEvent<HTMLAnchorElement>) {
        event.preventDefault();

        if(messageId && this.props.onRemoveMessageClick) {
            this.props.onRemoveMessageClick(messageId);
        }
    }

    getMessages() {
        const groupedMessages: Record<string, LobbyMessage[]> = {};
        let index = 0;
        const today = moment();
        const yesterday = moment().add(-1, 'days');
        let lastUser;
        let currentGroup = 0;

        for(const message of this.props.messages) {
            if(!message.user) {
                return undefined;
            }

            const formattedTime = moment(message.time).format('YYYYMMDDHHmm');
            if(lastUser && message.user && lastUser !== message.user.username) {
                currentGroup++;
            }

            const key = message.user.username + formattedTime + currentGroup;

            if(!groupedMessages[key]) {
                groupedMessages[key] = [];
            }

            groupedMessages[key].push(message);

            lastUser = message.user.username;
        }

        return Object.values(groupedMessages).map(messages => {
            let timestamp;
            const firstMessage = messages[0];

            if(!firstMessage.user) {
                return undefined;
            }

            if(today.isSame(firstMessage.time, 'd')) {
                timestamp = moment(firstMessage.time).format('H:mm');
            } else if(yesterday.isSame(firstMessage.time, 'd')) {
                timestamp = 'yesterday ' + moment(firstMessage.time).format('H:mm');
            } else {
                timestamp = moment(firstMessage.time).format('MMM Do H:mm');
            }

            let i = 0;
            const renderedMessages = messages.map(message => {
                if(!message.user) {
                    return undefined;
                }

                return (<div key={ message.user.username + i++ } className='lobby-message'>
                    { message.message }
                    { this.props.isModerator &&
                        <a href='#' className='btn no-padding' onClick={ this.onRemoveMessageClick.bind(this, message._id) }>
                            <span className='chat-delete glyphicon glyphicon-remove' />
                        </a> }
                </div>);
            });

            const userClass = 'username' + (firstMessage.user.role ? ` ${firstMessage.user.role}-role` : '');

            return (
                <div key={ timestamp + firstMessage.user.username + (index++).toString() }>
                    <Avatar username={ firstMessage.user.username } float />
                    <span className={ userClass }>{ firstMessage.user.username }</span>
                    <span>{ timestamp }</span>
                    { renderedMessages }
                </div>
            );
        });
    }

    render() {
        if(this.props.messages.length === 0) {
            return <div>There are no messages at the moment.</div>;
        }

        return (<div className='lobby-messages' ref={ this.messages } onScroll={ this.onScroll }>
            { this.getMessages() }
        </div>);
    }
}

export default LobbyChat;
