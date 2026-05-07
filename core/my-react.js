let rootEl = null;
let App = null;
let oldTree = null;

//  TODO: разобраться Fiber архитектурой и переписать
let componentHooks = new Map();
let currentComponent = null;
let currentHook = 0;

export const createElement = (type, props, ...children) => {
    // Сохраняем тип и пропсы для обработки функциональных компонентов
    const typeEntity = type;
    const propsEntity = props;
    // Если тип - функция, вызываем её для получения дерева элементов
    if (typeof typeEntity === 'function') {
        // Устанавливаем текущий компонент для хуков
        currentComponent = typeEntity;
        // Сбрасываем индекс текущего хука
        currentHook = 0;
        // Вызываем компонент для получения его дерева элементов
        const { type, props, children } = typeEntity(propsEntity || {});
        // Сбрасываем текущий компонент после рендера
        currentComponent = null;
        // Возращаем полученный виртуаный элемент
        return { type, props: props || {}, children };
    }

    return { type, props: props || {}, children };
}

export function createFragment(children) {
    return { type: 'fragment', props: {}, children };
}

export const render = (vnode) => {
     // Текстовый узел
    if (typeof vnode === 'string' || typeof vnode === 'number') return document.createTextNode(vnode);
    // Фрагмент
    if (vnode.type === 'fragment') {
        const fragment = document.createDocumentFragment();
        vnode.children.forEach(child => fragment.appendChild(render(child)));
        return fragment;
    }
    // Обычный узел
    const el = document.createElement(vnode.type);
    
    // Устанавливаем обычные пропсы
    for (let [k, v] of Object.entries(vnode.props || {})) {
        if (k === 'ref') continue; // обработаем отдельно
        el[k] = v;
    }

    // Обработка ref
    if (vnode.props && vnode.props.ref) {
        const ref = vnode.props.ref;
        if (typeof ref === 'function') {
            ref(el);
        } else if (ref && typeof ref === 'object' && 'current' in ref) {
            ref.current = el;
        }
    }

    //  рекурсивный рендер детей 
    if (Array.isArray(vnode.children)){
        vnode.children.forEach(child => el.appendChild(render(child)));
    }
    return el;
}


export const useMemo = (factory, deps) => {
    // Устанавливаем текущий компонент для хуков
    const currComponent = currentComponent;
    if (!currComponent) throw new Error('useMemo must be called inside a component');
    // Получаем все хуки для текущего компонента, если их нет - создаем пустой массив
    const hooks = componentHooks.get(currentComponent) || [];
    // Получаем индекс текущего хука
    const id = currentHook;
    // Получаем предыдущие значения хука
    const prev = hooks[id];
    // По умолчанию считаем, что значения изменились
    let hasChanged = true;
    if (prev && prev.deps) {
        // Сравниваем новые зависимости с предыдущими
        hasChanged = deps.some((dep, i) => dep !== prev.deps[i]);
    }
    // Если значений нет или они изменились, пересчитываем значение
    if (!prev || hasChanged) {
        // Вычисляем новое значение и сохраняем его вместе с зависимостями
        hooks[id] = { value: factory(), deps };
        // Сохраняем обновленные хуки для текущего компонента
        componentHooks.set(currComponent, hooks);
    }
    // Увеличиваем индекс текущего хука
    currentHook++;
    // Возвращаем вычисленное значение
    return hooks[id].value;
}


export const useRef = (initialValue) => {
    const currComponent = currentComponent;
    if (!currComponent) throw new Error('useRef must be called inside a component');
    const hooks = componentHooks.get(currComponent) || [];
    const id = currentHook;
    if (hooks[id] === undefined) {
        hooks[id] = { current: initialValue };
    }
    componentHooks.set(currComponent, hooks);
    currentHook++;
    return hooks[id];
};

export const useState = (initialValue) => {
    // Устанавливаем текущий компонент для хуков
    const currComponent = currentComponent;
    if (!currComponent) throw new Error('useState must be called inside a component');
    // Получаем все хуки для текущего компонента, если их нет - создаем пустой массив
    const hooks = componentHooks.get(currentComponent) || [];
    // Получаем индекс текущего хука
    const id = currentHook;

    // Инициализируем состояние, если его еще нет
    if (hooks[id] === undefined) hooks[id] = initialValue;
    // Функция для обновления состояния
    const setState = v => {
        if(typeof v === 'function') v = v(hooks[id]);
        hooks[id] = v;
        componentHooks.set(currComponent, hooks);
        renderApp();
    };
    // Увеличиваем индекс текущего хука
    currentHook++;
    // Сохраняем обновленные хуки для текущего компонента
    componentHooks.set(currentComponent, hooks);
    // Возвращаем текущее состояние и функцию для его обновления
    return [hooks[id], setState];
}

export const changed = (a, b) => {
    // Проверяем, изменились ли узлы
    // три критерия изменения: тип, значение для строк и чисел, тип компонента
    return typeof a !== typeof b ||
        (typeof a === 'string' && a !== b) ||
        a.type !== b.type; // || JSON.stringify(a.props) != JSON.stringify(b.props);
}

const updateAttributes = (domEl, newProps, oldProps) => {
    newProps = newProps || {};
    oldProps = oldProps || {};
    // Удаляем старые пропсы, которых нет в новых
    for (let key in oldProps) {
        if (!(key in newProps)) {
            // Очищаем свойство DOM-элемента
            domEl[key] = '';
            // Для стилей можно также сбросить: domEl.style.cssText = ''; но лучше по ключам
        }
    }
    // Устанавливаем новые или обновлённые пропсы
    for (let key in newProps) {
        if (oldProps[key] !== newProps[key]) {
            domEl[key] = newProps[key];
        }
    }
};

export const updateElement = (parent, newNode, oldNode, index = 0) => {
    // Фрагменты
    if (oldNode?.type === 'fragment') {
        const max = Math.max(newNode?.children?.length || 0, oldNode.children.length);
        for (let i = 0; i < max; i++) {
            updateElement(parent, newNode?.children?.[i], oldNode.children[i], index + i);
        }
        return;
    }
    if (newNode?.type === 'fragment') {
        const max = Math.max(newNode.children.length, oldNode?.children?.length || 0);
        for (let i = 0; i < max; i++) {
            updateElement(parent, newNode.children[i], oldNode?.children?.[i], index + i);
        }
        return;
    }

    // Нет нового узла → удаляем старый
    if (!newNode) {
        const domNode = parent.childNodes[index];
        if (domNode) {
            parent.removeChild(domNode);
            if (oldNode?.type && typeof oldNode.type === 'function') {
                componentHooks.delete(oldNode.type);
            }
        }
        return;
    }

    // Нет старого узла → вставляем новый
    if (!oldNode) {
        const newDomNode = render(newNode);
        const refNode = parent.childNodes[index];
        if (refNode) {
            parent.insertBefore(newDomNode, refNode);
        } else {
            parent.appendChild(newDomNode);
        }
        return;
    }

    // Текстовые узлы
    if (typeof newNode === 'string' || typeof newNode === 'number') {
        const domNode = parent.childNodes[index];
        if (typeof oldNode === 'string' || typeof oldNode === 'number') {
            if (newNode !== oldNode && domNode) {
                domNode.textContent = newNode;
            }
        } else {
            const newDomNode = render(newNode);
            if (domNode) {
                parent.replaceChild(newDomNode, domNode);
            } else {
                parent.appendChild(newDomNode);
            }
        }
        return;
    }

    // Типы разные → замена
    if (changed(newNode, oldNode)) {
        const newDomNode = render(newNode);
        const domNode = parent.childNodes[index];
        if (domNode) {
            parent.replaceChild(newDomNode, domNode);
        } else {
            parent.appendChild(newDomNode);
        }
        return;
    }

    // Типы одинаковые → обновляем атрибуты и детей
    const domEl = parent.childNodes[index];
    if (domEl) {
        updateAttributes(domEl, newNode.props, oldNode.props);
        const max = Math.max(newNode.children.length, oldNode.children.length);
        for (let i = 0; i < max; i++) {
            updateElement(domEl, newNode.children[i], oldNode.children[i], i);
        }
    }
};

export const renderApp = () => {
    currentHook = 0;
    currentComponent = App;
    // Рендерим приложение и создаем новую версию виртуального дерева элементов
    const newTree = App();
    // Обновляем реальный DOM на основе изменений между новым и старым деревом
    updateElement(rootEl, newTree, oldTree);
    // Сохраняем новое дерево как старое для следующего рендера
    oldTree = newTree;
    // Сбрасываем текущий компонент после рендера
    currentComponent = null;
}


export const createRoot = (_App, _rootEl) => {
    rootEl = _rootEl;
    App = _App;

    renderApp();
}