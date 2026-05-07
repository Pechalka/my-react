import { createElement } from './my-react';

// TODO: упростить парсинг

export const html = (strings, ...values) => {
    let result = '';
    for (let i = 0; i < strings.length; i++) {
        result += strings[i];
        if (i < values.length) result += `___VAL_${i}___`;
    }

     // 2️⃣ Парсим атрибуты
    const parseProps = (attrs, isNative) => {
        const props = {};
        const attrRegex = /([a-zA-Z0-9_$\-:]+)\s*=\s*(?:"([^"]*)"|___VAL_(\d+)___)/g;
        let match;
        while ((match = attrRegex.exec(attrs))) {
            let [, key, strVal, exprIdx] = match;
            // Нрмализация имени для событий в нативных элементах (onClick -> onclick)
            if (isNative && /^on[A-Z]/.test(key)) key = key.toLowerCase();
            // Определяем значение атрибута
            if (exprIdx !== undefined) {
                props[key] = values[Number(exprIdx)]; // достаем функцию onClick
            } else {
                // если строковое значение, оставляем как есть
                props[key] = strVal.replace(valRegex, (_, idx) => values[idx]);
                //strVal;
            }
        }
        return props;
    };

    const tagRegex = /^<([A-Za-z0-9_$\-]+|___VAL_\d+___)([^>]*)>([\s\S]*?)<\/\1>$/;
    const selfClosingTagRegex = /^<([A-Za-z0-9_$\-]+|___VAL_\d+___)([^>]*)\/>$/;
    const valRegex = /___VAL_(\d+)___/g;

// Парсит дочерние элементы из внутреннего содержимого тега.
// Обрабатывает смешанное содержимое: текст, теги, само-закрытые теги, подерживает вложения <ul>{items}</ul>.
const parseChildren = (inner) => {
    const children = [];
    let i = 0; // текущая позиция в строке
    let textBuffer = ''; // накопленный текст между тегами

    // Добавляет значение (строку, число, элемент, массив) в children
    const addValue = (value) => {
        if (Array.isArray(value)) {
            // Если массив – добавляем каждый элемент рекурсивно
            value.forEach(v => addValue(v));
        } else if (value != null && typeof value === 'object' && value.type !== undefined) {
            // Это виртуальный элемент (создан createElement)
            children.push(value);
        } else if (typeof value === 'string' || typeof value === 'number') {
            // Текстовый узел
            children.push(String(value));
        }
        // null, undefined, boolean и прочее игнорируем
    };

    // Сохраняет накопленный текст, разбивая его на плейсхолдеры и добавляя значения
    const flushText = () => {
        if (!textBuffer.trim()) {
            textBuffer = '';
            return;
        }
        // Ищем все плейсхолдеры ___VAL_数字___
        let lastIndex = 0;
        const parts = []; // части: строки и значения из values
        textBuffer.replace(valRegex, (match, idx, offset) => {
            const before = textBuffer.slice(lastIndex, offset);
            if (before) parts.push(before);
            const val = values[Number(idx)];
            parts.push(val);
            lastIndex = offset + match.length;
            return match;
        });
        if (lastIndex < textBuffer.length) {
            parts.push(textBuffer.slice(lastIndex));
        }
        // Каждую часть обрабатываем через addValue
        for (const part of parts) {
            addValue(part);
        }
        textBuffer = '';
    };

    // Основной цикл обхода строки
    while (i < inner.length) {
        // Если не тег – накапливаем текст
        if (inner[i] !== '<') {
            textBuffer += inner[i++];
            continue;
        }

        // Встретили '<' – сбрасываем текст
        flushText();

        // Проверка на самозакрывающийся тег
        if (inner.slice(i).match(/^<[^>]+\/>/)) {
            const end = inner.indexOf('>', i) + 1;
            const tagStr = inner.slice(i, end);
            children.push(parse(tagStr));
            i = end;
            continue;
        }

        // Парный тег – ищем соответствующий закрывающий с учётом вложенности
        let depth = 0;
        let start = i;

        while (i < inner.length) {
            if (
                inner[i] === '<' &&
                inner[i + 1] !== '/' &&
                !inner.slice(i).match(/^<[^>]+\/>/)
            ) {
                depth++;
            }
            if (inner[i] === '<' && inner[i + 1] === '/') {
                depth--;
            }
            i++;
            if (depth === 0 && inner[i - 1] === '>') break;
        }

        const tagStr = inner.slice(start, i);
        children.push(parse(tagStr));
    }

    // Обрабатываем остаток текста после последнего тега
    flushText();
    return children;
};

    const parse = (str) => {
        // само-закрытые теги <tag ... />
        let match = selfClosingTagRegex.exec(str);
        if (match) {
            // console.log('selfClosingTagRegex ', match)

            let [, type, attrs] = match;
            const valTypeMatch = /^___VAL_(\d+)___$/.exec(type);
            if (valTypeMatch) type = values[Number(valTypeMatch[1])];
            
            const props = parseProps(attrs, typeof type === 'string');

            // console.log('type ', type);
            // console.log('props ', props);

            return createElement(type, props);
        }

        // парные теги: <tag>...</tag>
        match = tagRegex.exec(str);
        if (match) {
            let [, type, attrs, inner] = match;
            // console.log('>>>', type, attrs, inner);

            // inner - внутреннее содержимое между тегами
            // определяем тип (строка или компонент)
            const valTypeMatch = /^___VAL_(\d+)___$/.exec(type);
            // если тип - плейсхолдер, достаем реальный тип из values
            if (valTypeMatch) type = values[Number(valTypeMatch[1])];
            
            // парсим атрибуты
            const props = parseProps(attrs, typeof type === 'string');
            
             // Парсим дочерние элементы (вложенные теги, компоненты, текст)
            // Используем функцию parseChildren для корректной обработки смешанного содержимого
            const children = parseChildren(inner);
             
            
            return createElement(type, props, ...children)
        }

        // простой текст
        return str.replace(valRegex, (_, idx) => values[idx]);
    }

    return parse(result.trim());
}