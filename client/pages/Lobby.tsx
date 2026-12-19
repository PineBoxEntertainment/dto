import type { UserSummary } from '../contracts/data';
import type { RootState } from '../reducers';
import type { BoundActions } from '../ReduxActions/connect';
import TimedComponent from '../Components/Site/TimedComponent';
import React from 'react';
import { connect } from '../ReduxActions/connect';
import { toastr } from '../Components/Site/Notifications';
import DiscordEmbed from '../Components/Lobby/DiscordEmbed';

import News from '../Components/News/News';
import AlertPanel from '../Components/Site/AlertPanel';
import Panel from '../Components/Site/Panel';
import Typeahead from '../Components/Form/Typeahead';
import SideBar from '../Components/Lobby/SideBar';
import UserList from '../Components/Lobby/UserList';
import LobbyChat from '../Components/Lobby/LobbyChat';
import { getMessageWithLinks } from '../util';

import * as actions from '../actions';

type OwnProps = object;
type State = { message: string; chatType: 'discord' | 'lobby' };
type Props = ReturnType<typeof mapStateToProps> & BoundActions<typeof actions> & OwnProps;
class Lobby extends TimedComponent<Props, State> {
    static displayName = 'Lobby';
    private message = React.createRef<Typeahead<UserSummary>>();
    constructor(props: Props) {
        super(props);

        this.onChange = this.onChange.bind(this);
        this.onKeyPress = this.onKeyPress.bind(this);
        this.onSendClick = this.onSendClick.bind(this);
        this.onRemoveMessageClick = this.onRemoveMessageClick.bind(this);

        this.state = {
            message: '',
            chatType: 'discord'
        };
    }

    componentDidMount() {
        this.props.loadNews({ limit: 3 });

        this.checkChatError(this.props);
    }

    componentDidUpdate(previous: Props) {
        if(this.props.lobbyError && !previous.lobbyError) {
            this.checkChatError(this.props);
        }
    }

    handleChatTypeClick(chatType: 'discord' | 'lobby') {
        this.setState({ chatType: chatType });
    }

    checkChatError(props: Props) {
        if(props.lobbyError) {
            toastr.error('New users are limited from chatting in the lobby, try again later');

            this.later(() => {
                this.props.clearChatStatus();
            }, 5000);
        }
    }

    sendMessage() {
        if(this.state.message === '') {
            return;
        }

        this.props.socket?.emit('lobbychat', this.state.message);

        this.setState({ message: '' });
    }

    onKeyPress(event: React.KeyboardEvent<HTMLInputElement>) {
        if(event.key === 'Enter') {
            this.sendMessage();

            this.message.current?.clear();

            event.preventDefault();
        }
    }

    onSendClick(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();

        this.sendMessage();
    }

    onChange(value: string) {
        this.setState({ message: value });
    }

    onRemoveMessageClick(messageId: string) {
        this.props.removeLobbyMessage(messageId);
    }

    render() {
        const user = this.props.user;
        const isLoggedIn = !!user;
        const placeholder = isLoggedIn ? 'Enter a message...' : 'You must be logged in to send lobby chat messages';

        let newsStatus = null;

        if(this.props.newsLoading) {
            newsStatus = <div>News loading...</div>;
        } else if(!this.props.newsSuccess) {
            newsStatus = <div>Site news failed to load.</div>;
        }

        return (
            <div className='flex-container'>
                <div className='footer-logo panel'>
                    <img src='/img/pbe_logo.png' />
                    <img src='/img/peg_logo.png' />
                </div>
                <SideBar>
                    <UserList users={ this.props.users } />
                </SideBar>
                <div className='col-sm-offset-1 col-sm-10'>
                    <div className='main-header'>
                        <img className='main-logo' src='/img/dt_logo.png' />
                    </div>
                </div>
                { this.props.motd && this.props.motd.message &&
                    <div className='col-sm-offset-1 col-sm-10 banner'>
                        <AlertPanel type={ this.props.motd.motdType === 'error' || this.props.motd.motdType === 'warning' || this.props.motd.motdType === 'success' ? this.props.motd.motdType : 'info' }>
                            { getMessageWithLinks(this.props.motd.message) }
                        </AlertPanel>
                    </div>
                }
                { this.props.bannerNotice ? <div className='col-sm-offset-1 col-sm-10 announcement'>
                    <AlertPanel message={ this.props.bannerNotice } type='error' />
                </div> : null }
                <div className='col-sm-offset-1 col-sm-10'>
                    <Panel title='Latest site news'>
                        { newsStatus }
                        { this.props.newsSuccess && <News news={ this.props.news } /> }
                    </Panel>
                </div>
                <div className='col-sm-offset-1 btn-group col-xs-12'>
                    { isLoggedIn && user?.discord.server &&
                        <div>
                            <button
                                className={ 'btn btn-' + (this.state.chatType === 'lobby' ? 'secondary' : 'primary') }
                                onClick={ this.handleChatTypeClick.bind(this, 'lobby') }>Lobby</button>
                            <button
                                className={ 'btn btn-' + (this.state.chatType === 'discord' ? 'secondary' : 'primary') }
                                onClick={ this.handleChatTypeClick.bind(this, 'discord') }>Discord</button>
                        </div>
                    }
                </div>
                { (!this.state.chatType || this.state.chatType === 'discord') && isLoggedIn && user?.discord.server &&
                    <DiscordEmbed
                        server={ user?.discord.server }
                        channel={ user?.discord.channel }
                        className='col-sm-offset-1 col-sm-10 chat-container discord'
                        username={ user?.username + ' [doomtown.online]' }
                        avatar={ user?.avatarLink + '&s=48' }
                    />
                }

                { (this.state.chatType === 'lobby' || !isLoggedIn || !user?.discord.server) &&
                <div className='col-sm-offset-1 col-sm-10 chat-container'>
                    <Panel title={ `Lobby Chat (${this.props.users.length} online)` }>
                        <div>
                            <LobbyChat messages={ this.props.messages }
                                isModerator={ this.props.user && this.props.user.permissions.canModerateChat }
                                onRemoveMessageClick={ this.onRemoveMessageClick } />
                        </div>
                    </Panel>
                    <form className='form form-hozitontal chat-box-container' onSubmit={ event => this.onSendClick(event) }>
                        <div className='form-group'>
                            <div className='chat-box'>
                                <Typeahead<UserSummary> ref={ this.message } id='lobby-chat' disabled={ !isLoggedIn } value={ this.state.message }
                                    placeholder={ placeholder } labelKey={ 'name' } onKeyDown={ this.onKeyPress }
                                    options={ this.props.users } onInputChange={ this.onChange } autoFocus
                                    dropup emptyLabel={ '' }
                                    minLength={ 2 } />
                            </div>
                        </div>
                    </form>
                </div> }
            </div>);
    }
}

function mapStateToProps(state: RootState) {
    return {
        bannerNotice: state.lobby.notice,
        lobbyError: state.lobby.lobbyError,
        messages: state.lobby.messages,
        motd: state.lobby.motd,
        news: state.news.news,
        newsLoading: state.api.REQUEST_NEWS && state.api.REQUEST_NEWS.loading,
        newsSuccess: state.api.REQUEST_NEWS && state.api.REQUEST_NEWS.success,
        socket: state.lobby.socket,
        user: state.account.user,
        users: state.lobby.users
    };
}

export default connect<ReturnType<typeof mapStateToProps>, typeof actions, OwnProps>(mapStateToProps, actions)(Lobby);
