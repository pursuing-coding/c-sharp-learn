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
            fn = new Function('__out', '__outNoNl', '__readline', '__intDiv', '__parseInt', '__parseDouble', '__tryParseInt', '__tryParseDouble', '__toString', '__format', '__join', '__replace', '__substring', '__array', '__list', '__dict', '__convert', '__sort', '__reverse', '__matchErr', translated.code);
        } catch (error) {
            return { output: '【语法检查错误】' + error.message, status: 'error', kind: 'compile' };
        }
        try {
            fn(__out, __outNoNl, __readline, intDivide, parseInt32, parseDouble, tryParseInt32, tryParseDouble, toCsString, formatArg,
                (separator, values) => values.join(separator), replaceString, substring, fixedArray, createList, createDict, convertHelper, sortCollection, arr => arr.reverse(), matchException);
        } catch (e) {
            if (pendingInput !== undefined) return { output: pendingInput, status: 'input' };
            output.push('【运行时错误】' + (e.message || String(e)) + '\n');
            return { output: output.join(''), status: 'error' };
        }
        return pendingInput === undefined
            ? { output: output.join(''), status: 'success' }
            : { output: pendingInput, status: 'input' };
    }

    function taggedError(message, csType) {
        const error = new Error(message);
        if (csType) error.__csType = csType;
        return error;
    }

    function matchException(error, typeName) {
        if (!typeName || typeName === 'Exception') return true;
        if (error && error.__csType === typeName) return true;
        return false;
    }

    function intDivide(left, right) {
        if (right === 0) throw taggedError('整数不能除以 0', 'DivideByZeroException');
        return Math.trunc(left / right);
    }

    function substring(text, start, length = text.length - start) {
        if (!Number.isInteger(start) || !Number.isInteger(length) || start < 0 || length < 0 || start + length > text.length) {
            throw taggedError('Substring 的起点或长度超出了字符串范围', 'ArgumentOutOfRangeException');
        }
        return text.slice(start, start + length);
    }

    function fixedArray(values) {
        function checkIndex(key) {
            if (typeof key === 'string' && /^-?\d+$/.test(key) && (Number(key) < 0 || Number(key) >= values.length)) {
                throw taggedError('数组下标超出范围：' + key, 'IndexOutOfRangeException');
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

    function sortCollection(arr) {
        const allNumbers = arr.length > 0 && arr.every(item => typeof item === 'number');
        return arr.sort(allNumbers ? (a, b) => a - b : (a, b) => (String(a) < String(b) ? -1 : String(a) > String(b) ? 1 : 0));
    }

    function createList(items = []) {
        const list = [...items];
        Object.defineProperties(list, {
            Count: { get() { return this.length; }, configurable: true },
            Add: { value(item) { this.push(item); }, configurable: true },
            Remove: { value(item) { const i = this.indexOf(item); if (i < 0) return false; this.splice(i, 1); return true; }, configurable: true },
            RemoveAt: { value(index) { if (index < 0 || index >= this.length) throw taggedError('索引超出范围', 'ArgumentOutOfRangeException'); this.splice(index, 1); }, configurable: true },
            Insert: { value(index, item) { if (index < 0 || index > this.length) throw taggedError('索引超出范围', 'ArgumentOutOfRangeException'); this.splice(index, 0, item); }, configurable: true },
            Clear: { value() { this.length = 0; }, configurable: true },
            Contains: { value(item) { return this.includes(item); }, configurable: true },
            IndexOf: { value(item) { return this.indexOf(item); }, configurable: true },
            Sort: { value() { return sortCollection(this); }, configurable: true },
            Reverse: { value() { return this.reverse(); }, configurable: true },
            ToArray: { value() { return fixedArray([...this]); }, configurable: true },
        });
        return list;
    }

    function createDict(entries = []) {
        const map = new Map(entries);
        const resolveKey = key => {
            if (map.has(key)) return key;
            if (typeof key === 'string' && /^-?\d+$/.test(key)) {
                const numeric = Number(key);
                if (map.has(numeric)) return numeric;
            }
            return key;
        };
        const api = {
            Add(key, value) {
                if (map.has(key)) throw taggedError('字典中已存在相同的键：' + key, 'ArgumentException');
                map.set(key, value);
            },
            ContainsKey: key => map.has(key),
            ContainsValue(value) {
                for (const item of map.values()) if (item === value) return true;
                return false;
            },
            Remove: key => map.delete(key),
            Clear: () => map.clear(),
            TryGetValue(key) {
                return map.has(key);
            },
        };
        return new Proxy({}, {
            get(_, prop) {
                if (prop === Symbol.iterator) {
                    return function* () {
                        for (const [Key, Value] of map.entries()) yield { Key, Value };
                    };
                }
                if (typeof prop === 'symbol') return undefined;
                if (prop === 'Count') return map.size;
                if (prop === 'Keys') return createList([...map.keys()]);
                if (prop === 'Values') return createList([...map.values()]);
                if (prop === 'toString') return () => 'System.Collections.Generic.Dictionary';
                if (prop === 'valueOf') return undefined;
                if (Object.hasOwn(api, prop)) return api[prop];
                const resolved = resolveKey(prop);
                if (map.has(resolved)) return map.get(resolved);
                throw taggedError('字典中找不到键：' + String(prop), 'KeyNotFoundException');
            },
            set(_, prop, value) {
                map.set(resolveKey(prop), value);
                return true;
            },
        });
    }

    function parseInt32(value) {
        if (!/^[+-]?\d+$/.test(String(value ?? '').trim())) throw taggedError('输入不是有效的整数', 'FormatException');
        const number = Number(value);
        if (number < -2147483648 || number > 2147483647) throw taggedError('整数超出 int 范围', 'OverflowException');
        return number;
    }

    function parseDouble(value) {
        const text = String(value ?? '').trim();
        if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(text)) throw taggedError('输入不是有效的数字', 'FormatException');
        return Number(text);
    }

    function tryParseInt32(value) {
        try { return { ok: true, value: parseInt32(value) }; }
        catch { return { ok: false, value: 0 }; }
    }

    function tryParseDouble(value) {
        try { return { ok: true, value: parseDouble(value) }; }
        catch { return { ok: false, value: 0 }; }
    }

    function toCsString(value, format) {
        if (typeof value === 'boolean') return value ? 'True' : 'False';
        if (typeof value === 'number' && typeof format === 'string' && format) {
            const fixed = format.match(/^[fFnN](\d*)$/);
            if (fixed) return value.toFixed(fixed[1] ? Number(fixed[1]) : 2);
            const zeroes = format.match(/^0\.(0+)$/);
            if (zeroes) return value.toFixed(zeroes[1].length);
        }
        return formatArg(value);
    }

    const convertHelper = {
        ToInt32: value => typeof value === 'number' ? Math.round(value) : parseInt32(value),
        ToDouble: value => typeof value === 'number' ? value : parseDouble(value),
        ToString: value => formatArg(value),
        ToBoolean: value => Boolean(value),
    };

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
    function extractEnums(code) {
        let js = code;
        let enumsJs = '';
        const enumRegex = /\b(?:(?:public|internal|private|protected)\s+)?enum\s+(\w+)\s*\{/g;
        let em;
        let declarationText = maskLiterals(js);
        while ((em = enumRegex.exec(declarationText)) !== null) {
            const enumName = em[1];
            const braceStart = em.index + em[0].length - 1;
            const braceEnd = findMatchingBrace(js, braceStart);
            if (braceEnd === -1) break;
            const members = js.slice(braceStart + 1, braceEnd)
                .split(',')
                .map(item => item.trim().split('=')[0].trim())
                .filter(Boolean);
            enumsJs += `const ${enumName} = Object.freeze({ ${members.map(m => `${m}: ${JSON.stringify(m)}`).join(', ')} });\n`;
            js = js.slice(0, em.index) + js.slice(braceEnd + 1);
            declarationText = maskLiterals(js);
            enumRegex.lastIndex = em.index;
        }
        return { code: js, enumsJs };
    }

    function braceDepths(text) {
        const depths = new Uint16Array(text.length);
        let depth = 0;
        for (let i = 0; i < text.length; i++) {
            depths[i] = depth;
            if (text[i] === '{') depth++;
            else if (text[i] === '}' && depth > 0) depth--;
        }
        return depths;
    }

    function stripNamespaces(code) {
        let js = code.replace(/^\s*namespace\s+[A-Za-z_]\w*(?:\.[A-Za-z_]\w*)*\s*;\s*/gm, '');
        const nsRegex = /\bnamespace\s+[A-Za-z_]\w*(?:\.[A-Za-z_]\w*)*\s*\{/g;
        let nm;
        let masked = maskLiterals(js);
        while ((nm = nsRegex.exec(masked)) !== null) {
            const braceStart = nm.index + nm[0].length - 1;
            const braceEnd = findMatchingBrace(js, braceStart);
            if (braceEnd === -1) break;
            js = js.slice(0, nm.index) + js.slice(braceStart + 1, braceEnd) + js.slice(braceEnd + 1);
            masked = maskLiterals(js);
            nsRegex.lastIndex = nm.index;
        }
        return js;
    }

    function translateToJs(code, entry) {
        let js = code;

        // 2. Strip using statements & namespaces
        js = js.replace(/^\s*using\s+[A-Za-z_]\w*(?:\.[A-Za-z_]\w*)*\s*;\s*/gm, '');
        js = stripNamespaces(js);

        // 2.5. Extract enum declarations
        const extractedEnums = extractEnums(js);
        js = extractedEnums.code;

        // 3. Extract ALL class blocks, translate each to JS class
        const classBlocks = extractAllClasses(js);

        // 4. Find the "Program" class (has Main), extract Main body
        let mainBody = null;
        let overloads;
        let otherCode = extractedEnums.enumsJs;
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
        const finalJs = `${otherCode}\n${mainJs}`;
        return { code: finalJs };
    }

    // ===== Extract All Classes =====
    function extractAllClasses(code) {
        const blocks = [];

        // First, strip out interface blocks entirely (JS doesn't need them)
        let codeWithoutInterfaces = code;
        const ifaceRegex = /\b(?:(?:public|internal|private|protected)\s+)?interface\s+\w+\s*\{/g;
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

        const knownClasses = new Set();
        const classScanRegex = /\b(?:(?:public|internal|private|protected)\s+)?(?:(?:abstract|sealed)\s+)?class\s+(\w+)/g;
        let scm;
        while ((scm = classScanRegex.exec(declarationText)) !== null) knownClasses.add(scm[1]);

        let m;
        const classHeaderRe = /\b(?:(?:public|internal|private|protected)\s+)?(?:(?:abstract|sealed)\s+)?class\s+(\w+)(?:\s*:\s*([^{]+))?\s*\{/g;
        const pickBaseClass = baseClause => {
            if (!baseClause) return null;
            const names = baseClause.split(',').map(part => part.trim().split(/[\s<]/)[0]);
            return names.find(name => knownClasses.has(name)) || null;
        };

        // Parse each class, collect its fields & properties
        const classFields = {}; // className → { own: [member names], base }
        classHeaderRe.lastIndex = 0;
        while ((m = classHeaderRe.exec(declarationText)) !== null) {
            const className = m[1];
            const baseClass = pickBaseClass(m[2]);
            const braceStart = m.index + m[0].length - 1;
            const braceEnd = findMatchingBrace(codeWithoutInterfaces, braceStart);
            if (braceEnd === -1) continue;
            const body = codeWithoutInterfaces.substring(braceStart + 1, braceEnd);
            const memberNames = collectOwnMembers(body).names;
            classFields[className] = { own: memberNames, base: baseClass };
            classHeaderRe.lastIndex = braceEnd + 1;
        }

        // Now actually translate each class
        const classHeaderRe2 = /\b(?:(?:public|internal|private|protected)\s+)?(?:(?:abstract|sealed)\s+)?class\s+(\w+)(?:\s*:\s*([^{]+))?\s*\{/g;
        while ((m = classHeaderRe2.exec(declarationText)) !== null) {
            const className = m[1];
            const baseClass = pickBaseClass(m[2]);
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
            classHeaderRe2.lastIndex = braceEnd + 1;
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

    const primitiveTypeRe = '(?:int|double|float|long|decimal|short|byte|string|bool|char|object)\\??';

    function collectOwnMembers(body) {
        const masked = maskLiterals(body);
        const depths = braceDepths(masked);
        const storageFields = [];
        const fullProps = [];
        const exprProps = [];
        const names = [];

        // Auto-properties: public int Balance { get; private set; } [= expr;]
        const autoPropRe = new RegExp(`\\b(?:public|private|protected)\\s+(?:virtual\\s+|override\\s+)?(${primitiveTypeRe}|[A-Z]\\w*\\??)\\s+(\\w+)\\s*\\{\\s*get\\s*;\\s*(?:(?:private|protected)\\s+)?(?:set|init)?\\s*;?\\s*\\}(?:\\s*=\\s*([^;]+)\\s*;)?`, 'g');
        for (const match of masked.matchAll(autoPropRe)) {
            if (depths[match.index] !== 0) continue;
            const type = match[1].replace(/\?$/, '');
            const name = match[2];
            const eqOffset = body.slice(match.index, match.index + match[0].length).indexOf('=');
            const initial = match[3] && eqOffset !== -1
                ? body.slice(match.index + eqOffset + 1, match.index + match[0].lastIndexOf(';')).trim()
                : null;
            if (!names.includes(name)) {
                names.push(name);
                storageFields.push({ type, name, initial });
            }
        }

        // Expression-bodied properties: public int X => _x;
        const exprPropRe = new RegExp(`\\b(?:public|private|protected)\\s+(?:virtual\\s+|override\\s+|new\\s+)?(?:${primitiveTypeRe}|[A-Z]\\w*\\??)\\s+(\\w+)\\s*=>\\s*([^;]+);`, 'g');
        for (const match of masked.matchAll(exprPropRe)) {
            if (depths[match.index] !== 0) continue;
            const name = match[1];
            const arrowIdx = body.indexOf('=>', match.index);
            const semiIdx = match.index + match[0].length - 1;
            const expr = body.slice(arrowIdx + 2, semiIdx).trim();
            if (!names.includes(name)) names.push(name);
            exprProps.push({ name, expr });
        }

        // Full properties with get { ... } / set { ... }
        const fullPropRe = new RegExp(`\\b(?:public|private|protected)\\s+(?:virtual\\s+|override\\s+)?(?:${primitiveTypeRe}|[A-Z]\\w*\\??)\\s+(\\w+)\\s*\\{(?=\\s*(?:get|set)\\s*\\{)`, 'g');
        for (const match of masked.matchAll(fullPropRe)) {
            if (depths[match.index] !== 0) continue;
            const name = match[1];
            const braceStart = match.index + match[0].length - 1;
            const braceEnd = findMatchingBrace(body, braceStart);
            if (braceEnd === -1) continue;
            const propBody = body.slice(braceStart + 1, braceEnd);
            if (!names.includes(name)) names.push(name);
            fullProps.push({ name, propBody });
        }

        // Fields: public/private/protected [readonly] Type a, b; or Type name = expr;
        const fieldRe = new RegExp(`\\b(?:public|private|protected)\\s+(?:readonly\\s+)?(${primitiveTypeRe}|[A-Z]\\w*\\??)\\s+(\\w+(?:\\s*,\\s*\\w+)*|\\w+\\s*=\\s*[^;{}]+)\\s*;`, 'g');
        for (const match of masked.matchAll(fieldRe)) {
            if (depths[match.index] !== 0) continue;
            const type = match[1].replace(/\?$/, '');
            const rawSlice = body.slice(match.index, match.index + match[0].length);
            const declTail = rawSlice.replace(new RegExp(`^\\b(?:public|private|protected)\\s+(?:readonly\\s+)?(?:${primitiveTypeRe}|[A-Z]\\w*\\??)\\s+`), '').replace(/;\s*$/, '');
            if (declTail.includes('=')) {
                const eqIdx = declTail.indexOf('=');
                const name = declTail.slice(0, eqIdx).trim();
                const initial = declTail.slice(eqIdx + 1).trim();
                if (!names.includes(name)) {
                    names.push(name);
                    storageFields.push({ type, name, initial });
                }
            } else {
                for (const name of declTail.split(',').map(n => n.trim()).filter(Boolean)) {
                    if (!names.includes(name)) {
                        names.push(name);
                        storageFields.push({ type, name, initial: null });
                    }
                }
            }
        }

        return { storageFields, fullProps, exprProps, names };
    }

    function parseClassBody(body, className, baseClass, isProgram, accessibleFields) {
        let mainBody = '';
        const { storageFields: fields, fullProps, exprProps } = collectOwnMembers(body);
        const stripped = body;

        // Extract block-bodied and expression-bodied methods
        const methodRegex = /(?:public|private|protected|static)?\s*(?:virtual|override|abstract|sealed)?\s*(?:public|private|protected|static)?\s*((?:int|double|float|long|decimal|short|byte|string|void|bool|char|object|[A-Z]\w*)(?:\s*\?)?(?:\s*<[^<>]+>)?(?:\s*\[\s*\])?)\s+(\w+)\s*\(([^)]*)\)\s*(?:\{|=>)/g;
        let m;
        const methods = [];
        const declarations = maskLiterals(stripped);
        const depths = braceDepths(declarations);
        while ((m = methodRegex.exec(declarations)) !== null) {
            if (depths[m.index] !== 0) continue;
            const returnType = m[1].trim();
            const methodName = m[2];
            const params = m[3];
            const isArrow = m[0].endsWith('=>');
            let methodBody;
            let bodyEnd;
            if (isArrow) {
                const arrowStart = m.index + m[0].length;
                const semiIndex = declarations.indexOf(';', arrowStart);
                if (semiIndex === -1) continue;
                const expr = stripped.slice(arrowStart, semiIndex).trim();
                methodBody = returnType === 'void' ? ` ${expr}; ` : ` return ${expr}; `;
                bodyEnd = semiIndex;
            } else {
                const braceStart = m.index + m[0].length - 1;
                const braceEnd = findMatchingBrace(stripped, braceStart);
                if (braceEnd === -1) continue;
                methodBody = stripped.substring(braceStart + 1, braceEnd);
                bodyEnd = braceEnd;
            }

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
            methodRegex.lastIndex = bodyEnd + 1;
        }

        // Extract constructor (including optional : base(...))
        const ctorRegex2 = new RegExp('(?:public|private|protected)\\s+' + className + '\\s*\\(([^)]*)\\)(?:\\s*:\\s*base\\s*\\(([^)]*)\\))?\\s*\\{', 'g');
        let ctorMatch;
        let ctorBody = '';
        let ctorParams = '';
        let ctorTypedParams = '';
        let baseArgs = null;
        let hasCtor = false;
        while ((ctorMatch = ctorRegex2.exec(declarations)) !== null) {
            if (depths[ctorMatch.index] !== 0) continue;
            hasCtor = true;
            ctorTypedParams = ctorMatch[1];
            const braceStart = ctorMatch.index + ctorMatch[0].length - 1;
            const braceEnd = findMatchingBrace(stripped, braceStart);
            if (braceEnd === -1) continue;
            ctorBody = stripped.substring(braceStart + 1, braceEnd);
            ctorParams = ctorTypedParams.split(',')
                .map(p => p.trim().split(/\s+/).at(-1))
                .filter(p => p.length > 0)
                .join(', ');
            if (ctorMatch[2] !== undefined) {
                baseArgs = translateStatements(ctorMatch[2], ctorTypedParams, new Map(), undefined, accessibleFields);
            }
            ctorBody = translateStatements(ctorBody, ctorTypedParams, new Map(), undefined, accessibleFields);
            ctorRegex2.lastIndex = braceEnd + 1;
        }

        if (isProgram) {
            const { jsCode, overloads } = emitProgramMethods(methods);
            return { isProgram: true, mainBody, jsCode, overloads };
        }

        // Generate JS class
        let cls = `class ${className}` + (baseClass ? ` extends ${baseClass}` : '') + ` {\n`;

        // Constructor
        if (fields.length > 0 || ctorBody || hasCtor) {
            cls += `  constructor(${ctorParams}) {\n`;
            if (baseClass) cls += `    super(${baseArgs ?? ''});\n`;
            fields.forEach(({ name, type, initial }) => {
                const initExpr = initial !== null && initial !== undefined
                    ? translateStatements(initial, ctorTypedParams, new Map(), undefined, accessibleFields)
                    : defaultValue(type);
                cls += `    this.${name} = ${initExpr};\n`;
            });
            if (ctorBody) cls += `    ${ctorBody}\n`;
            cls += `  }\n`;
        }

        // Expression-bodied properties
        exprProps.forEach(({ name, expr }) => {
            const translated = translateStatements(expr, '', new Map(), undefined, accessibleFields);
            cls += `  get ${name}() { return ${translated}; }\n`;
        });

        // Full properties (get / set)
        fullProps.forEach(({ name, propBody }) => {
            const propMasked = maskLiterals(propBody);
            const accRe = /\b(get|set)\s*\{/g;
            let am;
            while ((am = accRe.exec(propMasked)) !== null) {
                const bStart = am.index + am[0].length - 1;
                const bEnd = findMatchingBrace(propBody, bStart);
                if (bEnd === -1) break;
                const inner = propBody.slice(bStart + 1, bEnd);
                const translated = translateStatements(inner, am[1] === 'set' ? 'object value' : '', new Map(), undefined, accessibleFields);
                cls += am[1] === 'get'
                    ? `  get ${name}() {${translated}}\n`
                    : `  set ${name}(value) {${translated}}\n`;
                accRe.lastIndex = bEnd + 1;
            }
        });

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

    function parseLiteralPrefix(code, start) {
        const prefix3 = code.slice(start, start + 3);
        const prefix2 = code.slice(start, start + 2);
        if (prefix3 === '$@"' || prefix3 === '@$"') return { interpolated: true, verbatim: true, quoteStart: start + 2 };
        if (prefix2 === '$"') return { interpolated: true, verbatim: false, quoteStart: start + 1 };
        if (prefix2 === '@"') return { interpolated: false, verbatim: true, quoteStart: start + 1 };
        if (code[start] === '"' || code[start] === "'") return { interpolated: false, verbatim: false, quoteStart: start };
        return null;
    }

    function translateDictionaryInitializers(code) {
        const dictInitRe = /\bnew\s+(?:System\.Collections\.Generic\.)?Dictionary\s*<\s*\w+\s*,\s*\w+\s*>\s*(?:\(\s*\)\s*)?\{/g;
        let match;
        let out = code;
        while ((match = dictInitRe.exec(out)) !== null) {
            const braceStart = match.index + match[0].length - 1;
            const braceEnd = findMatchingBrace(out, braceStart);
            if (braceEnd === -1) break;
            const inner = out.slice(braceStart + 1, braceEnd);
            const entries = [];
            let depth = 0, partStart = 0;
            for (let i = 0; i <= inner.length; i++) {
                const ch = inner[i];
                if (i === inner.length || (ch === ',' && depth === 0)) {
                    const part = inner.slice(partStart, i).trim();
                    if (part.startsWith('{') && part.endsWith('}')) {
                        entries.push(`[${part.slice(1, -1).trim()}]`);
                    } else if (part.startsWith('[')) {
                        const eq = part.indexOf('=');
                        const closeBracket = part.lastIndexOf(']', eq);
                        if (eq > 0 && closeBracket > 0) {
                            entries.push(`[${part.slice(1, closeBracket).trim()}, ${part.slice(eq + 1).trim()}]`);
                        }
                    }
                    partStart = i + 1;
                } else if ('([{'.includes(ch)) depth++;
                else if (')]}'.includes(ch)) depth--;
            }
            const replacement = `__dict([${entries.join(', ')}])`;
            out = out.slice(0, match.index) + replacement + out.slice(braceEnd + 1);
            dictInitRe.lastIndex = match.index + replacement.length;
        }
        return out;
    }

    function translateListInitializers(code) {
        const listInitRe = /\bnew\s+(?:System\.Collections\.Generic\.)?List\s*<\s*[^<>]+\s*>\s*(?:\(\s*\)\s*)?\{/g;
        let match;
        let out = code;
        while ((match = listInitRe.exec(out)) !== null) {
            const braceStart = match.index + match[0].length - 1;
            const braceEnd = findMatchingBrace(out, braceStart);
            if (braceEnd === -1) break;
            const inner = translateListInitializers(out.slice(braceStart + 1, braceEnd));
            const replacement = `__list([${inner}])`;
            out = out.slice(0, match.index) + replacement + out.slice(braceEnd + 1);
            listInitRe.lastIndex = match.index + replacement.length;
        }
        return out;
    }

    function translateArrayAllocations(code) {
        const allocRe = /\bnew\s+(int|double|float|long|decimal|short|byte|string|bool|char|[A-Z]\w*)\s*\[/g;
        let match;
        let out = code;
        while ((match = allocRe.exec(out)) !== null) {
            const bracketStart = match.index + match[0].length - 1;
            let depth = 0, bracketEnd = -1;
            for (let i = bracketStart; i < out.length; i++) {
                if (out[i] === '[') depth++;
                else if (out[i] === ']' && --depth === 0) { bracketEnd = i; break; }
            }
            if (bracketEnd === -1) break;
            const lenExpr = out.slice(bracketStart + 1, bracketEnd).trim();
            if (!lenExpr) continue; // skip new int[] { ... } handled elsewhere
            const baseType = match[1].replace(/^(?:float|decimal)$/, 'double').replace(/^(?:long|short|byte)$/, 'int');
            const replacement = `__array(new Array(${lenExpr}).fill(${defaultValue(baseType)}))`;
            out = out.slice(0, match.index) + replacement + out.slice(bracketEnd + 1);
            allocRe.lastIndex = match.index + replacement.length;
        }
        return out;
    }

    function translateTryParse(code) {
        const re = /\b(int|double)\s*\.\s*TryParse\s*\(/g;
        let match;
        let out = code;
        while ((match = re.exec(out)) !== null) {
            const parenStart = match.index + match[0].length - 1;
            const parenEnd = matchingParenthesis(out, parenStart);
            if (parenEnd === -1) break;
            const argsStr = out.slice(parenStart + 1, parenEnd);
            let depth = 0, comma = -1;
            for (let i = 0; i < argsStr.length; i++) {
                if ('([{'.includes(argsStr[i])) depth++;
                else if (')]}'.includes(argsStr[i])) depth--;
                else if (argsStr[i] === ',' && depth === 0) { comma = i; break; }
            }
            if (comma === -1) continue;
            const textExpr = argsStr.slice(0, comma).trim();
            const outClause = argsStr.slice(comma + 1).trim();
            const inlineDecl = outClause.match(/^out\s+(?:int|double|float|long|decimal|var)\s+(\w+)$/);
            const plainOut = outClause.match(/^out\s+(\w+)$/);
            const targetVar = inlineDecl?.[1] ?? plainOut?.[1];
            if (!targetVar) continue;
            const helper = match[1] === 'int' ? '__tryParseInt' : '__tryParseDouble';
            const expr = `((__r)=>(__r.ok?((${targetVar}=__r.value),true):((${targetVar}=0),false)))(${helper}(${textExpr}))`;
            let prefix = '';
            let insertAt = match.index;
            if (inlineDecl) {
                const before = out.slice(0, match.index);
                const boundary = Math.max(before.lastIndexOf(';'), before.lastIndexOf('{'), before.lastIndexOf('}')) + 1;
                const indentWs = before.slice(boundary).match(/^\s*/)[0];
                insertAt = boundary + indentWs.length;
                prefix = `let ${targetVar} = 0; `;
            }
            out = out.slice(0, insertAt) + prefix + out.slice(insertAt, match.index) + expr + out.slice(parenEnd + 1);
            re.lastIndex = match.index + prefix.length + expr.length;
        }
        return out;
    }

    function translateCasts(code) {
        const castRe = /\(\s*(int|long|short|byte|double|float|decimal)\s*\)\s*/g;
        let match;
        let out = code;
        while ((match = castRe.exec(out)) !== null) {
            const prev = out.slice(0, match.index).replace(/\s+$/, '').slice(-1);
            if (prev && /[\w$.)\]]/.test(prev)) continue;
            const afterIdx = match.index + match[0].length;
            let endIdx = -1;
            if (out[afterIdx] === '(') {
                endIdx = matchingParenthesis(out, afterIdx);
                if (endIdx !== -1) endIdx++;
            } else {
                const atomMatch = out.slice(afterIdx).match(/^[+-]?\s*(?:\uE000\d+\uE001|\d+(?:\.\d+)?|[A-Za-z_]\w*(?:\s*\([^()]*\)|\[[^[\]]*\]|\.[A-Za-z_]\w*(?:\s*\([^()]*\))?)*)/);
                if (atomMatch) endIdx = afterIdx + atomMatch[0].length;
            }
            if (endIdx <= afterIdx) continue;
            const operand = out.slice(afterIdx, endIdx).trim();
            const fnName = ['int', 'long', 'short', 'byte'].includes(match[1]) ? 'Math.trunc' : 'Number';
            const replacement = `${fnName}(${operand})`;
            out = out.slice(0, match.index) + replacement + out.slice(endIdx);
            castRe.lastIndex = match.index + replacement.length;
        }
        return out;
    }

    function translateToStringCalls(code) {
        const toStrRe = /\.ToString\s*\(/g;
        let match;
        let out = code;
        while ((match = toStrRe.exec(out)) !== null) {
            const parenStart = match.index + match[0].length - 1;
            const parenEnd = matchingParenthesis(out, parenStart);
            if (parenEnd === -1) break;
            const fmtArg = out.slice(parenStart + 1, parenEnd).trim();
            let cursor = match.index - 1;
            while (cursor >= 0) {
                const ch = out[cursor];
                if (ch === ')') {
                    let d = 1; cursor--;
                    while (cursor >= 0 && d > 0) { if (out[cursor] === ')') d++; else if (out[cursor] === '(') d--; cursor--; }
                    if (cursor < 0 || !/[\w$.]/.test(out[cursor])) break;
                } else if (ch === ']') {
                    let d = 1; cursor--;
                    while (cursor >= 0 && d > 0) { if (out[cursor] === ']') d++; else if (out[cursor] === '[') d--; cursor--; }
                } else if (/[\w$.\uE000\uE001]/.test(ch)) {
                    cursor--;
                } else {
                    break;
                }
            }
            const recvStart = cursor + 1;
            const receiver = out.slice(recvStart, match.index).trim();
            if (!receiver) continue;
            const replacement = `__toString(${receiver}${fmtArg ? ', ' + fmtArg : ''})`;
            out = out.slice(0, recvStart) + replacement + out.slice(parenEnd + 1);
            toStrRe.lastIndex = recvStart + replacement.length;
        }
        return out;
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
        js = js.replace(/\b(\d+(?:\.\d+)?)[fFdDmMlLuU]+\b/g, '$1');
        const normalizeNumType = t => (['float', 'decimal', 'double'].includes(t) ? 'double' : ['int', 'long', 'short', 'byte'].includes(t) ? 'int' : t);
        const types = new Map(inheritedTypes);
        for (const [, rawType, array, name, initial, multiNames] of `${parameters};${js}`.matchAll(/\b(int|double|float|long|decimal|short|byte|string|bool|char|object|var)\??(\s*\[\s*\])?\s+([A-Za-z_]\w*)(?:\s*=\s*([^;\n]+)|((?:\s*,\s*[A-Za-z_]\w*)+)\s*;)?/g)) {
            const base = normalizeNumType(rawType);
            types.set(name, rawType === 'var' ? arithmeticType(initial?.trim() ?? '', types) : base + (array ? '[]' : ''));
            const literal = initial?.trim().match(/^\uE000(\d+)\uE001$/);
            const isText = literal && !literals[literal[1]].startsWith("'");
            if (literal && (array || (isText && !['string', 'var', 'object'].includes(rawType)))) {
                throw new Error('类型不匹配：不能把文本赋给 ' + rawType + (array ? '[]' : '') + ' 变量 ' + name);
            }
            for (const [, next] of (initial ?? '').matchAll(/,\s*([A-Za-z_]\w*)\s*=/g)) types.set(next, base);
            for (const [, next] of (multiNames ?? '').matchAll(/,\s*([A-Za-z_]\w*)/g)) types.set(next, base);
        }
        for (const [, loopVar] of js.matchAll(/\bforeach\s*\(\s*(?:var|int|double|float|long|decimal|short|byte|string|bool|char|object|KeyValuePair\s*<[^<>]+>|[A-Z]\w*)\??\s+(\w+)\s+in\b/g)) {
            if (!types.has(loopVar)) types.set(loopVar, 'var');
        }
        for (const condition of js.matchAll(/\b(?:if|while)\s*\(\s*([^()]+)\s*\)/g)) {
            if (arithmeticType(condition[1], types)) throw new Error('条件表达式必须是 bool 值');
        }
        js = resolveOverloads(js, types, literals, overloads);

        // const declarations
        js = js.replace(/\bconst\s+(?:int|double|float|long|decimal|short|byte|string|bool|char)\s+(\w+)\s*=/g, 'const $1 =');

        // Array declaration with initializer (including custom/interface types): T[] x = { ... }; → let x = __array([...]);
        js = js.replace(/\b(?:int|double|float|long|decimal|short|byte|string|bool|char|object|[A-Z]\w*)\s*\[\s*\]\s+(\w+)\s*=\s*\{([^{}]*)\}/g, 'let $1 = __array([$2])');
        // Explicit and inferred array creation with the same initializer syntax.
        js = js.replace(/\bnew\s*(?:(?:int|double|float|long|decimal|short|byte|string|bool|char|object|[A-Z]\w*)\s*)?\[\s*\]\s*\{([^{}]*)\}/g, '__array([$1])');
        // Array declaration other: int[] x = expr; or Student[] x = expr;
        js = js.replace(/\b(?:int|double|float|long|decimal|short|byte|string|bool|char|object|[A-Z]\w*)\s*\[\s*\]\s+(\w+)\s*=/g, 'let $1 =');
        js = js.replace(/\b(?:int|double|float|long|decimal|short|byte|string|bool|char|object|[A-Z]\w*)\s*\[\s*\]\s+(\w+)\s*;/g, 'let $1;');

        // Generic List<T> and Dictionary<K, V>
        const listType = '(?:System\\.Collections\\.Generic\\.)?List\\s*<\\s*[^<>]+\\s*>';
        const dictType = '(?:System\\.Collections\\.Generic\\.)?Dictionary\\s*<\\s*[^<>]+\\s*>';
        js = translateDictionaryInitializers(js);
        js = translateListInitializers(js);
        js = js.replace(new RegExp(listType + '\\s+(\\w+)\\s*=', 'g'), 'let $1 =');
        js = js.replace(new RegExp(listType + '\\s+(\\w+)\\s*;', 'g'), 'let $1;');
        js = js.replace(new RegExp('\\bnew\\s+' + listType + '\\s*\\(\\s*\\)', 'g'), '__list()');
        js = js.replace(new RegExp(dictType + '\\s+(\\w+)\\s*=', 'g'), 'let $1 =');
        js = js.replace(new RegExp(dictType + '\\s+(\\w+)\\s*;', 'g'), 'let $1;');
        js = js.replace(new RegExp('\\bnew\\s+' + dictType + '\\s*\\(\\s*\\)', 'g'), '__dict()');

        // Convert.To* and int/double.TryParse
        js = js.replace(/\bConvert\s*\.\s*(ToInt32|ToDouble|ToString|ToBoolean)\s*\(/g, '__convert.$1(');
        js = translateTryParse(js);

        // Primitive & multi-variable declarations: int a = 1, b = 2; or int a, b; or string? s = null;
        js = js.replace(/\b(?:int|double|float|long|decimal|short|byte|string|bool|char|object)(?:\s*\?)?\s+([A-Za-z_]\w*\s*=\s*[^;]+|[A-Za-z_]\w*(?:\s*,\s*[A-Za-z_]\w*)*)\s*;/g, 'let $1;');

        // Custom type variable declarations
        js = js.replace(/\b[A-Z]\w*\??\s+(\w+)\s*=/g, 'let $1 =');
        js = js.replace(/\b([A-Z]\w*)\??\s+(\w+)\s*;(?!\s*[=:])/g, 'let $2;');
        // Array initializer closing } → ] (find balanced)
        js = convertArrayInitClosing(js);
        // new T[expr]
        js = translateArrayAllocations(js);

        // foreach → for...of
        js = js.replace(/\bforeach\s*\(\s*(?:var|int|double|float|long|decimal|short|byte|string|bool|char|object|KeyValuePair\s*<[^<>]+>|[A-Z]\w*)\??\s+(\w+)\s+in\s+([^)]+)\)/g,
            'for (const $1 of $2)');

        // Array static helpers
        js = js.replace(/\bArray\s*\.\s*Sort\s*\(/g, '__sort(');
        js = js.replace(/\bArray\s*\.\s*Reverse\s*\(/g, '__reverse(');
        js = js.replace(/\bArray\s*\.\s*IndexOf\s*\(\s*([^,]+)\s*,/g, '($1).indexOf(');

        // String & Math methods
        js = js.replace(/\.ToUpper\(\)/g, '.toUpperCase()');
        js = js.replace(/\.ToLower\(\)/g, '.toLowerCase()');
        js = js.replace(/\.Trim\(\)/g, '.trim()');
        js = js.replace(/\.TrimStart\(\)/g, '.trimStart()');
        js = js.replace(/\.TrimEnd\(\)/g, '.trimEnd()');
        js = js.replace(/\.PadLeft\s*\(/g, '.padStart(');
        js = js.replace(/\.PadRight\s*\(/g, '.padEnd(');
        js = js.replace(/\.StartsWith\s*\(/g, '.startsWith(');
        js = js.replace(/\.EndsWith\s*\(/g, '.endsWith(');
        js = js.replace(/\.IndexOf\s*\(/g, '.indexOf(');
        js = js.replace(/\.LastIndexOf\s*\(/g, '.lastIndexOf(');
        js = js.replace(/\.Contains\(/g, '.includes(');
        js = js.replace(/([A-Za-z_]\w*|\uE000\d+\uE001)((?:\.(?:toUpperCase|toLowerCase|trim)\(\))*)\.Replace\s*\(\s*([^,()]+),\s*([^()]+)\)/g, '__replace($1$2, $3, $4)');
        js = js.replace(/\.Replace\(/g, '.replaceAll(');
        js = js.replace(/(?<![.\w$])(\w+|\uE000\d+\uE001)\.Substring\s*\(/g, '__substring($1, ');
        js = js.replace(/\.Length\b/g, '.length');
        js = js.replace(/\.Split\s*\(/g, '.split(');
        js = js.replace(/\bstring\.Join\s*\(/g, '__join(');
        js = js.replace(/\bstring\s*\.\s*IsNullOrEmpty\s*\(([^)]*)\)/g, '(!$1)');
        js = js.replace(/\bstring\s*\.\s*IsNullOrWhiteSpace\s*\(([^)]*)\)/g, '(!($1 || "").trim())');
        js = js.replace(/\bMath\s*\.\s*(Max|Min|Abs|Round|Floor|Ceiling|Pow|Sqrt)\s*\(/g,
            (_, fn) => 'Math.' + (fn === 'Ceiling' ? 'ceil' : fn.toLowerCase()) + '(');

        js = js.replace(/\bint\.Parse\s*\(/g, '__parseInt(');
        js = js.replace(/\bdouble\.Parse\s*\(/g, '__parseDouble(');

        // .ToString(...) → __toString(...)
        js = translateToStringCalls(js);

        js = js.replace(/\bConsole\s*\.\s*(WriteLine|Write|ReadLine)\s*(?=\()/g, (_, method) => ({
            WriteLine: '__out', Write: '__outNoNl', ReadLine: '__readline'
        })[method]);

        // throw new SomeException(msg) → throw Object.assign(new Error(msg), { __csType: 'SomeException' })
        js = js.replace(/\bthrow\s+new\s+([A-Z]\w*Exception)\s*\(([^)]*)\)/g,
            (_, excType, msg) => `throw Object.assign(new Error(${msg}), { __csType: ${JSON.stringify(excType)} })`);

        // Multi-catch / typed catch support
        js = translateCatchBlocks(js);

        // virtual/override/abstract/sealed 关键字
        js = js.replace(/\b(?:virtual|override|abstract|sealed)\s+/g, '');

        js = translateCasts(js);
        js = translateDivision(js, types);

        // Object initializer: new Student { Name = "x", Score = 85 }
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
            const info = parseLiteralPrefix(literal, 0);
            if (info?.interpolated) return translateInterpolation(literal, types, overloads, unshadowedFields);
            if (info?.verbatim) return JSON.stringify(literal.slice(2, -1).replace(/""/g, '"'));
            return literal;
        });
    }

    function translateCatchBlocks(code) {
        let out = '';
        let pos = 0;
        while (pos < code.length) {
            const slice = code.slice(pos);
            const match = /\btry\s*\{/.exec(slice);
            if (!match) {
                out += slice;
                break;
            }
            const tryStart = pos + match.index;
            const tryBrace = tryStart + match[0].length - 1;
            const tryEnd = findMatchingBrace(code, tryBrace);
            if (tryEnd === -1) {
                out += slice;
                break;
            }
            out += code.slice(pos, tryBrace + 1) + translateCatchBlocks(code.slice(tryBrace + 1, tryEnd)) + '}';
            let cursor = tryEnd + 1;
            const catches = [];
            while (true) {
                const ws = code.slice(cursor).match(/^\s*/)[0].length;
                if (!code.startsWith('catch', cursor + ws) || /\w/.test(code[cursor + ws + 5] || '')) break;
                let scan = cursor + ws + 5;
                scan += code.slice(scan).match(/^\s*/)[0].length;
                let header = null;
                if (code[scan] === '(') {
                    const parenEnd = matchingParenthesis(code, scan);
                    if (parenEnd === -1) break;
                    header = code.slice(scan + 1, parenEnd).trim();
                    scan = parenEnd + 1;
                    scan += code.slice(scan).match(/^\s*/)[0].length;
                }
                if (code[scan] !== '{') break;
                const catchEnd = findMatchingBrace(code, scan);
                if (catchEnd === -1) break;
                const body = translateCatchBlocks(code.slice(scan + 1, catchEnd));
                catches.push({ header, body });
                cursor = catchEnd + 1;
            }
            if (catches.length === 1 && catches[0].header === null) {
                out += ' catch {' + catches[0].body + '}';
            } else if (catches.length > 0) {
                const branches = [];
                let hasCatchAll = false;
                for (let i = 0; i < catches.length; i++) {
                    const { header, body } = catches[i];
                    const parts = header ? header.split(/\s+/).filter(Boolean) : [];
                    const typeName = parts[0] || 'Exception';
                    const varName = parts[1] || '';
                    const patchedBody = varName
                        ? ` const ${varName} = __csErr;` + body.replace(new RegExp('\\b' + varName + '\\.Message\\b', 'g'), varName + '.message')
                        : body;
                    if (!header || typeName === 'Exception') {
                        hasCatchAll = true;
                        branches.push((i === 0 ? '' : ' else ') + '{' + patchedBody + '}');
                        break;
                    }
                    branches.push((i === 0 ? 'if' : ' else if') + ` (__matchErr(__csErr, ${JSON.stringify(typeName)})) {` + patchedBody + '}');
                }
                if (!hasCatchAll) branches.push(' else { throw __csErr; }');
                out += ' catch (__csErr) {' + branches.join('') + ' }';
            }
            pos = cursor;
        }
        return out;
    }

    const number = '(?:\\d+(?:\\.\\d*)?|\\.\\d+)(?:[eE][+-]?\\d+)?';
    const castAtom = '(?:Math\\.trunc|Number)\\s*\\(\\s*(?:' + number + '|[A-Za-z_]\\w*(?:\\[\\s*\\w+\\s*\\])?|\\uE010\\d+\\uE011)\\s*\\)';
    const atom = '(?:' + castAtom + '|' + number + '|[A-Za-z_]\\w*(?:\\[\\s*\\w+\\s*\\])?|\\uE010\\d+\\uE011)';
    const signedAtom = '[+-]?\\s*' + atom;
    const arithmetic = signedAtom + '(?:\\s*[+*/%\\-]\\s*' + signedAtom + ')*';

    function numericType(operand, types) {
        const value = operand.trim().replace(/^[+-]\s*/, '');
        if (/^Math\.trunc\s*\(/.test(value)) return 'int';
        if (/^Number\s*\(/.test(value)) return 'double';
        if (/^\d+$/.test(value)) return 'int';
        if (new RegExp('^' + number + '$').test(value)) return 'double';
        const item = value.match(/^(\w+)\s*\[/);
        if (item) return types.get(item[1])?.match(/^(int|double|float|long|decimal|short|byte)\[\]$/)?.[1];
        const type = types.get(value);
        return ['int', 'float', 'double', 'long', 'decimal', 'short', 'byte'].includes(type) ? type : undefined;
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
        const info = parseLiteralPrefix(code, start);
        if (!info) return start;
        const { interpolated, verbatim, quoteStart } = info;
        const quote = code[quoteStart];
        for (let i = quoteStart + 1; i < code.length; i++) {
            if (verbatim) {
                if (code[i] === '"') {
                    if (code[i + 1] === '"') { i++; continue; }
                    return i + 1;
                }
            } else if (code[i] === '\\') {
                i++;
                continue;
            } else if (code[i] === quote) {
                return i + 1;
            }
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
        const info = parseLiteralPrefix(literal, 0);
        const start = info ? info.quoteStart + 1 : 2;
        const verbatim = Boolean(info?.verbatim);
        const text = literal.slice(start, -1);
        let result = '';
        for (let i = 0; i < text.length; i++) {
            const char = text[i];
            const next = text[i + 1];
            if (!verbatim && char === '\\') {
                result += char + next;
                i++;
            } else if (verbatim && char === '"' && next === '"') {
                result += '\\"';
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
            } else if (verbatim && char === '\\') {
                result += '\\\\';
            } else if (verbatim && char === '"') {
                result += '\\"';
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
