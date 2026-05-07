import { html } from '../core/html';
import { useState, useRef } from '../core/my-react';


export const TodoApp = () => {
    const [todos, setTodos] = useState([
        { id: 1, text: 'Изучить React изнутри', done: false },
        { id: 2, text: 'Написать свой React', done: true },
        { id: 3, text: 'Сделать Todo-лист', done: false },
    ]);
    const inputRef = useRef(null);

    const addTodo = () => {
        const input = inputRef.current;
        const text = input.value.trim();
        if (text === '') return;
        setTodos(prev => [...prev, { id: Date.now(), text, done: false }]);
        input.value = ''; // очищаем поле напрямую
    };

    const toggleTodo = (id) => {
        setTodos(todos => todos.map(todo =>
            todo.id === id ? { ...todo, done: !todo.done } : todo
        ));
    };

    const deleteTodo = (id) => {
        setTodos(todos => todos.filter(todo => todo.id !== id));
    };


    return html`
    <div className="todo-container">
        <h1>📝 Мой todo на самодельном React</h1>
        <div className="add-todo">
            <input
                type="text"
                placeholder="Что нужно сделать?"
                ref=${inputRef}
            />
            <button onClick=${addTodo}>➕ Добавить</button>
        </div>
        <ul className="todo-list">
            ${todos.map(todo => html`
                <li>
                    <span onClick=${() => toggleTodo(todo.id)}>
                        ${todo.done ? '✅' : '⭕'} ${todo.text}
                    </span>
                    <button onClick=${() => deleteTodo(todo.id)}>🗑️</button>
                </li>
                `)}
        </ul>
    </div>
  `;
};