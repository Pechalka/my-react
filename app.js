import { createRoot, createElement, useState } from './core/my-react'
import { html } from './core/html'
// import { Counter } from './components/Counter';
// import { Box } from './components/Box';
import { TodoApp } from './components/TodoApp';


// const Panel = ({ text }) => {
//     return createElement('div', null, text );
// }


const App = () => {
    // return (
    //     createElement('div', null,
    //         createElement('h1', null, 'My react'),
    //         createElement('div', null, 
    //             createElement(Counter),
    //             createElement(Box),
    //             createElement('h2', null, 'dddd')
    //         )
    //     )
    // )

    // return html`
    //     <div>
    //         <h1>My react</h1>
    //         <${Panel} text="111" />
    //         <input />
    //         <${Panel} text="222" />
    //         <div>777</div>        
    //     </div>
    // `;
    return html`
        <${TodoApp} />
    `;
}

createRoot(App, document.getElementById('root'));
