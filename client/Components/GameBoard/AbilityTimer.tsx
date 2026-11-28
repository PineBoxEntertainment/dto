import React, {useEffect, useState} from 'react';
interface Props {startTime: Date; limit: number}
export default function AbilityTimer({startTime, limit}: Props) {
    const [remaining,setRemaining] = useState(limit);
    useEffect(() => {
        let request: number;
        const tick = () => {
            setRemaining(Math.max(0, limit - (Date.now() - startTime.getTime()) / 1000 - 0.25));
            request = requestAnimationFrame(tick);
        };
        request = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(request);
    }, [startTime,limit]);
    return <div className='ability-timer'><span>Auto passing in { remaining.toFixed() }...</span>
        <div className='progress'><div className='progress-bar progress-bar-success' role='progressbar' style={ {width: (limit > 0 ? Math.min(100, remaining / limit * 100) : 0) + '%'} }/></div>
    </div>;
}
