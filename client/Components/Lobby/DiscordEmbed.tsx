import React from 'react';

interface Props { server: string; channel?: string; username?: string; avatar?: string; className?: string }
// This view does not use WidgetBot's message API. Its documented iframe avoids
// the React wrapper's constructor-owned global listener, which has no disposer.
export default function DiscordEmbed({ server, channel, username, avatar, className }: Props) {
    const url = new URL('https://e.widgetbot.io/channels/' + encodeURIComponent(server) + (channel ? '/' + encodeURIComponent(channel) : '') + '/');
    if(username) {
        url.searchParams.set('username', username);
    }
    if(avatar) {
        url.searchParams.set('avatar', avatar);
    }
    return <div className={ className } style={ { display: 'inline-block', overflow: 'hidden', backgroundColor: 'rgb(54, 57, 62)', borderRadius: 7, verticalAlign: 'top' } }>
        <iframe src={ url.href } title='Discord chat embed' allow='clipboard-write; fullscreen' style={ { width: '100%', height: '100%', border: 'none' } } />
    </div>;
}
