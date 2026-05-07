import { createElement, useState } from '../core/my-react'

const COLORS = ['red', 'green', 'yellow'];

export const Box = () => {
    const [colorIndex, setColorIndex] = useState(1);

    const style =  `
        background-color: ${COLORS[colorIndex]};
        height: 50px;
        width: 50px;
    `;

    const handelClick = () => {
        setColorIndex(i => i === COLORS.length-1 ? 0 : i+1 );
    }

    return (
        createElement('div', { style, onclick: handelClick  })
    )
}
