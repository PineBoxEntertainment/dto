import React from 'react';

interface Props { news: import('../../contracts/data').NewsItem[] }

import NewsItem from './NewsItem';

class News extends React.Component<Props> {
    static displayName = 'News';
    render() {
        const icons: ('military' | 'intrigue' | 'power')[] = [
            'military',
            'intrigue',
            'power'
        ];

        let iconIndex = 0;
        let news: React.ReactNode = this.props.news.map(newsItem => {
            const retNews = <NewsItem key={ newsItem.datePublished } icon={ icons[iconIndex++] } date={ newsItem.datePublished } text={ newsItem.text } />;
            if(iconIndex === 3) {
                iconIndex = 0;
            }

            return retNews;
        });

        if(this.props.news.length === 0) {
            news = <div className='military-container'>There is no site news at the moment</div>;
        }

        return (
            <div className='news-container'>
                { news }
            </div>);
    }
}

export default News;
