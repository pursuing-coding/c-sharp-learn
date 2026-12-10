(function () {
    const $ = id => document.getElementById(id);
    const allLessons = getAllLessonsFlat();
    const knownIds = new Set(allLessons.map(item => item.id));
    const finalLessonId = 'c13l3';
    const firstLocalIndex = allLessons.findIndex(item => item.id === 'c8l1');
    const appShell = document.querySelector('.app-shell');
    const workspace = document.querySelector('.workspace');
    const sidebar = $('sidebar');
    const sidebarScrim = $('sidebarScrim');
    const sidebarBody = $('sidebarBody');
    const catalogButton = $('btnCatalog');
    const railToggle = $('railToggle');
    const backHall = $('backHall');
    const btnCheatsheet = $('btnCheatsheet');
    const cheatsheetModal = $('cheatsheetModal');
    const btnCloseCheatsheet = $('btnCloseCheatsheet');
    const cheatsheetGrid = $('cheatsheetGrid');
    const resetModal = $('resetModal');
    const btnCloseReset = $('btnCloseReset');
    const btnCancelReset = $('btnCancelReset');
    const btnConfirmReset = $('btnConfirmReset');
    const tutorial = $('tutorial');
    const lessonThink = $('lessonThink');
    const answerPanel = $('answerPanel');
    const answerButton = $('btnAnswer');
    const btnCopyRawAnswer = $('btnCopyRawAnswer');
    const dialog = $('focusModal');
    const toast = $('toast');
    const projectBridge = $('projectBridge');
    const hintPanel = $('hintPanel');
    const hintButton = $('btnHint');

    const CS_CHEATSHEET = [
        {
            title: '变量、常量与字符串插值',
            code: [
                'int age = 18;',
                'double rate = 3.14;',
                'decimal price = 19.99m;',
                'const int MaxRetry = 3;',
                'var name = "小明";',
                'Console.WriteLine($"{name}：{price:F2} 元");'
            ].join('\n')
        },
        {
            title: '类型转换与安全解析',
            code: [
                'double d = 10;              // 隐式转换',
                'int n = (int)3.9;           // 3（截断小数）',
                'int a = int.Parse("42");    // 非数字抛异常',
                'if (int.TryParse(s, out int v))',
                '    Console.WriteLine(v);',
                'string txt = a.ToString();'
            ].join('\n')
        },
        {
            title: '条件分支与循环',
            code: [
                'string tag = n % 2 == 0 ? "偶" : "奇";',
                'switch (op) {',
                '    case "+": return a + b;',
                '    default:  return 0;',
                '}',
                'for (int i = 0; i < 5; i++) { ... }',
                'foreach (int x in nums) { ... }'
            ].join('\n')
        },
        {
            title: '数组与字符串常用方法',
            code: [
                'int[] nums = { 10, 20, 30 };',
                'int len = nums.Length;',
                'string s = " a,b,c ".Trim().ToUpper();',
                'string[] parts = s.Split(\',\');',
                'string joined = string.Join("-", parts);',
                'bool has = s.Contains("A");'
            ].join('\n')
        },
        {
            title: '方法、重载与递归',
            code: [
                'static int Add(int a, int b) => a + b;',
                'static double Add(double a, double b)',
                '    => a + b;',
                '',
                'static int Fact(int n)',
                '    => n <= 1 ? 1 : n * Fact(n - 1);'
            ].join('\n')
        },
        {
            title: '类、构造函数与属性封装',
            code: [
                'class Account {',
                '    public string Owner { get; }',
                '    public int Balance { get; private set; }',
                '    public Account(string o, int b) {',
                '        Owner = o; Balance = b;',
                '    }',
                '}'
            ].join('\n')
        },
        {
            title: '继承、多态、接口与枚举',
            code: [
                'interface IPlayable { void Play(); }',
                'abstract class Shape {',
                '    public abstract double Area();',
                '}',
                'class Dog : Animal {',
                '    public override void Speak() { ... }',
                '}',
                'enum Status { Pending, Paid, Shipped }'
            ].join('\n')
        },
        {
            title: 'List 与 Dictionary 集合',
            code: [
                'var list = new List<int> { 3, 1, 2 };',
                'list.Add(4); list.Sort(); // 数量 .Count',
                'var map = new Dictionary<string, int>();',
                'map["ok"] = 1;',
                'if (map.TryGetValue("ok", out int v))',
                '    Console.WriteLine(v);'
            ].join('\n')
        },
        {
            title: '异常处理与空值安全',
            code: [
                'string? name = null;',
                'string safe = name ?? "匿名";',
                'try { int x = 100 / int.Parse(s); }',
                'catch (FormatException) { ... }',
                'catch (DivideByZeroException) { ... }',
                'finally { /* 必定执行收尾 */ }'
            ].join('\n')
        },
        {
            title: '现代 .NET 语法预览',
            code: [
                'string txt = op switch {',
                '    "+" => "加",',
                '    _   => "其他"',
                '};',
                'record Student(string Name, int Score);',
                '// LINQ: nums.Where(x => x > 0).Sum()'
            ].join('\n')
        }
    ];

    const checkIconSvg = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>';
    const lockIconSvg = '<span class="lesson-lock" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="11" width="16" height="10" rx="2.5"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg></span>';

    const view = {
        editor: $('codeInput'), output: $('outputContent'), run: $('btnRun'), status: $('runStatus'),
        inputArea: $('inputArea'), input: $('stdinInput'), submit: $('btnSubmitInput'), inputHint: $('inputHint'),
        outputArea: $('outputArea'), outputState: $('outputState'), difference: $('outputDifference'), clear: $('btnClearOutput')
    };

    let currentIndex = 0;
    let activeRun = null;
    let toastTimer;
    let themeFadeTimer;
    let focusOpener;
    let loadedDraft = null;
    let composing = false;
    let progressSignature;
    let resetAt = Storage.getResetAt();
    let diagnostic;
    let retryCase;

    // Keyboard-only focus rings (never shown on mouse/touch clicks)
    document.addEventListener('keydown', event => {
        if (event.key === 'Tab' || event.key === 'Escape' || event.key.startsWith('Arrow')) {
            document.documentElement.classList.add('is-keyboard-nav');
        }
    }, true);
    document.addEventListener('pointerdown', () => {
        document.documentElement.classList.remove('is-keyboard-nav');
    }, true);

    function currentLesson() {
        return allLessons[currentIndex].lesson;
    }

    function isUnlocked(index, completed = new Set(Storage.load().completedLessons)) {
        return index === 0 || completed.has(allLessons[index - 1].id);
    }

    function showToast(message, type) {
        toast.textContent = message;
        toast.className = 'toast show' + (type === 'warn' ? ' warn' : '');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => { toast.className = 'toast'; }, 3000);
    }

    function applyTheme(theme) {
        const value = theme === 'dark' ? 'dark' : 'light';
        document.documentElement.dataset.theme = value;
        $('btnTheme').setAttribute('aria-pressed', String(value === 'dark'));
        const meta = $('themeColor');
        if (meta) meta.content = value === 'dark' ? '#081014' : '#eef7f5';
    }

    let railAnimTimer;
    function syncRailToggle() {
        if (!railToggle) return;
        const collapsed = document.documentElement.dataset.rail === 'collapsed';
        railToggle.setAttribute('aria-expanded', String(!collapsed));
        railToggle.setAttribute('aria-label', collapsed ? '展开课程目录' : '收起课程目录');
        railToggle.title = collapsed ? '展开课程目录' : '收起课程目录';
        sidebar.inert = collapsed && window.innerWidth > 980;
    }

    function setRailCollapsed(collapsed, animate = true) {
        const root = document.documentElement;
        const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
        const useAnim = animate && !reduced && Boolean(workspace);
        clearTimeout(railAnimTimer);
        if (useAnim) {
            root.classList.add('is-rail-animating');
            void workspace.offsetWidth;
        }
        if (collapsed) root.dataset.rail = 'collapsed';
        else delete root.dataset.rail;
        try { localStorage.setItem('csharp_rail', collapsed ? 'collapsed' : 'expanded'); } catch {}
        syncRailToggle();
        if (useAnim) {
            railAnimTimer = setTimeout(() => {
                root.classList.remove('is-rail-animating');
                refreshEditor();
            }, 320);
        } else {
            root.classList.remove('is-rail-animating');
            refreshEditor();
        }
    }

    function syncSheetBackdropBlur() {
        const open = Boolean(cheatsheetModal?.classList.contains('is-open') || resetModal?.classList.contains('is-open'));
        document.body.classList.toggle('is-sheet-open', open);
    }

    function openSheet(backdrop, focusTarget) {
        if (!backdrop) return;
        clearTimeout(backdrop._closeTimer);
        backdrop.hidden = false;
        backdrop.style.pointerEvents = '';
        backdrop.setAttribute('aria-hidden', 'false');
        void backdrop.offsetWidth;
        backdrop.classList.add('is-open');
        if (appShell) appShell.inert = true;
        syncSheetBackdropBlur();
        focusTarget?.focus({ preventScroll: true });
    }

    function closeSheet(backdrop, restoreFocusTo, { immediate = false } = {}) {
        if (!backdrop || backdrop.hidden) return;
        clearTimeout(backdrop._closeTimer);
        backdrop.classList.remove('is-open');
        backdrop.setAttribute('aria-hidden', 'true');
        backdrop.style.pointerEvents = 'none';
        if (!cheatsheetModal?.classList.contains('is-open') && !resetModal?.classList.contains('is-open')) {
            if (appShell) appShell.inert = false;
        }
        syncSheetBackdropBlur();
        const reduced = immediate || matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (reduced) {
            backdrop.hidden = true;
            backdrop.style.pointerEvents = '';
        } else {
            backdrop._closeTimer = setTimeout(() => {
                if (!backdrop.classList.contains('is-open')) {
                    backdrop.hidden = true;
                    backdrop.style.pointerEvents = '';
                }
            }, 170);
        }
        restoreFocusTo?.focus({ preventScroll: true });
    }

    function renderCheatsheet() {
        if (!cheatsheetGrid || cheatsheetGrid.childElementCount > 0) return;
        cheatsheetGrid.innerHTML = CS_CHEATSHEET.map(item => {
            const highlighted = globalThis.CSharpHighlight
                ? CSharpHighlight.highlightCSharp(item.code)
                : item.code.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
            return `<section class="cheat-card"><div class="cheat-card-head">${item.title}</div><pre><code>${highlighted}</code></pre></section>`;
        }).join('');
    }

    function animateThinkDisclosure(details) {
        const body = details.querySelector('.think-body');
        if (!body || typeof body.animate !== 'function' || matchMedia('(prefers-reduced-motion: reduce)').matches) {
            details.open = !details.open;
            return;
        }
        details._anim?.cancel();
        if (!details.open) {
            details.open = true;
            const endHeight = body.scrollHeight;
            const anim = body.animate(
                [{ height: '0px', opacity: 0 }, { height: endHeight + 'px', opacity: 1 }],
                { duration: 200, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
            );
            details._anim = anim;
            anim.onfinish = () => { if (details._anim === anim) details._anim = null; };
        } else {
            const startHeight = body.offsetHeight;
            const anim = body.animate(
                [{ height: startHeight + 'px', opacity: 1 }, { height: '0px', opacity: 0 }],
                { duration: 180, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
            );
            details._anim = anim;
            anim.onfinish = () => {
                if (details._anim === anim) {
                    details._anim = null;
                    details.open = false;
                }
            };
        }
    }

    function toggleTheme() {
        const next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
        const persist = () => {
            applyTheme(next);
            try {
                localStorage.setItem('csharp_theme', next);
                localStorage.setItem('pursuing-coding.theme', next);
            } catch {}
        };
        const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (typeof document.startViewTransition === 'function' && !reduced) {
            document.documentElement.classList.add('is-theme-switching');
            const transition = document.startViewTransition(() => persist());
            transition.finished.finally(() => {
                document.documentElement.classList.remove('is-theme-switching');
            });
            return;
        }
        document.documentElement.classList.add('is-theme-fading');
        clearTimeout(themeFadeTimer);
        persist();
        themeFadeTimer = setTimeout(() => {
            document.documentElement.classList.remove('is-theme-fading');
        }, 240);
    }

    function saveDraft(view) {
        if (Storage.getResetAt() !== resetAt) {
            syncStoredProgress();
            return;
        }
        const id = currentLesson().id;
        const previous = loadedDraft;
        const pending = Storage.hasPendingDraft(id, resetAt);
        loadedDraft = view.editor.value;
        if (previous === loadedDraft && !pending) return;
        const saved = Storage.saveCode(id, loadedDraft, resetAt, previous);
        if (!saved && !pending) showToast('草稿暂存在此页，可能有另一页的改动或浏览器暂时无法保存。', 'warn');
        updateDraftState();
    }

    function updateDraftState() {
        const { status } = Storage.draftState(currentLesson().id, resetAt);
        const label = { empty: '', saved: '已保存', pending: '仅存于此页', conflict: '有两份草稿' }[status];
        const state = $('draftState');
        if (state.textContent !== label) state.textContent = label;
        state.dataset.status = status;
        const button = $('btnDownloadDraft');
        button.title = status === 'conflict' ? '下载两份草稿' : '下载当前代码';
        button.setAttribute('aria-label', button.title);
    }

    function download(blob, filename) {
        const anchor = document.createElement('a');
        anchor.href = URL.createObjectURL(blob);
        anchor.download = filename;
        document.body.append(anchor);
        anchor.click();
        anchor.remove();
        const url = anchor.href;
        setTimeout(() => URL.revokeObjectURL(url), 30000);
    }

    function setCatalog(open, returnFocus = false) {
        sidebar.classList.toggle('open', open);
        if (sidebarScrim) sidebarScrim.hidden = !open;
        catalogButton.setAttribute('aria-expanded', String(open));
        if (returnFocus) catalogButton.focus();
    }

    function updateLessonFacts(completed = new Set(Storage.load().completedLessons)) {
        const lesson = currentLesson();
        const done = completed.has(lesson.id);
        const usedAnswer = Storage.hasUsedAnswer(lesson.id, resetAt);
        const pill = done
            ? (usedAnswer
                ? '<span class="fact-pill warn"><span class="fact-dot" aria-hidden="true"></span>已通过（参考过答案）</span>'
                : '<span class="fact-pill done"><span class="fact-dot" aria-hidden="true"></span>已通关</span>')
            : '<span class="fact-pill"><span class="fact-dot" aria-hidden="true"></span>进行中</span>';
        $('lessonFacts').innerHTML = pill;
    }

    function renderProgress(progress = Storage.load()) {
        const completed = new Set(progress.completedLessons.filter(id => knownIds.has(id)));
        const signature = `${currentIndex}:${[...completed].sort().join(',')}`;
        if (signature === progressSignature) return;
        progressSignature = signature;
        const activeButton = sidebarBody.contains(document.activeElement) ? document.activeElement.dataset.idx : null;
        const currentId = allLessons[currentIndex].id;
        const indices = new Map(allLessons.map((item, index) => [item.id, index]));
        sidebarBody.innerHTML = CHAPTERS_DATA.map(stage => {
            const chapters = stage.chapters.map(chapter => {
                const count = chapter.lessons.filter(lesson => completed.has(lesson.id)).length;
                const dot = count === chapter.lessons.length ? 'done' : count ? 'partial' : '';
                const lessons = chapter.lessons.map(lesson => {
                    const index = indices.get(lesson.id);
                    const num = String(index + 1).padStart(2, '0');
                    const done = completed.has(lesson.id);
                    const locked = !isUnlocked(index, completed);
                    const active = lesson.id === currentId;
                    const leftMark = done ? checkIconSvg : num;
                    const lockMark = locked ? lockIconSvg : '';
                    const status = done ? '已完成' : locked ? '未解锁' : '可学习';
                    return `<button type="button" class="sb-lesson${done ? ' done' : ''}${active ? ' active' : ''}" data-idx="${index}" ${active ? 'aria-current="step"' : ''} ${locked ? 'disabled' : ''}><span class="ls-num" aria-hidden="true">${leftMark}</span><span class="ls-name">${lesson.title}</span>${lockMark}<span class="sr-only">（${status}）</span></button>`;
                }).join('');
                return `<div class="sb-chapter"><span class="ch-dot ${dot}" aria-hidden="true"></span>${chapter.title.replace(/^第 \d+ 章：/, '')}</div>${lessons}`;
            }).join('');
            return `<section class="sb-stage-group"><div class="sb-stage">${stage.stage}</div>${chapters}</section>`;
        }).join('');
        if (activeButton !== null) sidebarBody.querySelector(`button[data-idx="${activeButton}"]`)?.focus({ preventScroll: true });

        const percent = Math.round(completed.size / allLessons.length * 100);
        $('progressFill').style.width = percent + '%';
        $('progressText').textContent = `${completed.size}/${allLessons.length} 关`;
        if ($('progressPercent')) $('progressPercent').textContent = percent + '%';
        $('catalogCount').textContent = `${completed.size}/${allLessons.length}`;
        document.querySelector('.progress-track').setAttribute('aria-valuenow', String(percent));

        $('btnPrev').disabled = currentIndex === 0;
        const nextIndex = currentIndex + 1;
        const atEnd = nextIndex === allLessons.length;
        const nextBtn = $('btnNext');
        nextBtn.disabled = atEnd || !isUnlocked(nextIndex, completed);
        if (nextBtn.disabled) nextBtn.removeAttribute('title');
        else nextBtn.title = '下一关 Alt+→';

        updateLessonFacts(completed);
        projectBridge.hidden = currentId !== finalLessonId || !completed.has(finalLessonId);
        renderOutputActions();
    }

    function renderInlineCode(text) {
        const escaped = String(text ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;');
        return escaped.replace(/`([^`]+)`/g, '<code>$1</code>');
    }

    function setHint(open, returnFocus = false, { immediate = false } = {}) {
        hintButton.setAttribute('aria-expanded', String(open));
        hintPanel._anim?.cancel();
        const reduced = immediate || typeof hintPanel.animate !== 'function' || matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (open) {
            if (!hintPanel.hidden) return;
            hintPanel.hidden = false;
            if (!reduced) {
                const targetHeight = hintPanel.scrollHeight;
                const anim = hintPanel.animate(
                    [{ height: '0px', opacity: 0, overflow: 'hidden' }, { height: targetHeight + 'px', opacity: 1, overflow: 'hidden' }],
                    { duration: 190, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
                );
                hintPanel._anim = anim;
                anim.onfinish = () => { if (hintPanel._anim === anim) hintPanel._anim = null; };
            }
        } else {
            if (hintPanel.hidden) {
                if (returnFocus) hintButton.focus();
                return;
            }
            if (reduced) {
                hintPanel.hidden = true;
            } else {
                const startHeight = hintPanel.offsetHeight;
                const anim = hintPanel.animate(
                    [{ height: startHeight + 'px', opacity: 1, overflow: 'hidden' }, { height: '0px', opacity: 0, overflow: 'hidden' }],
                    { duration: 150, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
                );
                hintPanel._anim = anim;
                anim.onfinish = () => {
                    if (hintPanel._anim === anim) {
                        hintPanel._anim = null;
                        hintPanel.hidden = true;
                    }
                };
            }
            if (returnFocus) hintButton.focus();
        }
    }

    function isAnswerOpen() {
        return answerPanel.classList.contains('is-open');
    }

    function closeAnswer(returnFocus = false) {
        if (!isAnswerOpen()) return;
        answerPanel.classList.remove('is-open');
        answerPanel.setAttribute('aria-hidden', 'true');
        answerPanel.inert = true;
        answerButton.setAttribute('aria-expanded', 'false');
        if (returnFocus) answerButton.focus();
    }

    async function copyText(text) {
        try {
            if (navigator.clipboard?.writeText) {
                await navigator.clipboard.writeText(text);
                return true;
            }
        } catch {}
        try {
            const area = document.createElement('textarea');
            area.value = text;
            area.style.position = 'fixed';
            area.style.opacity = '0';
            document.body.append(area);
            area.select();
            const ok = document.execCommand('copy');
            area.remove();
            return ok;
        } catch {
            return false;
        }
    }

    function openAnswer() {
        const lesson = currentLesson();
        if (!Storage.isCompleted(lesson.id, resetAt)) {
            Storage.markUsedAnswer(lesson.id, resetAt);
        }
        const answerEl = $('answerCode');
        if (globalThis.CSharpHighlight) {
            answerEl.innerHTML = CSharpHighlight.highlightCSharp(lesson.answer);
        } else {
            answerEl.textContent = lesson.answer;
        }
        if (btnCopyRawAnswer) {
            btnCopyRawAnswer.textContent = '复制代码';
            btnCopyRawAnswer.classList.remove('copied');
        }
        answerPanel.inert = false;
        answerPanel.setAttribute('aria-hidden', 'false');
        answerPanel.classList.add('is-open');
        answerButton.setAttribute('aria-expanded', 'true');
        $('btnCloseAnswer').focus({ preventScroll: true });
    }

    function decorateTutorialCodeBlocks() {
        const guide = $('lessonGuide');
        guide.querySelectorAll('pre').forEach(pre => {
            const codeEl = pre.querySelector('code');
            const raw = (codeEl || pre).textContent;
            if (codeEl && globalThis.CSharpHighlight) {
                codeEl.innerHTML = CSharpHighlight.highlightCSharp(raw);
            }
            const wrap = document.createElement('div');
            wrap.className = 'code-block-wrap';
            pre.parentNode.insertBefore(wrap, pre);

            const bar = document.createElement('div');
            bar.className = 'code-block-bar';
            const lang = document.createElement('span');
            lang.className = 'code-block-lang';
            lang.textContent = 'C#';

            const copyBtn = document.createElement('button');
            copyBtn.type = 'button';
            copyBtn.className = 'copy-snippet-btn';
            copyBtn.textContent = '复制';
            copyBtn.setAttribute('aria-label', '复制示例代码');
            copyBtn.addEventListener('click', async () => {
                const ok = await copyText(raw);
                copyBtn.textContent = ok ? '已复制' : '复制失败';
                if (ok) copyBtn.classList.add('copied');
                setTimeout(() => {
                    copyBtn.textContent = '复制';
                    copyBtn.classList.remove('copied');
                }, 1400);
            });
            bar.append(lang, copyBtn);
            wrap.append(bar, pre);
        });

        for (const containerId of ['lessonTaskContent', 'focusTaskContent']) {
            const container = $(containerId);
            if (!container) continue;
            container.querySelectorAll('pre').forEach(pre => {
                if (pre.parentElement?.classList.contains('code-block-wrap')) return;
                const wrap = document.createElement('div');
                wrap.className = 'code-block-wrap';
                pre.parentNode.insertBefore(wrap, pre);
                const bar = document.createElement('div');
                bar.className = 'code-block-bar';
                const label = document.createElement('span');
                label.className = 'code-block-lang';
                label.textContent = '预期输出';
                bar.append(label);
                wrap.append(bar, pre);
            });
        }
    }

    function escapeInline(text) {
        return String(text || '')
            .replaceAll('&', '&amp;')
            .replaceAll('<', '&lt;')
            .replaceAll('>', '&gt;');
    }

    function renderLessonThink(lesson) {
        if (!lessonThink) return;
        if (!lesson.think?.question || !lesson.think?.answer) {
            lessonThink.innerHTML = '';
            return;
        }
        lessonThink.innerHTML = `
            <details class="think-card">
                <summary>
                    <span class="think-summary-left">
                        <span class="think-badge">思考一下</span>
                        <span class="think-question">${escapeInline(lesson.think.question)}</span>
                    </span>
                    <svg class="think-chevron" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>
                </summary>
                <div class="think-body">
                    <p class="think-answer">${escapeInline(lesson.think.answer)}</p>
                </div>
            </details>
        `;
    }

    function showOutput(view, text, isError = false, state = text ? 'result' : 'idle') {
        view.outputArea.dataset.state = state;
        view.output.textContent = text;
        $('outputLabel').textContent = '输出';
        view.output.classList.toggle('has-error', isError);
        view.outputState.textContent = '';
        view.clear.disabled = !text;
        showDifference(view, '');
        setDiagnostic();
    }

    function showDifference(view, message) {
        view.difference.hidden = !message;
        view.difference.textContent = message;
    }

    function markEdited(view) {
        const previous = Boolean(view.output.textContent);
        view.outputArea.dataset.state = previous ? 'stale' : 'idle';
        view.outputState.textContent = previous ? '代码已修改 · 显示上次结果' : '尚未运行';
        showDifference(view, '');
        setDiagnostic();
        setStatus(view);
    }

    function refreshEditor(offset) {
        view.editor.dispatchEvent(new CustomEvent('editor-refresh', { detail: { offset } }));
    }

    function setDiagnostic(value) {
        diagnostic = value;
        if (value) view.editor.dataset.diagnosticLine = value.line;
        else delete view.editor.dataset.diagnosticLine;
        refreshEditor();
        renderOutputActions();
    }

    function renderOutputActions() {
        const locate = $('btnLocateError');
        const replay = $('btnReplayCase');
        const project = $('btnContinueProject');
        const nextBtn = $('btnNextLesson');
        locate.hidden = !diagnostic;
        if (diagnostic) locate.textContent = `定位第 ${diagnostic.line} 行`;
        replay.hidden = !retryCase || Boolean(activeRun);
        project.hidden = projectBridge.hidden || (!focusModeOpen() && (
            projectBridge.open || view.outputArea.dataset.state !== 'result'
        ));
        const canNext = !activeRun
            && currentIndex + 1 < allLessons.length
            && Storage.isCompleted(currentLesson().id, resetAt)
            && view.outputArea.dataset.state === 'result'
            && !view.output.classList.contains('has-error');
        nextBtn.hidden = !canNext;
        $('outputActions').hidden = locate.hidden && replay.hidden && project.hidden && nextBtn.hidden;
    }

    function setStatus(view, message = '', state = '') {
        view.status.textContent = message;
        view.status.className = state ? 'run-status ' + state : 'run-status';
    }

    function setRunning(view, running) {
        const label = running ? '停止' : '运行';
        view.run.dataset.running = String(running);
        view.run.querySelector('.run-label').textContent = label;
        view.run.setAttribute('aria-label', label + '代码');
    }

    function cancelRun({ announce = false } = {}) {
        if (!activeRun) return;
        const { view, controller } = activeRun;
        activeRun = null;
        controller.abort();
        setRunning(view, false);
        setStatus(view, announce ? '已停止' : '');
        if (view.outputArea.dataset.state === 'running') {
            view.outputArea.dataset.state = view.output.textContent ? 'result' : 'idle';
        }
        renderOutputActions();
    }

    function loadLesson(index) {
        if (index < 0 || index >= allLessons.length || !isUnlocked(index)) return false;
        cancelRun();
        currentIndex = index;
        const entry = allLessons[index];
        const lesson = entry.lesson;
        $('lessonEyebrow').textContent = `${entry.stage.stage} · ${entry.chapter.title}`;
        $('lessonTitle').textContent = lesson.title;
        $('stepIndicator').textContent = `${index + 1}/${allLessons.length}`;
        const [guide, task = ''] = lesson.content.split('<h3>任务</h3>');
        $('lessonTask').hidden = !task;
        $('lessonTaskContent').innerHTML = task;
        $('lessonGuide').innerHTML = guide;
        $('focusTaskContent').innerHTML = task;
        decorateTutorialCodeBlocks();
        renderLessonThink(lesson);
        $('focusTask').open = false;
        $('localRun').hidden = index < firstLocalIndex;
        $('localRun').open = false;
        $('localCommand').textContent = 'dotnet ' + lesson.id + '.cs';
        projectBridge.open = false;
        setHint(false, false, { immediate: true });
        $('hintText').innerHTML = renderInlineCode(lesson.hint);
        const example = $('lessonGuide').querySelector('pre')?.textContent;
        $('hintExample').hidden = !example;
        $('hintExample').open = false;
        const hintCodeEl = $('hintExampleCode');
        if (example && globalThis.CSharpHighlight) {
            hintCodeEl.innerHTML = CSharpHighlight.highlightCSharp(example);
        } else {
            hintCodeEl.textContent = example ?? '';
        }
        tutorial.scrollTop = 0;
        loadedDraft = Storage.getCode(lesson.id, resetAt);
        view.editor.value = loadedDraft ?? lesson.starterCode;
        view.editor.scrollTop = 0;
        view.editor.scrollLeft = 0;
        refreshEditor();
        retryCase = null;
        showOutput(view, '');
        updateDraftState();
        setStatus(view);
        closeAnswer();
        renderProgress();
        Storage.setLastLesson(lesson.id, resetAt);
        sidebarBody.querySelector('[aria-current="step"]')?.scrollIntoView({ block: 'nearest' });
        return true;
    }

    function waitForInput(view, count, signal) {
        return new Promise(resolve => {
            function done(value) {
                view.submit.removeEventListener('click', submit);
                view.input.removeEventListener('keydown', onKey);
                signal.removeEventListener('abort', abort);
                view.inputArea.hidden = true;
                resolve(value);
            }

            function submit() { done(view.input.value); }
            function abort() { done(null); }
            function onKey(event) {
                if (event.key !== 'Enter' || event.isComposing) return;
                event.preventDefault();
                submit();
            }

            view.inputHint.textContent = `等待第 ${count} 行输入`;
            view.input.value = '';
            view.inputArea.hidden = false;
            view.submit.addEventListener('click', submit);
            view.input.addEventListener('keydown', onKey);
            signal.addEventListener('abort', abort, { once: true });
            view.input.focus();
        });
    }

    async function run(view, sample = null) {
        if (activeRun?.view === view) {
            cancelRun({ announce: true });
            return;
        }
        const lesson = currentLesson();
        const code = view.editor.value;
        if (Storage.getResetAt() !== resetAt || Storage.getCode(lesson.id, resetAt) !== loadedDraft) {
            syncStoredProgress();
            return;
        }
        if (!code.trim()) {
            setStatus(view, '请先输入代码', 'err');
            return;
        }
        cancelRun();
        const controller = new AbortController();
        const session = { view, controller };
        activeRun = session;
        const { signal } = controller;
        const inputs = sample ? [...sample.inputs] : [];
        retryCase = sample;
        setRunning(view, true);
        setStatus(view, '运行中', 'info');
        showOutput(view, '', false, 'running');
        if (loadedDraft !== code) saveDraft(view);

        try {
            let result = sample ? await Grader.runCase(code, sample, signal) : await CodeRunner.run(code, inputs, { signal });
            while (!sample && result.status === 'input' && !signal.aborted && inputs.length < 32) {
                showOutput(view, result.output, false, 'running');
                setStatus(view, '等待输入', 'info');
                const value = await waitForInput(view, inputs.length + 1, signal);
                if (value === null || signal.aborted) return;
                view.run.focus();
                inputs.push(value);
                setStatus(view, '运行中', 'info');
                result = await CodeRunner.run(code, inputs, { signal });
            }
            if (signal.aborted || activeRun !== session || Storage.getResetAt() !== resetAt) return;
            if (!sample && result.status === 'input') result = { status: 'error', output: '输入超过 32 行，请检查循环结束条件。' };
            showOutput(view, result.output || '（无输出）', result.status !== 'success');
            setDiagnostic(result.diagnostic);
            if (sample) {
                $('outputLabel').textContent = '用例输出';
                const note = Grader.compareCase(result, sample);
                setStatus(view, note ? '这个用例未通过' : '这个用例已通过', note ? 'err' : 'ok');
                if (note) showDifference(view, note.details ?? '');
                return;
            }
            if (result.status !== 'success') {
                setStatus(view, result.kind === 'compile' ? '语法检查未通过' : '运行出错', 'err');
                return;
            }
            if (lesson.starterRunMessage && code === lesson.starterCode) {
                setStatus(view, lesson.starterRunMessage);
                return;
            }

            setStatus(view, '正在验证', 'info');
            const note = await Grader.evaluate(lesson, code, result, inputs, signal);
            if (signal.aborted || activeRun !== session) return;
            if (Storage.getResetAt() !== resetAt || Storage.getCode(lesson.id, resetAt) !== code) {
                syncStoredProgress();
                return;
            }
            if (note) {
                retryCase = note.replay ?? null;
                if (retryCase?.additional) $('outputLabel').textContent = '本次运行输出';
                setStatus(view, note.message, 'err');
                showDifference(view, note.details ?? '');
                return;
            }
            setStatus(view, '已通过', 'ok');
            if (!Storage.isCompleted(lesson.id, resetAt)) {
                const usedAnswer = Storage.hasUsedAnswer(lesson.id, resetAt);
                const saved = Storage.completeLesson(lesson.id, usedAnswer ? 0 : 1, resetAt);
                progressSignature = '';
                renderProgress();
                showToast(saved
                    ? (usedAnswer ? '已通过（参考过答案）' : '已通关，下一关已解锁')
                    : '本关已通过，进度暂存在此页。', saved ? 'ok' : 'warn');
            }
        } catch (error) {
            if (activeRun !== session) return;
            showOutput(view, String(error.message || error), true);
            setStatus(view, '运行出错', 'err');
        } finally {
            if (activeRun === session) {
                activeRun = null;
                setRunning(view, false);
                renderOutputActions();
            }
        }
    }

    function focusModeOpen() {
        return dialog.matches(':modal');
    }

    let focusCloseTimer;

    function openFocus(event) {
        if (focusModeOpen()) return;
        clearTimeout(focusCloseTimer);
        dialog.classList.remove('is-closing');
        closeAnswer();
        setCatalog(false);
        focusOpener = event?.currentTarget ?? document.activeElement;
        $('focusTitle').textContent = currentLesson().title;
        dialog.close();
        dialog.setAttribute('role', 'dialog');
        dialog.setAttribute('aria-label', '专注模式');
        dialog.showModal();
        document.body.classList.add('is-focus-open');
        const target = view.inputArea.hidden ? view.editor : view.input;
        target.focus({ preventScroll: true });
        renderOutputActions();
    }

    function closeFocus({ immediate = false } = {}) {
        if (!focusModeOpen()) return;
        clearTimeout(focusCloseTimer);
        document.body.classList.remove('is-focus-open');
        const finish = () => {
            dialog.classList.remove('is-closing');
            if (dialog.matches(':modal')) dialog.close();
            dialog.setAttribute('role', 'region');
            dialog.setAttribute('aria-label', '代码编辑器');
            if (!dialog.open) dialog.show();
            const target = view.inputArea.hidden
                ? (focusOpener && focusOpener !== document.body ? focusOpener : $('btnFocus'))
                : view.input;
            target.focus({ preventScroll: true });
            renderOutputActions();
        };
        const reduced = immediate || matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (reduced) {
            finish();
        } else {
            dialog.classList.add('is-closing');
            focusCloseTimer = setTimeout(finish, 130);
        }
    }

    function replaceEditorCode(view, code) {
        cancelRun();
        retryCase = null;
        const editor = view.editor;
        editor.focus({ preventScroll: true });
        if (editor.value !== code) editRange(editor, 0, editor.value.length, code, 0);
        showOutput(view, '');
        setStatus(view);
    }

    function editRange(editor, start, end, replacement, selectionStart, selectionEnd = selectionStart, direction = 'none') {
        editor.setSelectionRange(start, end);
        const edited = replacement ? document.execCommand('insertText', false, replacement) : document.execCommand('delete');
        if (!edited) {
            editor.setRangeText(replacement, start, end);
            editor.dispatchEvent(new Event('input', { bubbles: true }));
        }
        editor.setSelectionRange(selectionStart, selectionEnd, direction);
    }

    const indent = '    ';

    function startOfLine(source, position) {
        return position === 0 ? 0 : source.lastIndexOf('\n', position - 1) + 1;
    }

    function toggleComments(editor) {
        const { value, selectionStart: start, selectionEnd: end, selectionDirection } = editor;
        const first = startOfLine(value, start);
        const last = start !== end && value[end - 1] === '\n' ? end - 1 : end;
        const nextBreak = value.indexOf('\n', last);
        const limit = nextBreak === -1 ? value.length : nextBreak;
        const lines = value.slice(first, limit).split('\n');
        const nonEmpty = lines.filter(l => l.trim().length > 0);
        const uncomment = nonEmpty.length > 0 && nonEmpty.every(l => /^\s*\/\//.test(l));
        let firstDelta = 0, totalDelta = 0;
        let minIndent = Infinity;
        if (!uncomment && nonEmpty.length) {
            minIndent = Math.min(...nonEmpty.map(l => l.match(/^\s*/)[0].length));
        }
        const replacement = lines.map((line, i) => {
            let next = line;
            if (uncomment) next = line.replace(/^(\s*)\/\/\s?/, '$1');
            else if (line.trim().length > 0) next = line.slice(0, minIndent) + '// ' + line.slice(minIndent);
            else if (lines.length === 1) next = line + '// ';
            const d = next.length - line.length;
            if (i === 0) firstDelta = d;
            totalDelta += d;
            return next;
        }).join('\n');
        const nextStart = start === end ? Math.max(first, start + firstDelta) : Math.max(first, start + (start > first ? firstDelta : 0));
        const nextEnd = start === end ? nextStart : Math.max(nextStart, end + totalDelta);
        editRange(editor, first, limit, replacement, nextStart, nextEnd, selectionDirection);
    }

    function indentLines(editor, outdent) {
        const { value, selectionStart: start, selectionEnd: end, selectionDirection } = editor;
        const first = startOfLine(value, start);
        const last = start !== end && value[end - 1] === '\n' ? end - 1 : end;
        const nextBreak = value.indexOf('\n', last);
        const limit = nextBreak === -1 ? value.length : nextBreak;
        const original = value.slice(first, limit);
        const lines = original.split('\n');
        let lineStart = first;
        let movedStart = start;
        let movedEnd = end;
        const replacement = lines.map(line => {
            const added = outdent ? '' : indent;
            const removed = outdent ? line.match(/^(?: {1,4}|\t)/)?.[0].length ?? 0 : 0;
            if (lineStart <= start) movedStart += added.length - Math.min(removed, start - lineStart);
            if (lineStart <= end) movedEnd += added.length - Math.min(removed, end - lineStart);
            lineStart += line.length + 1;
            return added + line.slice(removed);
        }).join('\n');
        if (replacement === original) return;
        editRange(editor, first, limit, replacement, movedStart, movedEnd, selectionDirection);
    }

    function insertNewline(editor, start, end) {
        const { value } = editor;
        const lineStart = startOfLine(value, start);
        const before = value.slice(lineStart, start);
        const leading = before.match(/^[ \t]*/)[0];
        const code = before.replace(/\/\/.*|\/\*.*?(?:\*\/|$)|"(?:\\.|[^"\\])*(?:"|$)|'(?:\\.|[^'\\])*(?:'|$)/g, '');
        const opensBlock = code.trimEnd().endsWith('{');
        const newline = '\n' + leading + (opensBlock ? indent : '');
        const closing = opensBlock && start === end ? value.slice(end).match(/^[ \t]*(?=\})/) : null;
        const replacement = closing ? newline + '\n' + leading : newline;
        editRange(editor, start, end + (closing?.[0].length ?? 0), replacement, start + newline.length);
    }

    function handleSmartBackspace(editor, start, end) {
        if (start !== end || start === 0) return false;
        const { value } = editor;
        const pairs = { '(': ')', '[': ']', '{': '}', '"': '"', "'": "'" };
        if (pairs[value[start - 1]] === value[start]) {
            editRange(editor, start - 1, start + 1, '', start - 1);
            return true;
        }
        const lineStart = startOfLine(value, start);
        const before = value.slice(lineStart, start);
        if (before.length > 0 && /^ +$/.test(before)) {
            const removeCount = before.length % 4 || 4;
            editRange(editor, start - removeCount, start, '', start - removeCount);
            return true;
        }
        return false;
    }

    function handleEditorKey(event, view) {
        if (event.defaultPrevented || event.isComposing || event.keyCode === 229) return;
        if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
            event.preventDefault();
            run(view);
            return;
        }
        const editor = view.editor;
        const start = editor.selectionStart;
        const end = editor.selectionEnd;
        if ((event.ctrlKey || event.metaKey) && !event.altKey && (event.key === '/' || event.code === 'Slash')) {
            event.preventDefault();
            toggleComments(view.editor);
            return;
        }
        if (event.ctrlKey && !event.metaKey && !event.altKey && (event.key === '[' || event.key === ']')) {
            event.preventDefault();
            indentLines(editor, event.key === '[');
            return;
        }
        if (event.altKey || event.metaKey || event.ctrlKey) return;
        if (event.key === 'Tab') {
            event.preventDefault();
            if (!event.shiftKey && start === end && !editor.value.slice(startOfLine(editor.value, start), end).includes('\n')) {
                const lineStart = startOfLine(editor.value, start);
                const col = start - lineStart;
                const spaces = ' '.repeat(4 - (col % 4));
                editRange(editor, start, end, spaces, start + spaces.length);
            } else {
                indentLines(editor, event.shiftKey);
            }
            return;
        }
        if (event.key === 'Backspace' && !event.shiftKey && handleSmartBackspace(editor, start, end)) {
            event.preventDefault();
            return;
        }
        if (event.key === 'Enter' && !event.shiftKey) {
            event.preventDefault();
            insertNewline(editor, start, end);
            return;
        }
        const pairs = { '(': ')', '[': ']', '{': '}', '"': '"', "'": "'" };
        if (start === end && (event.key === '"' || event.key === "'")) {
            const slashes = editor.value.slice(0, start).match(/\\+$/)?.[0].length ?? 0;
            if (slashes % 2) return;
        }
        if (start === end && Object.values(pairs).includes(event.key) && editor.value[start] === event.key) {
            event.preventDefault();
            editor.setSelectionRange(start + 1, start + 1);
        } else if (Object.hasOwn(pairs, event.key) && (start !== end || !editor.value[end] || /[\s)\]}>,;:]/.test(editor.value[end]))) {
            event.preventDefault();
            const selected = editor.value.slice(start, end);
            editRange(editor, start, end, event.key + selected + pairs[event.key], start + 1, end + 1, editor.selectionDirection);
        }
    }

    function onEditorInput() {
        cancelRun();
        markEdited(view);
        if (!composing) saveDraft(view);
    }
    view.run.addEventListener('click', () => run(view));
    view.editor.addEventListener('input', onEditorInput);
    view.editor.addEventListener('compositionstart', () => { composing = true; });
    view.editor.addEventListener('compositionend', () => {
        composing = false;
        if (view.editor.value !== (loadedDraft ?? currentLesson().starterCode)) onEditorInput();
        else syncStoredProgress();
    });
    view.editor.addEventListener('keydown', event => handleEditorKey(event, view));

    $('btnReset').onclick = () => {
        const changed = view.editor.value !== currentLesson().starterCode;
        replaceEditorCode(view, currentLesson().starterCode);
        setStatus(view, changed ? '已重置为初始代码' : '已是初始代码');
    };
    view.clear.onclick = () => {
        retryCase = null;
        showOutput(view, '', false, activeRun ? 'running' : 'idle');
        if (!activeRun) setStatus(view);
        (view.inputArea.hidden ? view.run : view.input).focus({ preventScroll: true });
    };
    hintButton.onclick = () => setHint(hintPanel.hidden);
    $('btnCloseHint')?.addEventListener('click', () => setHint(false, true));
    animateThinkDisclosure($('hintExample'), $('hintExample')?.querySelector('.hint-example-body'));
    $('btnLocateError').onclick = () => {
        if (!diagnostic) return;
        view.editor.focus({ preventScroll: true });
        view.editor.setSelectionRange(diagnostic.start, diagnostic.end);
        refreshEditor(diagnostic.start);
    };
    $('btnReplayCase').onclick = () => {
        if (retryCase && !activeRun) run(view, retryCase);
    };
    $('btnNextLesson').onclick = () => {
        closeFocus();
        loadLesson(currentIndex + 1);
    };
    $('btnDownloadDraft').onclick = () => {
        const id = currentLesson().id;
        const { status, saved } = Storage.draftState(id, resetAt);
        const source = view.editor.value;
        if (status === 'conflict') {
            download(ProjectKit.zip({
                [id + '-current.cs']: source,
                [id + '-saved.cs']: saved
            }), id + '-drafts.zip');
        } else {
            download(new Blob([source], { type: 'text/plain;charset=utf-8' }), id + '.cs');
        }
    };
    $('btnDownloadProject').onclick = () => {
        if (projectBridge.hidden) return;
        download(ProjectKit.studentProject(view.editor.value), 'StudentScores.zip');
    };
    $('btnContinueProject').onclick = () => {
        if (projectBridge.hidden) return;
        closeFocus({ immediate: true });
        $('projectSummary').focus({ preventScroll: true });
        projectBridge.open = true;
        projectBridge.scrollIntoView({ block: 'nearest' });
    };
    projectBridge.addEventListener('toggle', renderOutputActions);
    answerButton.onclick = () => isAnswerOpen() ? closeAnswer() : openAnswer();
    $('btnCloseAnswer').onclick = () => closeAnswer(true);
    if (btnCopyRawAnswer) {
        let copyRawTimer;
        btnCopyRawAnswer.onclick = async () => {
            const ok = await copyText(currentLesson().answer || '');
            btnCopyRawAnswer.textContent = ok ? '已复制 ✓' : '复制失败';
            if (ok) btnCopyRawAnswer.classList.add('copied');
            clearTimeout(copyRawTimer);
            copyRawTimer = setTimeout(() => {
                btnCopyRawAnswer.textContent = '复制代码';
                btnCopyRawAnswer.classList.remove('copied');
            }, 1400);
        };
    }
    $('btnCopyAnswer').onclick = () => {
        const lesson = currentLesson();
        const completed = Storage.isCompleted(lesson.id, resetAt);
        closeAnswer();
        replaceEditorCode(view, lesson.answer);
        showToast(completed ? '已填入参考答案到编辑器' : '已填入编辑器（已记录查看参考答案）');
    };

    lessonThink?.addEventListener('click', event => {
        const summary = event.target.closest('.think-card > summary');
        if (!summary) return;
        event.preventDefault();
        animateThinkDisclosure(summary.parentElement);
    });

    railToggle?.addEventListener('click', () => {
        setRailCollapsed(document.documentElement.dataset.rail !== 'collapsed');
    });

    if (btnCheatsheet && cheatsheetModal) {
        btnCheatsheet.onclick = () => {
            renderCheatsheet();
            openSheet(cheatsheetModal, btnCloseCheatsheet);
        };
        btnCloseCheatsheet?.addEventListener('click', () => closeSheet(cheatsheetModal, btnCheatsheet));
        cheatsheetModal.addEventListener('click', event => {
            if (event.target === cheatsheetModal) closeSheet(cheatsheetModal, btnCheatsheet);
        });
    }

    $('btnPrev').onclick = () => loadLesson(currentIndex - 1);
    $('btnNext').onclick = () => loadLesson(currentIndex + 1);
    $('btnTheme').onclick = toggleTheme;
    $('btnFocus').onclick = openFocus;
    $('focusClose').onclick = () => closeFocus();
    dialog.addEventListener('click', event => {
        if (focusModeOpen() && event.target === dialog) closeFocus();
    });
    dialog.addEventListener('cancel', event => {
        event.preventDefault();
        closeFocus();
    });
    catalogButton.onclick = () => setCatalog(!sidebar.classList.contains('open'));
    $('btnCloseCatalog')?.addEventListener('click', () => setCatalog(false, true));
    if (sidebarScrim) sidebarScrim.onclick = () => setCatalog(false);
    const desktopMq = matchMedia('(min-width: 981px)');
    const syncDesktopDrawer = e => {
        if (e.matches && sidebar.classList.contains('open')) setCatalog(false);
        syncRailToggle();
    };
    desktopMq.addEventListener?.('change', syncDesktopDrawer);
    sidebarBody.addEventListener('click', event => {
        const button = event.target.closest('button[data-idx]');
        if (!button || !loadLesson(Number(button.dataset.idx))) return;
        setCatalog(false);
        tutorial.focus({ preventScroll: true });
    });

    function performResetProgress() {
        cancelRun();
        const result = Storage.reset();
        resetAt = result.epoch;
        progressSignature = '';
        loadLesson(0);
        setCatalog(false);
        showToast(result.persisted ? '进度已重置' : '本页进度已重置，浏览器存储暂时不可用。', result.persisted ? 'ok' : 'warn');
    }

    $('btnResetProgress').onclick = () => {
        if (resetModal) openSheet(resetModal, btnCancelReset);
        else performResetProgress();
    };
    btnCancelReset?.addEventListener('click', () => closeSheet(resetModal, $('btnResetProgress')));
    btnCloseReset?.addEventListener('click', () => closeSheet(resetModal, $('btnResetProgress')));
    resetModal?.addEventListener('click', event => {
        if (event.target === resetModal) closeSheet(resetModal, $('btnResetProgress'));
    });
    btnConfirmReset?.addEventListener('click', () => {
        closeSheet(resetModal);
        performResetProgress();
    });

    document.addEventListener('keydown', event => {
        if (event.isComposing || event.defaultPrevented) return;
        if (event.key === 'F11') {
            event.preventDefault();
            if (focusModeOpen()) closeFocus();
            else openFocus();
        } else if (event.key === 'Escape' && !focusModeOpen()) {
            if (resetModal?.classList.contains('is-open')) closeSheet(resetModal, $('btnResetProgress'));
            else if (cheatsheetModal?.classList.contains('is-open')) closeSheet(cheatsheetModal, btnCheatsheet);
            else if (isAnswerOpen()) closeAnswer(true);
            else if (!hintPanel.hidden) setHint(false, true);
            else if (sidebar.classList.contains('open')) setCatalog(false, true);
        } else if (!focusModeOpen() && !document.body.classList.contains('is-sheet-open') && event.altKey && !event.target.matches('input, textarea')) {
            if (event.key === 'ArrowLeft') loadLesson(currentIndex - 1);
            if (event.key === 'ArrowRight') loadLesson(currentIndex + 1);
        }
    });
    function syncStoredProgress() {
        if (composing) return;
        const latest = Storage.load();
        if (latest.resetAt !== resetAt || !isUnlocked(currentIndex, new Set(latest.completedLessons))) {
            resetAt = latest.resetAt;
            closeFocus({ immediate: true });
            progressSignature = '';
            loadLesson(0);
            return;
        }
        const lesson = currentLesson();
        const draft = latest.codeHistory[lesson.id] ?? null;
        if (draft !== loadedDraft) {
            cancelRun();
            loadedDraft = draft;
            const source = draft ?? lesson.starterCode;
            if (view.editor.value !== source) view.editor.value = source;
            refreshEditor();
            markEdited(view);
            setStatus(view, '草稿已从其他页面更新');
        }
        updateDraftState();
        renderProgress(latest);
    }

    window.addEventListener('storage', event => {
        if (event.key === 'pursuing-coding.theme') {
            applyTheme(event.newValue === 'dark' ? 'dark' : 'light');
            try { localStorage.setItem('csharp_theme', event.newValue === 'dark' ? 'dark' : 'light'); } catch {}
            return;
        }
        if (Storage.owns(event.key)) syncStoredProgress();
    });
    window.addEventListener('focus', () => {
        Storage.retry();
        syncStoredProgress();
    });

    applyTheme(document.documentElement.dataset.theme);
    syncRailToggle();
    if (backHall && (window.location.pathname === '/' || window.location.pathname === '/index.html')) {
        backHall.href = 'https://pursuing-coding.github.io/';
    }
    const savedIndex = allLessons.findIndex(item => item.id === Storage.load().lastLessonId);
    if (!loadLesson(savedIndex)) loadLesson(0);
})();
