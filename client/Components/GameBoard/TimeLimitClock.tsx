import React, {useEffect, useRef, useState} from 'react';
export interface ClockProps {createdAt: string; currentRound: number; displayButton?: boolean; onPauseClick?: () => void; timeLimit?: number | null; timeLimitStarted?: boolean; timeLimitStartedAt?: string | null}
export function clockSeconds(date: string | null | undefined, now: number) {
    const start = Date.parse(date || ''); return Number.isFinite(start) ? Math.max(0, (now - start) / 1000) : 0;
}
export function formatClock(seconds: number) {
    const total = Math.max(0, Math.floor(seconds)); const s = String(total % 60).padStart(2,'0'); const m = String(Math.floor(total / 60) % 60).padStart(2,'0'); const h = Math.floor(total / 3600); return h ? String(h).padStart(2,'0') + ':' + m + ':' + s : m + ':' + s;
}
export default function TimeLimitClock(props: ClockProps) {
    const [now,setNow] = useState(Date.now);
    const [paused,setPaused] = useState(false);
    const pauseAt = useRef<number | null>(null);
    const pausedMs = useRef(0);
    useEffect(() => {
        const timer = window.setInterval(() => setNow(Date.now()),1000); return () => window.clearInterval(timer);
    }, []);
    useEffect(() => {
        pausedMs.current = 0; pauseAt.current = null; setPaused(false);
    }, [props.timeLimitStartedAt]);
    const isTimer = !!props.timeLimitStarted && !!props.timeLimit && !!props.timeLimitStartedAt;
    const elapsed = clockSeconds(isTimer ? props.timeLimitStartedAt : props.createdAt, paused && pauseAt.current !== null ? pauseAt.current : now);
    const remaining = isTimer ? Math.max(0, (props.timeLimit || 0) - elapsed + pausedMs.current / 1000) : elapsed;
    const toggle = () => {
        const time = Date.now();
        if(pauseAt.current !== null) {
            pausedMs.current += time - pauseAt.current; pauseAt.current = null;
        } else {
            pauseAt.current = time;
        }
        setPaused(!paused); setNow(time); props.onPauseClick?.();
    };
    return <div className={ 'panel time-clock' + (paused && Math.floor(now / 1000) % 2 ? ' paused' : '') }>
        <div><span className='glyphicon glyphicon-calendar'/>{ props.currentRound + 1 }</div>
        <div><span className={ 'glyphicon glyphicon-time' + (isTimer ? ' is-timer' : '') }/>{ formatClock(remaining) }</div>
        { isTimer && props.displayButton && <div onClick={ toggle }><button className='btn btn-transparent'><span className={ 'glyphicon ' + (paused ? 'glyphicon-play' : 'glyphicon-pause') }/></button></div> }
    </div>;
}
