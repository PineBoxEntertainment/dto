import React from 'react';
import moment from 'moment';

interface Props { date: string; icon: 'military' | 'intrigue' | 'power'; text: string }

import { getMessageWithLinks } from '../../util';

class NewsItem extends React.Component<Props> {
    static displayName = 'NewsItem';
    render() {
        const parts = getMessageWithLinks(this.props.text);

        return (
            <div className='news-item'>
                <span className={ `thronesicon thronesicon-${this.props.icon}` } />
                &nbsp;{ moment(this.props.date).format('YYYY-MM-DD') + ' - ' }{ parts }
            </div>);
    }
}

export default NewsItem;
