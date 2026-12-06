/**
 * csharp-highlight.js — 零依赖 C# 词法高亮与编辑器同步装饰模块。
 */
(function (global) {
    'use strict';

    const KEYWORDS = new Set([
        'abstract', 'and', 'as', 'async', 'await', 'base', 'bool', 'break', 'byte', 'case',
        'catch', 'char', 'checked', 'class', 'const', 'continue', 'decimal', 'default',
        'delegate', 'do', 'double', 'dynamic', 'else', 'enum', 'event', 'explicit', 'extern',
        'false', 'finally', 'fixed', 'float', 'for', 'foreach', 'from', 'get', 'goto', 'group',
        'if', 'implicit', 'in', 'init', 'int', 'interface', 'internal', 'into', 'is', 'join',
        'let', 'lock', 'long', 'nameof', 'namespace', 'new', 'not', 'null', 'object',
        'operator', 'or', 'orderby', 'out', 'override', 'params', 'partial', 'private',
        'protected', 'public', 'readonly', 'record', 'ref', 'required', 'return', 'sbyte',
        'sealed', 'select', 'set', 'short', 'sizeof', 'stackalloc', 'static', 'string',
        'struct', 'switch', 'this', 'throw', 'true', 'try', 'typeof', 'uint', 'ulong',
        'unchecked', 'unsafe', 'ushort', 'using', 'value', 'var', 'virtual', 'void',
        'volatile', 'when', 'where', 'while', 'yield'
    ]);

    const TYPES = new Set([
        'Console', 'Math', 'String', 'Int32', 'Double', 'Boolean', 'Decimal', 'Convert',
        'Environment', 'Array', 'List', 'Dictionary', 'HashSet', 'Queue', 'Stack',
        'KeyValuePair', 'IEnumerable', 'IList', 'IDictionary', 'IComparable', 'Action', 'Func',
        'Exception', 'FormatException', 'DivideByZeroException', 'IndexOutOfRangeException',
        'ArgumentException', 'ArgumentNullException', 'ArgumentOutOfRangeException',
        'InvalidOperationException', 'StringBuilder', 'DateTime', 'TimeSpan', 'Guid',
        'Random', 'Task', 'Program', 'File', 'Path', 'JsonSerializer'
    ]);

    const TOKEN_RE = /\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$)|(?:\$@|@\$|@)"(?:""|[^"])*(?:"|$)|\$?"(?:\\.|[^"\\\n])*(?:"|$)|'(?:\\.|[^'\\\n])*(?:'|$)|\b\d+(?:\.\d+)?[fFdDmMlLuU]*\b|\b[A-Za-z_]\w*\b/g;

    function escapeHtml(text) {
        return String(text)
            .replaceAll('&', '&amp;')
            .replaceAll('<', '&lt;')
            .replaceAll('>', '&gt;');
    }

    function highlightCSharp(code) {
        const source = String(code || '');
        if (!source) return '';
        let out = '';
        let last = 0;
        TOKEN_RE.lastIndex = 0;
        for (const match of source.matchAll(TOKEN_RE)) {
            if (match.index > last) out += escapeHtml(source.slice(last, match.index));
            const tok = match[0];
            let cls = '';
            if (tok.startsWith('//') || tok.startsWith('/*')) cls = 'cs-com';
            else if (tok.startsWith('"') || tok.startsWith('$"') || tok.startsWith('@"') || tok.startsWith('$@"') || tok.startsWith("'")) cls = 'cs-str';
            else if (/^\d/.test(tok)) cls = 'cs-num';
            else if (KEYWORDS.has(tok)) cls = 'cs-kw';
            else if (TYPES.has(tok)) cls = 'cs-type';
            out += cls ? `<span class="${cls}">${escapeHtml(tok)}</span>` : escapeHtml(tok);
            last = match.index + tok.length;
        }
        if (last < source.length) out += escapeHtml(source.slice(last));
        return out;
    }

    function attachHighlight(editor) {
        if (!editor || !editor.parentElement) return;
        const pre = document.createElement('pre');
        pre.className = 'code-highlight';
        pre.id = 'editorHighlight';
        pre.setAttribute('aria-hidden', 'true');
        editor.parentElement.insertBefore(pre, editor);
        editor.classList.add('has-highlight');

        const syncScroll = () => {
            pre.scrollTop = editor.scrollTop;
            pre.scrollLeft = editor.scrollLeft;
        };
        const render = () => {
            const val = editor.value;
            pre.innerHTML = highlightCSharp(val) + '\n';
            syncScroll();
        };

        editor.addEventListener('input', render);
        editor.addEventListener('scroll', syncScroll);
        editor.addEventListener('editor-refresh', render);
        render();
    }

    if (typeof document !== 'undefined') {
        document.querySelectorAll('.code-input').forEach(attachHighlight);
    }

    global.CSharpHighlight = { highlightCSharp };
})(typeof globalThis !== 'undefined' ? globalThis : window);
