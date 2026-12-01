const Storage = (() => {
    const key = 'csharp_learn_progress_v1';
    const prefix = key + ':';
    const resetKey = prefix + 'reset';
    const cache = new Map();
    const pending = new Map();
    let legacyRaw;
    let legacyProgress;
    const isLessonId = id => typeof id === 'string' && /^c\d+l\d+$/.test(id);
    const count = (value, fallback = 0) => Number.isSafeInteger(value) && value >= 0 ? value : fallback;
    const lessonIds = value => Array.isArray(value) ? [...new Set(value.filter(isLessonId))] : [];

    function readDisk(name) {
        try {
            const raw = localStorage.getItem(name) ?? null;
            cache.set(name, raw);
            return { raw, available: true };
        } catch {
            return { raw: cache.get(name) ?? null, available: false };
        }
    }

    function parse(raw) {
        try { return JSON.parse(raw); }
        catch { return null; }
    }

    function read(name) {
        return parse(pending.get(name)?.raw ?? readDisk(name).raw);
    }

    function legacy() {
        const { raw } = readDisk(key);
        if (legacyProgress && raw === legacyRaw) return legacyProgress;
        legacyRaw = raw;
        const data = parse(raw) || {};
        legacyProgress = {
            resetAt: count(data.resetAt),
            completedLessons: lessonIds(data.completedLessons),
            usedAnswerLessons: lessonIds(data.usedAnswerLessons),
            codeHistory: Object.fromEntries(Object.entries(data.codeHistory ?? {}).filter(([id, code]) =>
                isLessonId(id) && typeof code === 'string'
            )),
            stars: count(data.stars),
            streakDays: count(data.streakDays, 1),
            lastStudyDate: typeof data.lastStudyDate === 'string' ? data.lastStudyDate : null,
            lastLessonId: isLessonId(data.lastLessonId) ? data.lastLessonId : null,
        };
        return legacyProgress;
    }

    function getResetAt() {
        const persisted = count(parse(readDisk(resetKey).raw));
        return Math.max(persisted, count(parse(pending.get(resetKey)?.raw)), legacy().resetAt);
    }

    function epochPrefix(epoch) {
        return prefix + epoch + ':';
    }

    function lessonKey(epoch, kind, id = '') {
        return epochPrefix(epoch) + kind + ':' + id;
    }

    function write(name, value, protect = false, expectedBase) {
        const raw = JSON.stringify(value);
        const disk = readDisk(name);
        const waiting = pending.get(name);
        const base = waiting ? waiting.base : expectedBase === undefined ? disk.raw : expectedBase;
        if (name === resetKey && count(parse(disk.raw)) > value) {
            pending.delete(name);
            return false;
        }
        if (disk.available && disk.raw === raw) {
            pending.delete(name);
            return true;
        }
        if (!(protect && disk.available && disk.raw !== base)) {
            try {
                localStorage.setItem(name, raw);
                cache.set(name, raw);
                pending.delete(name);
                return true;
            } catch {}
        }
        pending.set(name, { raw, base, protect });
        return false;
    }

    function keys() {
        const names = new Set([...cache.keys(), ...pending.keys()]);
        try {
            for (let i = 0; i < localStorage.length; i++) names.add(localStorage.key(i));
        } catch {}
        return names;
    }

    function getLegacyFor(epoch) {
        const data = legacy();
        return data.resetAt === epoch ? data : {};
    }

    function retryPending(epoch, except) {
        const reset = pending.get(resetKey);
        if (reset && count(parse(reset.raw)) === epoch) write(resetKey, epoch);
        for (const [name, entry] of pending) {
            if (name !== except && name.startsWith(epochPrefix(epoch))) {
                write(name, parse(entry.raw), entry.protect);
            }
        }
    }

    function dateString(date) {
        return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
            .map(value => String(value).padStart(2, '0')).join('-');
    }

    function load() {
        const resetAt = getResetAt();
        const base = getLegacyFor(resetAt);
        const completed = new Set(base.completedLessons);
        const usedAnswer = new Set(base.usedAnswerLessons);
        const codeHistory = { ...base.codeHistory };
        const dates = new Set();
        let stars = base.stars ?? 0;
        const scope = epochPrefix(resetAt);
        for (const name of keys()) {
            if (typeof name !== 'string' || !name.startsWith(scope)) continue;
            const [kind, id] = name.slice(scope.length).split(':');
            if (!isLessonId(id)) continue;
            const value = read(name);
            if (kind === 'draft' && typeof value === 'string') codeHistory[id] = value;
            if (kind === 'answer' && value === true) usedAnswer.add(id);
            if (kind === 'complete' && value?.date && !completed.has(id)) {
                completed.add(id);
                stars += count(value.stars);
                dates.add(value.date);
            }
        }

        let lastStudyDate = base.lastStudyDate ?? null;
        let streakDays = base.streakDays ?? 1;
        for (const date of [...dates].sort()) {
            if (lastStudyDate && date <= lastStudyDate) continue;
            const previous = new Date(date + 'T12:00:00');
            previous.setDate(previous.getDate() - 1);
            streakDays = dateString(previous) === lastStudyDate ? streakDays + 1 : 1;
            lastStudyDate = date;
        }
        return {
            resetAt,
            completedLessons: [...completed],
            usedAnswerLessons: [...usedAnswer],
            codeHistory,
            stars,
            streakDays,
            lastStudyDate,
            lastLessonId: read(lessonKey(resetAt, 'last')) ?? base.lastLessonId ?? null,
        };
    }

    function getCode(id, epoch = getResetAt()) {
        const value = read(lessonKey(epoch, 'draft', id));
        return typeof value === 'string' ? value : getLegacyFor(epoch).codeHistory?.[id] ?? null;
    }

    function saveCode(id, code, epoch = getResetAt(), expected = getCode(id, epoch)) {
        if (epoch !== getResetAt()) return false;
        const name = lessonKey(epoch, 'draft', id);
        const disk = readDisk(name).raw;
        const diskCode = parse(disk) ?? getLegacyFor(epoch).codeHistory?.[id] ?? null;
        // A failed write stays in this tab. Recovery only replaces the version it started from.
        const preservedBase = diskCode === expected ? disk : JSON.stringify(expected);
        const saved = write(name, code, true, preservedBase);
        retryPending(epoch, name);
        return saved;
    }

    function draftState(id, epoch = getResetAt()) {
        const name = lessonKey(epoch, 'draft', id);
        const entry = pending.get(name);
        const disk = readDisk(name);
        const saved = parse(disk.raw) ?? getLegacyFor(epoch).codeHistory?.[id] ?? null;
        if (!entry) return { status: typeof saved === 'string' ? 'saved' : 'empty' };
        if (disk.available && typeof saved === 'string' && disk.raw !== entry.base && disk.raw !== entry.raw) {
            return { status: 'conflict', saved };
        }
        return { status: 'pending' };
    }

    function isCompleted(id, epoch = getResetAt()) {
        return Boolean(read(lessonKey(epoch, 'complete', id)) || getLegacyFor(epoch).completedLessons?.includes(id));
    }

    function completeLesson(id, stars = 1, epoch = getResetAt()) {
        if (epoch !== getResetAt()) return false;
        const name = lessonKey(epoch, 'complete', id);
        return isCompleted(id, epoch) ? !pending.has(name) : write(name, { stars, date: dateString(new Date()) });
    }

    function hasUsedAnswer(id, epoch = getResetAt()) {
        return read(lessonKey(epoch, 'answer', id)) === true || Boolean(getLegacyFor(epoch).usedAnswerLessons?.includes(id));
    }

    function markUsedAnswer(id, epoch = getResetAt()) {
        return epoch === getResetAt() && (hasUsedAnswer(id, epoch) || write(lessonKey(epoch, 'answer', id), true));
    }

    function setLastLesson(id, epoch = getResetAt()) {
        if (epoch !== getResetAt()) return;
        const name = lessonKey(epoch, 'last');
        if (read(name) !== id) write(name, id);
        retryPending(epoch);
    }

    function reset() {
        const epoch = Math.max(Date.now(), getResetAt() + 1);
        const persisted = write(resetKey, epoch);
        for (const name of keys()) {
            if (name === resetKey || typeof name !== 'string' || !name.startsWith(prefix)) continue;
            const generation = Number(name.slice(prefix.length).split(':', 1)[0]);
            if (generation >= epoch) continue;
            pending.delete(name);
            if (persisted) {
                try { localStorage.removeItem(name); } catch {}
                cache.delete(name);
            }
        }
        return { epoch, persisted };
    }

    return {
        key, load, getResetAt, completeLesson, saveCode, getCode, setLastLesson, reset, markUsedAnswer,
        hasUsedAnswer, isCompleted, draftState,
        owns: name => name === null || name === key || (typeof name === 'string' && name.startsWith(prefix)),
        retry: () => retryPending(getResetAt()),
        hasPendingDraft: (id, epoch) => pending.has(lessonKey(epoch, 'draft', id)),
    };
})();
