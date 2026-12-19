import React, { useRef } from 'react';
import { CSSTransition, TransitionGroup } from 'react-transition-group';

interface Props { children?: React.ReactNode; transitionName: string; transitionEnterTimeout: number; transitionLeaveTimeout: number }
function AnimatedChild({ child, name, enter, leave, ...transition }: {
    child: React.ReactElement<React.RefAttributes<HTMLDivElement>>; name: string; enter: number; leave: number; in?: boolean; onExited?: () => void;
}) {
    const nodeRef = useRef<HTMLDivElement>(null);
    return <CSSTransition { ...transition } nodeRef={ nodeRef } timeout={ { enter, exit: leave } }
        classNames={ { enter: name + '-enter', enterActive: name + '-enter-active', exit: name + '-leave', exitActive: name + '-leave-active' } }>
        { typeof child.type === 'string' ? React.cloneElement(child, { ref: nodeRef }) : <div ref={ nodeRef }>{ child }</div> }
    </CSSTransition>;
}
export default function AnimatedGroup({ children, transitionName, transitionEnterTimeout, transitionLeaveTimeout }: Props) {
    return <TransitionGroup component='span'>
        { React.Children.toArray(children).filter(React.isValidElement<React.RefAttributes<HTMLDivElement>>).map(child =>
            <AnimatedChild key={ child.key } child={ child } name={ transitionName } enter={ transitionEnterTimeout } leave={ transitionLeaveTimeout } />) }
    </TransitionGroup>;
}
