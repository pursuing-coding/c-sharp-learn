/**
 * runner.js — C# 代码在线运行器（本地轻量模拟执行）
 * 把 C# 代码翻译成等价 JS 后用 Function 执行
 */
function createSimulator() {

    async function run(code, inputs, entry) {
        let source;
        try {
            source = stripComments(code);
            validateSource(source);
        } catch (error) {
            const at = error.sourceOffset;
            const diagnostic = Number.isInteger(at) ? {
                line: code.slice(0, at).split('\n').length,
                column: at - code.lastIndexOf('\n', at - 1),
                start: at,
                end: error.sourceEnd ?? at + 1,
            } : undefined;
            return { output: '【语法检查错误】' + error.message, status: 'error', diagnostic, kind: 'compile' };
        }
        try {
            return simulate(source, inputs || [], entry);
        } catch (e) {
            return { output: '【运行错误】' + (e.message || String(e)), status: 'error' };
        }
    }

    function sourceError(message, start, end) {
        const error = new Error(message);
        error.sourceOffset = start;
        error.sourceEnd = end;
        return error;
    }

    function validateSource(source) {
        const syntax = maskLiterals(source);
        const bracketPairs = { ')': '(', ']': '[', '}': '{' };
        const stack = [];
        for (let index = 0; index < syntax.length; index++) {
            const char = syntax[index];
            if ('([{'.includes(char)) stack.push({ char, index });
            if (!Object.hasOwn(bracketPairs, char)) continue;
            if (stack.pop()?.char !== bracketPairs[char]) throw sourceError('这个闭合括号没有对应的开头。', index);
        }
        const opening = stack.at(-1);
        if (opening) throw sourceError('这个括号还没有闭合。', opening.index);

        for (const call of syntax.matchAll(/\bConsole\s*\.\s*Write(?:Line)?\s*\(/g)) {
            const end = matchingParenthesis(syntax, call.index + call[0].length - 1);
            if (end >= 0 && /^(?:\s*$|\s*[}]|\s+(?:Console\b|else\b|return\b))/.test(syntax.slice(end + 1))) {
                throw sourceError('输出语句末尾缺少分号 ;', end, end + 1);
            }
        }
        for (const declaration of syntax.matchAll(/\b(int|double|bool|char|float|string)(\s*\[\s*\])?\s+([A-Za-z_]\w*)\s*=/g)) {
            const [match, type, array, name] = declaration;
            if (type === 'string' && !array) continue;
            // The masked source has the same indices as the submitted code.
            const valueOffset = declaration.index + match.length;
            const tail = source.slice(valueOffset);
            const quoted = tail.match(/^\s*(?=\$?")/);
            if (!quoted) continue;
            const start = valueOffset + quoted[0].length;
            const end = literalEnd(source, start);
            if (/^\s*(?:;|$)/.test(source.slice(end))) {
                throw sourceError('类型不匹配：不能把文本赋给 ' + type + (array ? '[]' : '') + ' 变量 ' + name, start, end);
            }
        }
    }

    function simulate(csharpCode, inputs, entry) {
        const translated = translateToJs(csharpCode, entry);
        const output = [];
        let outputLength = 0;
        let pendingInput;
        function write(args, suffix) {
            const text = args.map(formatArg).join('') + suffix;
            outputLength += text.length;
            if (outputLength > 20_000) throw new Error('输出超过 20,000 字符');
            output.push(text);
        }
        const __out = (...args) => write(args, '\n');
        const __outNoNl = (...args) => write(args, '');

        // Console.ReadLine support: __readline() returns next input from queue
        let inputIndex = 0;
        const needsInput = Symbol('needsInput');
        const __readline = () => {
            if (inputIndex < inputs.length) return inputs[inputIndex++];
            pendingInput ??= output.join('');
            throw needsInput;
        };

        let fn;
        try {
            fn = new Function('__out', '__outNoNl', '__readline', '__intDiv', '__parseInt', '__parseDouble', '__format', '__join', '__replace', '__substring', '__array', translated.code);
        } catch (error) {
            return { output: '【语法检查错误】' + error.message, status: 'error', kind: 'compile' };
        }
        try {
            fn(__out, __outNoNl, __readline, intDivide, parseInt32, parseDouble, formatArg,
                (separator, values) => values.join(separator), replaceString, substring, fixedArray);
        } catch (e) {
            if (pendingInput !== undefined) return { output: pendingInput, status: 'input' };
            output.push('【运行时错误】' + (e.message || String(e)) + '\n');
            return { output: output.join(''), status: 'error' };
        }
        return pendingInput === undefined
            ? { output: output.join(''), status: 'success' }
            : { output: pendingInput, status: 'input' };
    }

    function intDivide(left, right) {
        if (right === 0) throw new Error('整数不能除以 0');
        return Math.trunc(left / right);
    }

    function substring(text, start, length = text.length - start) {
        if (!Number.isInteger(start) || !Number.isInteger(length) || start < 0 || length < 0 || start + length > text.length) {
            throw new Error('Substring 的起点或长度超出了字符串范围');
        }
        return text.slice(start, start + length);
    }

    function fixedArray(values) {
        function checkIndex(key) {
            if (typeof key === 'string' && /^-?\d+$/.test(key) && (Number(key) < 0 || Number(key) >= values.length)) {
                throw new Error('数组下标超出范围：' + key);
            }
        }
        return new Proxy(values, {
            get(array, key, receiver) {
                checkIndex(key);
                return Reflect.get(array, key, receiver);
            },
            set(array, key, value, receiver) {
                checkIndex(key);
                return Reflect.set(array, key, value, receiver);
            },
        });
    }

    function parseInt32(value) {
        if (!/^[+-]?\d+$/.test(String(value ?? '').trim())) throw new Error('输入不是有效的整数');
        const number = Number(value);
        if (number < -2147483648 || number > 2147483647) throw new Error('整数超出 int 范围');
        return number;
    }

    function parseDouble(value) {
        const text = String(value ?? '').trim();
        if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(text)) throw new Error('输入不是有效的数字');
        return Number(text);
    }

    function replaceString(text, search, replacement) {
        if (!search) throw new Error('查找的字符串不能为空');
        return text.replaceAll(search, () => replacement ?? '');
    }

    function formatArg(v) {
        if (v === null || v === undefined) return '';
        if (typeof v === 'boolean') return v ? 'True' : 'False';
        return String(v);
    }

    // ===== Translation Pipeline =====
    function translateToJs(code, entry) {
        let js = code;

        // 2. Strip using statements
        js = js.replace(/^\s*using\s+[A-Za-z_]\w*(?:\.[A-Za-z_]\w*)*\s*;\s*/gm, '');

        // 3. Extract ALL class blocks, translate each to JS class
        const classBlocks = extractAllClasses(js);

        // 4. Find the "Program" class (has Main), extract Main body
        let mainBody = null;
        let overloads;
        let otherCode = '';
        for (const cb of classBlocks) {
            if (cb.isProgram) {
                mainBody = cb.mainBody;
                overloads = cb.overloads;
            }
            otherCode += cb.jsCode + '\n';
        }

        // 5. Translate Main body
        if (mainBody === null && classBlocks.length) throw new Error('没有找到 Main 方法');
        const mainJs = translateStatements(entry ?? mainBody ?? js, '', new Map(), overloads);

        // 6. Translate other class code (methods already translated in extractAllClasses)
        // But we still need to translate statements inside method bodies that weren't handled
        // Actually extractAllClasses already calls translateStatements on method bodies

        const finalJs = `${otherCode}\n${mainJs}`;
        return { code: finalJs };
    }

    // ===== Extract All Classes =====
    function extractAllClasses(code) {
        const blocks = [];

        // First, strip out interface blocks entirely (JS doesn't need them)
        // Use regex to find `interface Name { ... }` and remove them
        let codeWithoutInterfaces = code;
        const ifaceRegex = /\binterface\s+\w+\s*\{/g;
        let im;
        let declarationText = maskLiterals(codeWithoutInterfaces);
        while ((im = ifaceRegex.exec(declarationText)) !== null) {
            const braceStart = im.index + im[0].length - 1;
            const braceEnd = findMatchingBrace(codeWithoutInterfaces, braceStart);
            if (braceEnd === -1) break;
            codeWithoutInterfaces =
                codeWithoutInterfaces.substring(0, im.index) +
                codeWithoutInterfaces.substring(braceEnd + 1);
            declarationText = maskLiterals(codeWithoutInterfaces);
            ifaceRegex.lastIndex = im.index;
        }

        // Also strip enum blocks (JS doesn't need them, but enum variable usage should still work)
        // Actually keep enums — they become objects. Skip for now.

        // Also strip `: InterfaceName` from class declarations where base is an interface
        // (interfaces were already removed, so any remaining base class name that doesn't
        //  have a class definition is an interface)
        const knownClasses = new Set();
        const classScanRegex = /\bclass\s+(\w+)/g;
        let scm;
        while ((scm = classScanRegex.exec(declarationText)) !== null) knownClasses.add(scm[1]);

        let m;

        // Parse each class, collect its fields
        const classFields = {}; // className → [field names]
        const classRegex2 = /\bclass\s+(\w+)(?:\s*:\s*(\w+))?\s*\{/g;
        while ((m = classRegex2.exec(declarationText)) !== null) {
            const className = m[1];
            let baseClass = m[2] || null;
            // If base is not a known class, it's an interface — strip it
            if (baseClass && !knownClasses.has(baseClass)) baseClass = null;
            const braceStart = m.index + m[0].length - 1;
            const braceEnd = findMatchingBrace(codeWithoutInterfaces, braceStart);
            if (braceEnd === -1) continue;
            const body = codeWithoutInterfaces.substring(braceStart + 1, braceEnd);
            const fields = [];
            body.replace(/public\s+(?:int|double|string|bool|char)\s+(\w+)\s*;/g, (match, name) => { fields.push(name); return ''; });
            classFields[className] = { own: fields, base: baseClass };
            classRegex2.lastIndex = braceEnd + 1;
        }

        // Now actually translate each class
        const classRegex3 = /\bclass\s+(\w+)(?:\s*:\s*(\w+))?\s*\{/g;
        while ((m = classRegex3.exec(declarationText)) !== null) {
            const className = m[1];
            let baseClass = m[2] || null;
            if (baseClass && !knownClasses.has(baseClass)) baseClass = null;
            const braceStart = m.index + m[0].length - 1;
            const braceEnd = findMatchingBrace(codeWithoutInterfaces, braceStart);
            if (braceEnd === -1) continue;
            const body = codeWithoutInterfaces.substring(braceStart + 1, braceEnd);

            // Collect all accessible fields (own + inherited from base chain)
            const accessibleFields = [];
            let curClass = className;
            const seen = new Set();
            while (curClass && classFields[curClass] && !seen.has(curClass)) {
                seen.add(curClass);
                classFields[curClass].own.forEach(f => { if (!accessibleFields.includes(f)) accessibleFields.push(f); });
                curClass = classFields[curClass].base;
            }

            const isProgram = /\bstatic\s+(?:void|int)\s+Main\s*\(/.test(maskLiterals(body));
            const result = parseClassBody(body, className, baseClass, isProgram, accessibleFields);
            blocks.push({ ...result, className, baseClass });
            classRegex3.lastIndex = braceEnd + 1;
        }
        const named = new Map(blocks.map(block => [block.className, block]));
        const ordered = [];
        const seen = new Set();
        const visiting = new Set();
        function visit(block) {
            if (seen.has(block.className)) return;
            if (visiting.has(block.className)) throw new Error('继承关系不能形成循环');
            visiting.add(block.className);
            const base = named.get(block.baseClass);
            if (base) visit(base);
            seen.add(block.className);
            visiting.delete(block.className);
            ordered.push(block);
        }
        blocks.forEach(visit);
        return ordered;
    }

    function parseClassBody(body, className, baseClass, isProgram, accessibleFields) {
        let mainBody = '';

        // Extract public fields (own fields only — inherited handled via accessibleFields)
        const fields = [];
        const stripped = body;
        for (const [, type, name] of maskLiterals(body).matchAll(/\bpublic\s+(int|double|string|bool|char)\s+(\w+)\s*;/g)) {
            fields.push({ type, name });
        }

        // Extract methods
        const methodRegex = /(?:public|private|protected|static)?\s*(?:virtual|override|abstract)?\s*(?:public|private|protected|static)?\s*((?:int|double|string|void|bool|char|[A-Z]\w*)(?:\s*\[\s*\])?)\s+(\w+)\s*\(([^)]*)\)\s*\{/g;
        let m;
        const methods = [];
        const declarations = maskLiterals(stripped);
        while ((m = methodRegex.exec(declarations)) !== null) {
            const methodName = m[2];
            const params = m[3];
            const braceStart = m.index + m[0].length - 1;
            const braceEnd = findMatchingBrace(stripped, braceStart);
            if (braceEnd === -1) continue;
            const methodBody = stripped.substring(braceStart + 1, braceEnd);

            const jsParams = params.split(',')
                .map(p => p.trim().split(/\s+/).at(-1))
                .filter(p => p.length > 0)
                .join(', ');

            if (isProgram && methodName === 'Main') {
                mainBody = methodBody;
            } else {
                const signature = params.split(',').map(p => p.trim().split(/\s+/).slice(0, -1).join('').trim()).filter(Boolean);
                methods.push({ name: methodName, params: jsParams, signature, source: methodBody, typedParams: params });
            }
            methodRegex.lastIndex = braceEnd + 1;
        }

        // Extract constructor (按实际类名匹配)
        const ctorRegex2 = new RegExp('public\\s+' + className + '\\s*\\(([^)]*)\\)\\s*\\{', 'g');
        let ctorMatch;
        let ctorBody = '';
        let ctorParams = '';
        while ((ctorMatch = ctorRegex2.exec(declarations)) !== null) {
            const typedParams = ctorMatch[1];
            const braceStart = ctorMatch.index + ctorMatch[0].length - 1;
            const braceEnd = findMatchingBrace(stripped, braceStart);
            if (braceEnd === -1) continue;
            ctorBody = stripped.substring(braceStart + 1, braceEnd);
            ctorParams = typedParams.split(',')
                .map(p => p.trim().replace(/^(?:int|double|string|bool|char)\s+/, '').trim())
                .filter(p => p.length > 0)
                .join(', ');
            ctorBody = translateStatements(ctorBody, typedParams, new Map(), undefined, accessibleFields);
            ctorRegex2.lastIndex = braceEnd + 1;
        }

        if (isProgram) {
            const { jsCode, overloads } = emitProgramMethods(methods);
            return { isProgram: true, mainBody, jsCode, overloads };
        }

        // Generate JS class
        let cls = `class ${className}` + (baseClass ? ` extends ${baseClass}` : '') + ` {\n`;

        // Constructor
        if (fields.length > 0 || ctorBody) {
            cls += `  constructor(${ctorParams}) {\n`;
            if (baseClass) cls += `    super();\n`;
            fields.forEach(({ name, type }) => cls += `    this.${name} = ${defaultValue(type)};\n`);
            if (ctorBody) cls += `    ${ctorBody}\n`;
            cls += `  }\n`;
        }

        // Methods - add this. prefix for all accessible field references
        methods.forEach(meth => {
            const body = translateStatements(meth.source, meth.typedParams, new Map(), undefined, accessibleFields);
            cls += `  ${meth.name}(${meth.params}) {${body}}\n`;
        });

        cls += `}\n`;
        return { isProgram: false, mainBody: '', jsCode: cls };
    }

    // ===== Statement Translation =====
    function emitProgramMethods(methods) {
        const groups = new Map();
        for (const method of methods) {
            if (!groups.has(method.name)) groups.set(method.name, []);
            groups.get(method.name).push(method);
        }
        const overloads = new Map([...groups].filter(([, variants]) => variants.length > 1));
        for (const [name, variants] of overloads) {
            variants.forEach((method, index) => { method.alias = '__overload_' + name + '_' + index; });
        }
        let jsCode = methods.map(method => {
            const body = translateStatements(method.source, method.typedParams, new Map(), overloads);
            return `function ${method.alias ?? method.name}(${method.params}) {${body}}\n`;
        }).join('');
        for (const [name, variants] of overloads) {
            const choices = [...variants].sort((left, right) =>
                left.signature.filter(type => type === 'double').length - right.signature.filter(type => type === 'double').length);
            const branches = choices.map(({ signature, alias }) => {
                const predicates = signature.map((type, i) => {
                    const argument = '__args[' + i + ']';
                    if (type === 'int') return 'Number.isInteger(' + argument + ')';
                    if (type === 'double' || type === 'float') return 'typeof ' + argument + ' === "number"';
                    if (type === 'bool') return 'typeof ' + argument + ' === "boolean"';
                    if (type === 'string' || type === 'char') return 'typeof ' + argument + ' === "string"';
                    if (type.endsWith('[]')) return 'Array.isArray(' + argument + ')';
                    return argument + ' instanceof ' + type;
                });
                return 'if (' + ['__args.length === ' + signature.length, ...predicates].join(' && ') + ') return ' + alias + '(...__args);';
            });
            jsCode += `function ${name}(...__args) {${branches.join('\n')}\nthrow new Error("找不到适用的 ${name} 重载");}\n`;
        }
        return { jsCode, overloads };
    }

    function matchingParenthesis(source, start) {
        let depth = 0;
        for (let index = start; index < source.length; index++) {
            if (source[index] === '(') depth++;
            if (source[index] === ')' && --depth === 0) return index;
        }
        return -1;
    }

    function callArgumentTypes(source, start, end, types, literals) {
        const parameters = [];
        let boundary = start;
        let depth = 0;
        for (let index = start; index <= end; index++) {
            const char = source[index];
            if (index === end || (char === ',' && depth === 0)) {
                const part = source.slice(boundary, index).trim();
                if (!part) return parameters;
                const literal = part.match(/^\uE000(\d+)\uE001$/);
                const kind = literal ? (literals[literal[1]].startsWith("'") ? 'char' : 'string')
                    : /^(?:true|false)$/.test(part) ? 'bool' : types.get(part) ?? arithmeticType(part, types);
                parameters.push(kind);
                boundary = index + 1;
            } else {
                if ('([{'.includes(char)) depth++;
                if (')]}'.includes(char)) depth--;
            }
        }
        return parameters;
    }

    function resolveOverloads(code, types, literals, overloads) {
        if (!overloads?.size) return code;
        return code.replace(/(?<![\w.$])(\w+)(?=\s*\()/g, (match, name, offset) => {
            const variants = overloads.get(name);
            if (!variants) return match;
            const start = code.indexOf('(', offset + name.length);
            const end = matchingParenthesis(code, start);
            if (end === -1) return match;
            const args = callArgumentTypes(code, start + 1, end, types, literals);
            if (args.includes(undefined)) return match;
            const ranked = variants.filter(method => method.signature.length === args.length)
                .map(method => ({
                    method,
                    rank: method.signature.reduce((score, type, index) => score + (type === args[index] ? 0
                        : type === 'double' && ['int', 'float'].includes(args[index]) ? 1 : Infinity), 0),
                })).sort((a, b) => a.rank - b.rank);
            return ranked[0]?.rank < (ranked[1]?.rank ?? Infinity) ? ranked[0].method.alias : match;
        });
    }

    function defaultValue(type) {
        return { int: '0', double: '0', bool: 'false', char: '"\\0"' }[type] ?? 'null';
    }

    function translateStatements(code, parameters = '', inheritedTypes = new Map(), overloads, fields = []) {
        const literals = [];
        let js = '';
        for (let i = 0; i < code.length;) {
            const end = literalEnd(code, i);
            if (end === i) { js += code[i++]; continue; }
            js += `\uE000${literals.length}\uE001`;
            literals.push(code.slice(i, end));
            i = end;
        }
        const types = new Map(inheritedTypes);
        for (const [, type, array, name, initial] of `${parameters};${js}`.matchAll(/\b(int|double|string|bool|char|var|float)(\s*\[\s*\])?\s+([A-Za-z_]\w*)(?:\s*=\s*([^;\n]+))?/g)) {
            types.set(name, type === 'var' ? arithmeticType(initial?.trim() ?? '', types) : type + (array ? '[]' : ''));
            const literal = initial?.trim().match(/^\uE000(\d+)\uE001$/);
            const isText = literal && !literals[literal[1]].startsWith("'");
            if (literal && (array || (isText && !['string', 'var'].includes(type)))) {
                throw new Error('类型不匹配：不能把文本赋给 ' + type + (array ? '[]' : '') + ' 变量 ' + name);
            }
            for (const [, next] of (initial ?? '').matchAll(/,\s*([A-Za-z_]\w*)\s*=/g)) types.set(next, type);
        }
        for (const condition of js.matchAll(/\b(?:if|while)\s*\(\s*([^()]+)\s*\)/g)) {
            if (arithmeticType(condition[1], types)) throw new Error('条件表达式必须是 bool 值');
        }
        js = resolveOverloads(js, types, literals, overloads);

        // const int X = val; → const X = val;
        js = js.replace(/\bconst\s+(?:int|double|string|bool|char)\s+(\w+)\s*=/g, 'const $1 =');

        // Variable declarations
        js = js.replace(/\b(int|double|string|bool|char)\s+(\w+)\s*=/g, 'let $2 =');
        js = js.replace(/\b(int|double|string|bool|char)\s+(\w+)\s*;/g, 'let $2;');

        // Custom type variable declarations
        js = js.replace(/\b[A-Z]\w*\s+(\w+)\s*=/g, 'let $1 =');
        js = js.replace(/\b([A-Z]\w*)\s+(\w+)\s*;(?!\s*[=:])/g, 'let $2;');
        // Custom type array declaration: Student[] students = ... → let students = ...
        js = js.replace(/\b([A-Z]\w*)\[\]\s+(\w+)\s*=/g, 'let $2 =');
        // Custom type assignment from array index: Student best = students[0]; → let best = students[0];
        js = js.replace(/\b([A-Z]\w*)\s+(\w+)\s*=\s*(\w+)\s*\[/g, 'let $2 = $3[');

        // Array declaration with initializer: int[] x = { ... }; → let x = [...];
        js = js.replace(/\b(?:int|double|string|bool|char)\s*\[\s*\]\s+(\w+)\s*=\s*\{([^{}]*)\}/g, 'let $1 = __array([$2])');
        // Explicit and inferred array creation with the same initializer syntax.
        js = js.replace(/\bnew\s*(?:(?:int|double|string|bool|char)\s*)?\[\s*\]\s*\{([^{}]*)\}/g, '__array([$1])');
        // Array declaration other: int[] x = expr; → let x = expr;
        js = js.replace(/\b(?:int|double|string|bool|char)\s*\[\s*\]\s+(\w+)\s*=/g, 'let $1 =');
        const listType = '(?:System\\.Collections\\.Generic\\.)?List\\s*<\\s*\\w+\\s*>';
        const lists = new Set();
        for (const [, name] of `${parameters};${js}`.matchAll(new RegExp(listType + '\\s+(\\w+)', 'g'))) lists.add(name);
        for (const [, name] of js.matchAll(new RegExp('\\bvar\\s+(\\w+)\\s*=\\s*new\\s+' + listType, 'g'))) lists.add(name);
        js = js.replace(new RegExp(listType + '\\s+(\\w+)\\s*=', 'g'), 'let $1 =');
        js = js.replace(new RegExp('\\bnew\\s+' + listType + '\\s*(?:\\(\\s*\\))?\\s*\\{', 'g'), '[');
        js = js.replace(new RegExp('\\bnew\\s+' + listType + '\\s*\\(\\s*\\)', 'g'), '[]');
        // Array initializer closing } → ] (find balanced)
        js = convertArrayInitClosing(js);
        // new int[n] / new Student[n] → new Array(n)
        js = js.replace(/\bnew\s+(int|double|string|bool|char|[A-Z]\w*)\[\s*(\w+)\s*\]/g, (_, type, length) => {
            return `__array(new Array(${length}).fill(${defaultValue(type)}))`;
        });

        // foreach → for...of (支持基本类型和自定义类型)
        js = js.replace(/\bforeach\s*\(\s*(?:int|double|string|bool|char|[A-Z]\w*)\s+(\w+)\s+in\s+(\w+)\s*\)/g,
            'for (const $1 of $2)');

        // nums.Add(x) → nums.push(x)
        js = js.replace(/(\w+)\.Add\s*\(/g, (match, name) => lists.has(name) ? name + '.push(' : match);
        // nums.Count → nums.length
        js = js.replace(/(\w+)\.Count\b/g, (match, name) => lists.has(name) ? name + '.length' : match);

        // String methods
        js = js.replace(/\.ToUpper\(\)/g, '.toUpperCase()');
        js = js.replace(/\.ToLower\(\)/g, '.toLowerCase()');
        js = js.replace(/\.Contains\(/g, '.includes(');
        js = js.replace(/([A-Za-z_]\w*|\uE000\d+\uE001)((?:\.(?:toUpperCase|toLowerCase)\(\))*)\.Replace\s*\(\s*([^,()]+),\s*([^()]+)\)/g, '__replace($1$2, $3, $4)');
        js = js.replace(/\.Replace\(/g, '.replaceAll(');
        js = js.replace(/(?<![.\w$])(\w+|\uE000\d+\uE001)\.Substring\s*\(/g, '__substring($1, ');
        js = js.replace(/\.Length\b/g, '.length');
        js = js.replace(/\.Split\s*\(/g, '.split(');
        js = js.replace(/\bstring\.Join\s*\(/g, '__join(');

        js = js.replace(/\bint\.Parse\s*\(/g, '__parseInt(');
        js = js.replace(/\bdouble\.Parse\s*\(/g, '__parseDouble(');

        // .ToString() → .toString()
        js = js.replace(/\.ToString\(\)/g, '.toString()');

        js = js.replace(/\bConsole\s*\.\s*(WriteLine|Write|ReadLine)\s*(?=\()/g, (_, method) => ({
            WriteLine: '__out', Write: '__outNoNl', ReadLine: '__readline'
        })[method]);

        // virtual/override 关键字：模拟器用 JS 原生方法分派，直接去掉这两个修饰符
        js = js.replace(/\bvirtual\s+/g, '');
        js = js.replace(/\boverride\s+/g, '');

        js = translateDivision(js, types);

        // Object initializer: new Student { Name = "x", Score = 85 }
        // → (() => { const __o = new Student(); __o.Name = "x"; __o.Score = 85; return __o; })()
        js = js.replace(/new\s+([A-Z]\w*)\s*\{([^{}]*?)\}/g, (match, cls, props) => {
            const assigns = props.split(',').map(a => a.trim()).filter(a => a.length > 0);
            const stmts = assigns.map(a => {
                const eq = a.indexOf('=');
                if (eq === -1) return '';
                const field = a.substring(0, eq).trim();
                const val = a.substring(eq + 1).trim();
                return `__o.${field} = ${val};`;
            }).join(' ');
            return `(()=>{const __o=new ${cls}();${stmts} return __o;})()`;
        });
        js = js.replace(/(\uE000(\d+)\uE001)\s*\+\s*([A-Za-z_]\w*(?:\.\w+)*)(?![\w.])(?!\s*\()/g,
            (match, literal, index, value) => literals[index].startsWith("'") ? match : literal + ' + __format(' + value + ')');
        const unshadowedFields = fields.filter(name => !types.has(name)
            && !parameters.split(',').some(param => param.trim().split(/\s+/).at(-1) === name));
        for (const name of unshadowedFields) {
            js = js.replace(new RegExp('(?<![.\\w$])' + name + '\\b(?!\\s*\\()', 'g'), 'this.' + name);
        }

        return js.replace(/\uE000(\d+)\uE001/g, (_, index) => {
            const literal = literals[index];
            return literal.startsWith('$"') ? translateInterpolation(literal, types, overloads, unshadowedFields) : literal;
        });
    }

    const number = '(?:\\d+(?:\\.\\d*)?|\\.\\d+)(?:[eE][+-]?\\d+)?';
    const atom = '(?:' + number + '|[A-Za-z_]\\w*(?:\\[\\s*\\w+\\s*\\])?|\\uE010\\d+\\uE011)';
    const signedAtom = '[+-]?\\s*' + atom;
    const arithmetic = signedAtom + '(?:\\s*[+*/%\\-]\\s*' + signedAtom + ')*';

    function numericType(operand, types) {
        const value = operand.trim().replace(/^[+-]\s*/, '');
        if (/^\d+$/.test(value)) return 'int';
        if (new RegExp('^' + number + '$').test(value)) return 'double';
        const item = value.match(/^(\w+)\s*\[/);
        if (item) return types.get(item[1])?.match(/^(int|double|float)\[\]$/)?.[1];
        const type = types.get(value);
        return ['int', 'float', 'double'].includes(type) ? type : undefined;
    }

    function arithmeticType(expression, types) {
        const value = expression.trim().replace(/^\(([^()]*)\)$/, '$1');
        if (!new RegExp('^' + arithmetic + '$').test(value)) return undefined;
        const parts = value.match(new RegExp(signedAtom, 'g'));
        const inferred = parts.map(part => numericType(part, types));
        if (inferred.includes(undefined)) return undefined;
        return inferred.every(type => type === 'int') ? 'int' : 'double';
    }

    function translateDivision(code, types) {
        const chain = new RegExp(`(?<![\\w.$\\uE000])${atom}(?:\\s*[*/%]\\s*${signedAtom})+(?![\\w.$\\uE001(])`, 'g');
        const token = new RegExp('[*/%]|' + signedAtom, 'g');
        const numericGroups = [];
        const group = new RegExp(`(?<![\\w.$\\uE000])\\(\\s*(${arithmetic})\\s*\\)`, 'g');

        function translateChains(source) {
            return source.replace(chain, expression => {
                if (!expression.includes('/')) return expression;
                const tokens = expression.match(token).map(part => part.trim());
                let combined = tokens[0];
                let type = numericType(combined, types);
                for (let i = 1; i < tokens.length; i += 2) {
                    const operator = tokens[i];
                    const right = tokens[i + 1];
                    const rightType = numericType(right, types);
                    if (!type || !rightType) return expression;
                    const bothIntegers = type === 'int' && rightType === 'int';
                    combined = operator === '/' && bothIntegers
                        ? `__intDiv(${combined}, ${right})` : `(${combined} ${operator} ${right})`;
                    type = bothIntegers ? 'int' : 'double';
                }
                return combined;
            });
        }

        let previous;
        do {
            previous = code;
            code = previous.replace(group, (match, expression) => {
                const type = arithmeticType(expression, types);
                if (!type) return match;
                const placeholder = `\uE010${numericGroups.length}\uE011`;
                numericGroups.push('(' + translateChains(expression) + ')');
                types.set(placeholder, type);
                return placeholder;
            });
        } while (code !== previous);

        function restore(source) {
            return source.replace(/\uE010(\d+)\uE011/g, (_, index) => restore(numericGroups[index]));
        }
        return restore(translateChains(code));
    }

    /**
     * Convert array initializer closing brace } to ] for arrays declared with `let x = [`.
     * Walks the code tracking `let X = [` openings and matches their closing `}`.
     */
    function convertArrayInitClosing(code) {
        let result = '';
        let i = 0;
        const stack = []; // track positions where we expect ] vs }
        while (i < code.length) {
            // Skip strings
            if (code[i] === '"' || code[i] === '`' || code[i] === '\'') {
                const q = code[i]; result += code[i++];
                while (i < code.length && code[i] !== q) {
                    if (code[i] === '\\' && i+1 < code.length) { result += code[i]+code[i+1]; i+=2; continue; }
                    result += code[i++];
                }
                if (i < code.length) result += code[i++];
                continue;
            }
            // 检测 `[`：数组初始化器起始（栈上下文由下方统一维护）
            if (code[i] === '[') {
                stack.push('arr');
                result += code[i++];
                continue;
            }
            if (code[i] === '{') {
                stack.push('brace');
                result += code[i++];
                continue;
            }
            if (code[i] === '(') {
                stack.push('paren');
                result += code[i++];
                continue;
            }
            if (code[i] === ']' || code[i] === ')' ) {
                stack.pop();
                result += code[i++];
                continue;
            }
            if (code[i] === '}') {
                const top = stack[stack.length - 1];
                if (top === 'arr') {
                    // This } closes an array initializer → replace with ]
                    stack.pop();
                    result += ']';
                    i++;
                    continue;
                } else if (top === 'brace') {
                    stack.pop();
                }
                result += code[i++];
                continue;
            }
            result += code[i++];
        }
        return result;
    }

    function maskLiterals(code) {
        let result = '';
        for (let i = 0; i < code.length;) {
            const end = literalEnd(code, i);
            if (end === i) { result += code[i++]; continue; }
            result += code.slice(i, end).replace(/[^\n]/g, ' ');
            i = end;
        }
        return result;
    }

    function literalEnd(code, start) {
        const interpolated = code[start] === '$' && code[start + 1] === '"';
        const quoteStart = start + Number(interpolated);
        const quote = code[quoteStart];
        if (quote !== '"' && quote !== "'") return start;
        for (let i = quoteStart + 1; i < code.length; i++) {
            if (code[i] === '\\') { i++; continue; }
            if (code[i] === quote) return i + 1;
            if (interpolated && code[i] === '{') {
                if (code[i + 1] === '{') { i++; continue; }
                const end = findMatchingBrace(code, i);
                if (end < 0) break;
                i = end;
            }
        }
        throw sourceError('字符串缺少结束引号或插值括号', start);
    }

    function translateInterpolation(literal, types, overloads, fields) {
        const text = literal.slice(2, -1);
        let result = '';
        for (let i = 0; i < text.length; i++) {
            const char = text[i];
            const next = text[i + 1];
            if (char === '\\') {
                result += char + next;
                i++;
            } else if ((char === '{' || char === '}') && next === char) {
                result += char === '{' && text[i - 1] === '$' ? '\\{' : char;
                i++;
            } else if (char === '{') {
                const end = findMatchingBrace(text, i);
                if (end < 0) throw new Error('插值表达式缺少右括号');
                const expression = translateStatements(text.slice(i + 1, end), '', types, overloads, fields);
                result += '${__format(' + expression + ')}';
                i = end;
            } else {
                result += char === '`' ? '\\`' : char;
            }
        }
        return '`' + result + '`';
    }

    function stripComments(code, onComment = () => {}) {
        let result = '';
        for (let i = 0; i < code.length;) {
            const end = literalEnd(code, i);
            if (end !== i) {
                result += code.slice(i, end);
                i = end;
                continue;
            }
            if (code.startsWith('//', i)) {
                const newline = code.indexOf('\n', i);
                const end = newline < 0 ? code.length : newline;
                onComment(code.slice(i + 2, end));
                result += code.slice(i, end).replace(/[^\r\n]/g, ' ');
                i = end;
            } else if (code.startsWith('/*', i)) {
                const closing = code.indexOf('*/', i + 2);
                if (closing < 0) throw sourceError('块注释缺少结束符 */', i, i + 2);
                const comment = code.slice(i + 2, closing);
                onComment(comment);
                result += code.slice(i, closing + 2).replace(/[^\r\n]/g, ' ');
                i = closing + 2;
            } else {
                result += code[i++];
            }
        }
        return result;
    }

    function findMatchingBrace(code, start) {
        let depth = 0;
        for (let i = start; i < code.length;) {
            const end = literalEnd(code, i);
            if (end !== i) { i = end; continue; }
            if (code[i] === '{') depth++;
            else if (code[i] === '}' && --depth === 0) return i;
            i++;
        }
        return -1;
    }

    function hasComment(code) {
        let found = false;
        try { stripComments(code, comment => { found ||= Boolean(comment.trim()); }); }
        catch { return false; }
        return found;
    }

    function normalizeOutput(text) {
        // 规范化：统一换行为 \n → 合并连续空白为单个空格（但保留换行）→ 去首尾空白
        // 这样对"多了个空行""行尾多了空格""中间多打了个空格"等小白常见笔误容错
        return text.replace(/\r\n/g, '\n')
                        .replace(/[ \t]+/g, ' ')        // 连续空格/制表符 → 单空格
                        .replace(/ *\n */g, '\n')        // 换行两侧空格去掉
                        .replace(/\n{2,}/g, '\n')        // 连续空行 → 单换行
                        .trim();
    }

    function checkOutput(actual, expected) {
        return normalizeOutput(actual) === normalizeOutput(expected);
    }

    function inspect(code) {
        const source = stripComments(code);
        const expressions = [];
        for (let index = 0; index < source.length;) {
            const end = literalEnd(source, index);
            if (end === index) index++;
            else {
                if (source.startsWith('$"', index)) {
                    for (let cursor = index + 2; cursor < end - 1; cursor++) {
                        if (source[cursor] === '\\' || source.startsWith('{{', cursor)) { cursor++; continue; }
                        if (source[cursor] !== '{') continue;
                        const closing = findMatchingBrace(source, cursor);
                        expressions.push(maskLiterals(stripComments(source.slice(cursor + 1, closing))));
                        cursor = closing;
                    }
                }
                index = end;
            }
        }
        const masked = maskLiterals(source);
        return {
            withoutComments: source,
            masked,
            code: [masked, ...expressions].join('\n'),
            interpolation: expressions.length > 0,
        };
    }

    return { run, checkOutput, normalizeOutput, hasComment, inspect };
}

const CodeRunner = (() => {
    const simulator = createSimulator();

    function frameRunner(source) {
        window.addEventListener('message', event => {
            if (event.source !== parent || event.data?.type !== 'run') return;
            let worker;
            let url = '';
            const cleanup = () => {
                if (worker) worker.terminate();
                if (url) URL.revokeObjectURL(url);
            };
            const send = result => { cleanup(); parent.postMessage({ type: 'result', result }, '*'); };
            try {
                url = URL.createObjectURL(new Blob([source], { type: 'text/javascript' }));
                worker = new Worker(url);
                worker.addEventListener('message', ({ data }) => send(data), { once: true });
                worker.addEventListener('error', () => send({ status: 'error', output: '运行器启动失败' }), { once: true });
                worker.postMessage(event.data.request);
            } catch {
                cleanup();
                send({ status: 'error', output: '此浏览器无法启动隔离运行器' });
            }
        });
        parent.postMessage({ type: 'ready' }, '*');
    }

    function run(code, inputs = [], { signal, entry } = {}) {
        if (signal?.aborted) return Promise.resolve({ status: 'cancelled', output: '' });
        if (typeof document === 'undefined') return simulator.run(code, inputs, entry);
        const source = `const simulator = (${createSimulator})(); self.onmessage = async ({data}) => postMessage(await simulator.run(data.code, data.inputs, data.entry));`;
        const frame = document.createElement('iframe');
        frame.hidden = true;
        frame.title = '代码运行器';
        frame.setAttribute('sandbox', 'allow-scripts');
        frame.srcdoc = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval'; worker-src blob:"><script>(${frameRunner})(${JSON.stringify(source).replaceAll('<', '\\u003c')});<\/script>`;

        return new Promise(resolve => {
            function finish(result) {
                clearTimeout(timer);
                window.removeEventListener('message', onMessage);
                signal?.removeEventListener('abort', onAbort);
                frame.remove();
                resolve(result);
            }

            function onMessage(event) {
                if (event.source !== frame.contentWindow) return;
                if (event.data?.type === 'ready') frame.contentWindow.postMessage({ type: 'run', request: { code, inputs, entry } }, '*');
                if (event.data?.type === 'result') finish(event.data.result);
            }

            function onAbort() { finish({ status: 'cancelled', output: '' }); }

            const timer = setTimeout(() => finish({ status: 'error', output: '运行超时，请检查循环和递归的结束条件。' }), 3_000);
            window.addEventListener('message', onMessage);
            signal?.addEventListener('abort', onAbort, { once: true });
            document.body.append(frame);
        });
    }

    return {
        run, checkOutput: simulator.checkOutput, normalizeOutput: simulator.normalizeOutput,
        hasComment: simulator.hasComment, inspect: simulator.inspect,
    };
})();
