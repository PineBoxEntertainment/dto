interface Props { handRank: {rank: number; rankShortName?: string}; style?: React.CSSProperties }
import React from 'react';

class HandRank extends React.Component<Props> {
    constructor(props: Props) {
        super(props);

        this.onMouseOut = this.onMouseOut.bind(this);
        this.onMouseOver = this.onMouseOver.bind(this);
    }

    onMouseOut() {
        //this.props.clearZoom();
    }

    onMouseOver() {
        //this.props.zoomCard(card);
    }

    render() {

        const rank = this.props.handRank.rank;
        const rankShortName = this.props.handRank.rankShortName;

        return (
            <div className='hand-ranks' style={ this.props.style } >
                <div className='rank'>{ (rank > 0) ? rank : '' }{ (rankShortName) ? ' - ' + rankShortName : '' }</div>
            </div>
        );

    }
}

export default HandRank;
