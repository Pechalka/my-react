import { createElement, useState, createFragment } from '../core/my-react'

import { Viewer }from './Viewer';

export const Counter = () => {
    const [count, setCount] = useState(0);

    const onClick = () => {
        setCount(n => n+1);
    }

    return (
        createElement('div', null,
            createFragment([
                createElement("button", { onclick: onClick }, `Click me`), 
                createElement(Viewer, { count })
            ])
        )
    )
}