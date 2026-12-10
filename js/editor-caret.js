(function () {
    const caretHeight = 16;
    const finePointer = matchMedia('(pointer: fine)');
    const forcedColors = matchMedia('(forced-colors: active)');
    const metrics = document.createElement('canvas').getContext('2d');
    if (!metrics || typeof ResizeObserver !== 'function') return;

    function attachCaret(editor) {
        const gutter = editor.parentElement.querySelector('.editor-gutter');
        const activeLine = editor.parentElement.querySelector('.editor-active-line');
        const mirror = document.createElement('div');
        mirror.className = 'code-caret-mirror';
        mirror.setAttribute('aria-hidden', 'true');
        const text = mirror.appendChild(document.createTextNode(''));
        const caret = document.createElement('span');
        caret.className = 'code-caret';
        caret.style.height = caretHeight + 'px';
        caret.setAttribute('aria-hidden', 'true');
        mirror.hidden = caret.hidden = true;
        editor.after(mirror, caret);

        const range = document.createRange();
        let scheduled = false;
        let composing = false;
        let mirrored;
        let font;
        let capHeight;
        let descent;
        let lineStarts = [0];
        let gutterSignature;
        let revealOffset;

        function hideCaret() {
            caret.hidden = true;
            editor.classList.remove('has-compact-caret');
        }

        function hasAmbiguousPosition(value, index) {
            if (!index || index === value.length || value[index - 1] === '\n' || value[index] === '\n') return false;

            // The browser knows the caret's affinity at a wrap or bidirectional boundary.
            range.setStart(text, index - 1);
            range.setEnd(text, index);
            const before = range.getBoundingClientRect();
            range.setStart(text, index);
            range.setEnd(text, index + 1);
            const after = range.getBoundingClientRect();
            return before.bottom <= after.top || after.bottom <= before.top || Math.abs(before.right - after.left) > 1;
        }

        function boundsAt(offset) {
            range.setStart(text, offset);
            range.collapse(true);
            return range.getBoundingClientRect();
        }

        function lineMetrics(index, origin, style) {
            const direct = boundsAt(lineStarts[index]);
            if (direct.height > 0) return direct;
            const rowHeight = parseFloat(style.lineHeight) || 22;
            const padTop = parseFloat(style.paddingTop) || 14;
            for (let next = index + 1; next < lineStarts.length; next++) {
                const nb = boundsAt(lineStarts[next]);
                if (nb.height > 0) {
                    return { top: nb.top - (next - index) * rowHeight, height: nb.height };
                }
            }
            for (let prev = index - 1; prev >= 0; prev--) {
                const lineEnd = prev + 1 < lineStarts.length ? lineStarts[prev + 1] - 1 : text.data.length;
                if (lineEnd > lineStarts[prev]) {
                    const pb = boundsAt(lineEnd - 1);
                    if (pb.height > 0) {
                        return { top: pb.top + (index - prev) * rowHeight, height: pb.height };
                    }
                }
            }
            return { top: origin.top + padTop + index * rowHeight, height: rowHeight };
        }

        function drawLineNumbers(origin, style) {
            if (!gutter) return;
            const scroll = editor.scrollTop;
            const numbers = [];
            // Find the first visible logical line, even when long lines wrap or contain empty lines.
            let start = 0;
            let end = lineStarts.length;
            while (start < end) {
                const index = Math.floor((start + end) / 2);
                if (lineMetrics(index, origin, style).top - origin.top < scroll) start = index + 1;
                else end = index;
            }
            for (let index = Math.max(0, start - 1); index < lineStarts.length; index++) {
                const bounds = lineMetrics(index, origin, style);
                const top = bounds.top - origin.top - scroll + (bounds.height - 14) / 2 + editor.clientTop;
                if (top >= editor.clientHeight) break;
                if (top + 14 >= 0) numbers.push([index + 1, top]);
            }
            const diagnostic = Number(editor.dataset.diagnosticLine);
            const signature = diagnostic + ':' + numbers.map(([line, top]) => line + ':' + top).join(',');
            if (signature === gutterSignature) return;
            gutterSignature = signature;
            gutter.replaceChildren(...numbers.map(([line, top]) => {
                const number = document.createElement('span');
                number.className = line === diagnostic ? 'gutter-line is-error' : 'gutter-line';
                number.textContent = line;
                number.style.top = top + 'px';
                return number;
            }));
        }

        function renderCaret() {
            scheduled = false;
            const { value, selectionStart, selectionEnd, clientWidth, clientHeight } = editor;
            if (!clientWidth || !clientHeight) {
                hideCaret();
                mirror.hidden = true;
                return;
            }

            mirror.hidden = false;
            mirror.style.width = clientWidth + 'px';
            if (value !== mirrored) {
                mirrored = value;
                // Keep the final empty line measurable without changing the textarea.
                text.data = value.endsWith('\n') || !value ? value + '\u200b' : value;
                lineStarts = [0, ...Array.from(value.matchAll(/\n/g), match => match.index + 1)];
            }
            const origin = mirror.getBoundingClientRect();
            const style = getComputedStyle(editor);
            if (revealOffset !== undefined) {
                const revealLine = Math.max(0, value.slice(0, revealOffset).split('\n').length - 1);
                const directReveal = boundsAt(Math.min(revealOffset, value.length));
                const top = (directReveal.height > 0 ? directReveal.top : lineMetrics(revealLine, origin, style).top) - origin.top;
                if (top < editor.scrollTop || top > editor.scrollTop + clientHeight - 20) {
                    editor.scrollTop = top - clientHeight / 3;
                }
                revealOffset = undefined;
            }
            drawLineNumbers(origin, style);

            if (activeLine) {
                if (document.activeElement === editor && selectionStart === selectionEnd && !composing) {
                    const rowHeight = parseFloat(style.lineHeight) || 22;
                    const curBounds = boundsAt(selectionStart);
                    let lineTop;
                    if (curBounds.height > 0) {
                        lineTop = curBounds.top - origin.top - editor.scrollTop + editor.clientTop - (rowHeight - curBounds.height) / 2;
                    } else {
                        let lineIdx = 0;
                        for (let i = 0; i < lineStarts.length; i++) {
                            if (lineStarts[i] <= selectionStart) lineIdx = i;
                            else break;
                        }
                        lineTop = lineMetrics(lineIdx, origin, style).top - origin.top - editor.scrollTop + editor.clientTop;
                    }
                    if (Number.isFinite(lineTop) && lineTop + rowHeight >= 0 && lineTop <= clientHeight) {
                        activeLine.style.height = rowHeight + 'px';
                        activeLine.style.transform = `translateY(${lineTop}px)`;
                        activeLine.hidden = false;
                    } else {
                        activeLine.hidden = true;
                    }
                } else {
                    activeLine.hidden = true;
                }
            }

            if (document.activeElement !== editor || !document.hasFocus() || composing
                || selectionStart !== selectionEnd || !finePointer.matches || forcedColors.matches) {
                hideCaret();
                return;
            }
            if (hasAmbiguousPosition(value, selectionStart)) {
                hideCaret();
                return;
            }

            const currentFont = style.fontSize + ' ' + style.fontFamily;
            if (currentFont !== font) {
                font = currentFont;
                metrics.font = font;
                const glyph = metrics.measureText('H');
                capHeight = Math.round(glyph.actualBoundingBoxAscent);
                descent = glyph.fontBoundingBoxDescent;
            }

            const bounds = boundsAt(selectionStart);
            const x = bounds.left - origin.left - editor.scrollLeft;
            const y = bounds.bottom - origin.top - editor.scrollTop - descent - (capHeight + caretHeight) / 2;
            if (!bounds.height || !capHeight || !Number.isFinite(y)
                || x < 0 || y < 0 || x >= clientWidth || y + caretHeight > clientHeight) {
                hideCaret();
                return;
            }

            const left = x + editor.offsetLeft + editor.clientLeft + 'px';
            const top = y + editor.offsetTop + editor.clientTop + 'px';
            const moved = caret.hidden || caret.style.left !== left || caret.style.top !== top;
            caret.style.left = left;
            caret.style.top = top;
            caret.hidden = false;
            editor.classList.add('has-compact-caret');
            if (moved) {
                const [blink] = caret.getAnimations();
                if (blink) blink.currentTime = 0;
            }
        }

        function refreshCaret() {
            if (scheduled) return;
            scheduled = true;
            requestAnimationFrame(renderCaret);
        }

        for (const event of ['focus', 'blur', 'input', 'select', 'selectionchange', 'keydown', 'pointerup', 'scroll']) {
            editor.addEventListener(event, refreshCaret);
        }
        editor.addEventListener('editor-refresh', event => {
            if (Number.isInteger(event.detail?.offset)) revealOffset = event.detail.offset;
            refreshCaret();
        });
        editor.addEventListener('compositionstart', () => {
            composing = true;
            hideCaret();
        });
        editor.addEventListener('compositionend', () => {
            composing = false;
            refreshCaret();
        });
        window.addEventListener('focus', refreshCaret);
        window.addEventListener('blur', () => {
            hideCaret();
            if (activeLine) activeLine.hidden = true;
        });
        finePointer.addEventListener('change', refreshCaret);
        forcedColors.addEventListener('change', refreshCaret);
        new ResizeObserver(() => {
            if (document.documentElement.classList.contains('is-rail-animating')) return;
            refreshCaret();
        }).observe(editor);
        refreshCaret();
    }

    document.querySelectorAll('.code-input').forEach(attachCaret);
})();
