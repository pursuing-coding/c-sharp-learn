const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');

function load(files, globals = {}) {
    const context = vm.createContext(globals);
    for (const file of files) {
        const source = readFileSync(path.join(__dirname, '../js', file + '.js'), 'utf8');
        vm.runInContext(source, context, { filename: file + '.js' });
    }
    return code => vm.runInContext(code, context);
}

const evaluate = load(['chapters-data', 'runner', 'grader']);
const runner = evaluate('CodeRunner');
const grader = evaluate('Grader');
const lessons = evaluate('getAllLessonsFlat().map(({ lesson }) => lesson)');

test('all reference solutions pass the example and supplemental judge cases', async () => {
    assert.equal(lessons.length, 40);
    for (const lesson of lessons) {
        const inputs = lesson.echoPrefix ? ['测试'] : [];
        const result = await runner.run(lesson.answer, inputs);
        assert.equal(result.status, 'success', lesson.id + ': ' + result.output);
        assert.ok(runner.checkOutput(result.output, lesson.expectedOutput), lesson.id);
        assert.equal(await grader.evaluate(lesson, lesson.answer, result, inputs), null, lesson.id);
    }
});

test('division respects numeric declarations, literals and interpolation', async () => {
    const code = `
        int i = 7, j = 2;
        double d = 7;
        Console.WriteLine(7 / 2);
        Console.WriteLine(i / j);
        Console.WriteLine(7.0 / 2);
        Console.WriteLine(d / j);
        Console.WriteLine($"值：{i / j}");
    `;
    const result = await runner.run(code);
    assert.equal(result.status, 'success');
    assert.equal(result.output, '3\n3\n3.5\n3.5\n值：3\n');
});

test('run requests input only when execution reaches ReadLine and keeps earlier output', async () => {
    const code = 'Console.Write("姓名："); string name = Console.ReadLine (); Console.WriteLine("你好，" + name);';
    let result = await runner.run(code, []);
    assert.equal(result.status, 'input');
    assert.equal(result.output, '姓名：');
    result = await runner.run(code, ['小林']);
    assert.equal(result.status, 'success');
    assert.equal(result.output, '姓名：你好，小林\n');
    result = await runner.run('if (false) Console.ReadLine(); Console.WriteLine("Console.ReadLine()");', []);
    assert.equal(result.status, 'success');
    assert.equal(result.output, 'Console.ReadLine()\n');
});

test('runtime and translation errors are visible failures', async () => {
    for (const code of ['Console.WriteLine(missing);', 'Console.WriteLine(int.Parse("12x"));', 'Console.WriteLine(1 / 0);', 'Console.WriteLine("missing);']) {
        const result = await runner.run(code);
        assert.equal(result.status, 'error', code);
        assert.match(result.output, /错误/);
    }
});

test('translation preserves literals and handles repeated string replacement', async () => {
    const result = await runner.run(`using System; Console.WriteLine("https://a.Length/{"); Console.WriteLine("class Demo {}"); Console.WriteLine("aaa".Replace("a", "$&"));`);
    assert.equal(result.status, 'success');
    assert.equal(result.output, 'https://a.Length/{\nclass Demo {}\n$&$&$&\n');
});

test('comment exercise recognizes actual comments rather than quoted markers', () => {
    assert.equal(runner.hasComment('Console.WriteLine("// a comment");'), false);
    assert.equal(runner.hasComment('Console.WriteLine("hello"); // print the greeting'), true);
});

test('course syntax variations preserve integer division, list initialization and overload resolution', async () => {
    const variants = [
        ['c3l1', code => code.replace('a / b', '(a) / b')],
        ['c12l1', code => code.replace(/new List<int>\(\);(?:\s*nums\.Add\([^)]*\);){3}/,
            'new List<int> { 10, 20, 30 };')],
    ];
    for (const [id, change] of variants) {
        const lesson = lessons.find(item => item.id === id);
        const code = change(lesson.answer);
        assert.notEqual(code, lesson.answer);
        const result = await runner.run(code);
        assert.equal(result.status, 'success', result.output);
        assert.equal(await grader.evaluate(lesson, code, result, []), null, id);
    }
    const result = await runner.run(`class Program { static void Main() {
        double a = 2;
        Console.WriteLine(Choose(a)); Console.WriteLine(Choose(2)); Console.WriteLine(Choose("2"));
    } static string Choose(int a) { return "int"; } static string Choose(double a) { return "double"; }
      static string Choose(string a) { return "string"; } }`);
    assert.equal(result.output, 'double\nint\nstring\n');
});

test('missing console semicolons, wrong text assignments and pending stdin have distinct outcomes', async () => {
    const noSemicolon = await runner.run('Console.WriteLine("Hello")');
    assert.equal(noSemicolon.status, 'error');
    assert.match(noSemicolon.output, /分号/);
    const badType = await runner.run('int value = "42"; Console.WriteLine(value);');
    assert.equal(badType.status, 'error');
    assert.match(badType.output, /类型不匹配/);
    const reading = 'Console.Write("输入："); try { Console.WriteLine(Console.ReadLine()); } ' +
        'catch { Console.WriteLine("catch"); } finally { Console.WriteLine("结束"); }';
    assert.equal((await runner.run(reading)).output, '输入：');
    assert.equal((await runner.run(reading)).status, 'input');
    assert.equal((await runner.run(reading, ['42'])).output, '输入：42\n结束\n');
});

test('capstones reject canned outputs and identify a failing alternate input', async () => {
    for (const lesson of lessons.filter(item => item.id.startsWith('c13'))) {
        const code = lesson.expectedOutput.split('\n').map(line =>
            'Console.WriteLine(' + JSON.stringify(line) + ');').join(' ');
        const result = await runner.run(code);
        assert.equal(result.status, 'success');
        assert.match((await grader.evaluate(lesson, code, result, [])).message, /附加用例/);
    }
    const lesson = lessons.find(item => item.id === 'c13l1');
    const incomplete = lesson.answer.replace('(a - b).ToString()', '""');
    const result = await runner.run(incomplete);
    const failure = await grader.evaluate(lesson, incomplete, result, []);
    assert.match(failure.details, /附加用例.*第 2 行/);
    assert.match(failure.details, /预期 "-5"/);
    const sample = failure.replay;
    const rerun = await runner.run(lesson.answer, sample.inputs, { entry: sample.entry });
    assert.equal(grader.compareCase(rerun, sample), null);
});

test('changed lesson data tests boundaries, generalization, and replay without changing the draft', async () => {
    for (const [id, partial, expectedCase] of [
        ['c4l1', 'int temp = 18; if (temp < 10) Console.WriteLine("穿棉衣"); else if (temp <= 25) Console.WriteLine("穿长袖"); else Console.WriteLine("穿短袖");', '刚好 25 度'],
        ['c4l2', 'string oper = "*" /* 运算符 */; switch (oper) { case "*": Console.WriteLine("乘法"); break; }', '加法'],
        ['c6l2', '// int[] nums = { 12, 45, 7, 89, 23, 56 };\nint[] values = new int[] { 12,45,7,89,23,56, }; Console.WriteLine(values[3]);', '全是负数'],
    ]) {
        const lesson = lessons.find(item => item.id === id);
        const result = await runner.run(partial);
        assert.equal(result.status, 'success', id + ' ' + result.output);
        assert.ok(runner.checkOutput(result.output, lesson.expectedOutput));
        const failure = await grader.evaluate(lesson, partial, result, []);
        assert.equal(failure.message, '附加用例未通过');
        assert.ok(failure.details.includes(expectedCase), failure.details);
        const fixed = await grader.runCase(lesson.answer, failure.replay);
        assert.equal(grader.compareCase(fixed, failure.replay), null);
        assert.strictEqual((await runner.run(partial)).output, result.output);
        const invalid = await grader.runCase('/* incomplete', failure.replay);
        assert.equal(invalid.diagnostic.line, 1);
    }
    const arrays = lessons.find(item => item.id === 'c6l2');
    const inferred = arrays.answer.replace('int[] nums = {', 'var nums = new[] {');
    const result = await runner.run(inferred);
    assert.equal(result.status, 'success', result.output);
    assert.equal(await grader.evaluate(arrays, inferred, result, []), null);
});

test('polymorphism and interface tasks exercise actual implementations', async () => {
    const polymorphism = lessons.find(item => item.id === 'c10l2');
    const pretend = polymorphism.answer.replace(
        /Animal speaker = new Cat\(\);[\s\S]+?speaker\.Speak\(\);\n    \}/,
        'Console.WriteLine("喵"); Console.WriteLine("汪汪");\n    }'
    ).replace('Console.WriteLine("动物发声");', 'Console.WriteLine("占位");');
    const result = await runner.run(pretend);
    assert.ok(runner.checkOutput(result.output, polymorphism.expectedOutput), result.output);
    assert.match((await grader.evaluate(polymorphism, pretend, result, [])).details, /动物发声/);
    const playable = lessons.find(item => item.id === 'c11l1');
    const missingDeclaration = playable.answer.replace('void Play();', 'void Pause();');
    const invalid = await runner.run(missingDeclaration);
    assert.match((await grader.evaluate(playable, missingDeclaration, invalid, [])).message, /声明 void Play/);
});

test('compile diagnostics refer to the original source through comments and CRLF', async () => {
    const samples = [
        ['/* 留言 🐈\r\n 第二行 */\r\nint value = "42";', '"42"', 3, 13],
        ['// 一行\nConsole.WriteLine("hello")', ')', 2, 26],
        ['// 首行\nif (true) {', '{', 2, 11],
        ['/* 注释', '/*', 1, 1],
    ];
    for (const [source, token, line, column] of samples) {
        const result = await runner.run(source);
        assert.equal(result.kind, 'compile');
        const { start, end, line: actualLine, column: actualColumn } = result.diagnostic;
        assert.equal(source.slice(start, end), token);
        assert.equal(actualLine, line);
        assert.equal(actualColumn, column);
    }
    const runtime = await runner.run('Console.WriteLine(1 / 0);');
    assert.equal(runtime.diagnostic, undefined);
});

test('echo grading preserves spaces and checks the empty input case', async () => {
    const lesson = lessons.find(item => item.id === 'c1l3');
    const code = 'Console.WriteLine("你输入的是：" + Console.ReadLine().Replace("  ", " "));';
    const inputs = ['A  B'];
    const result = await runner.run(code, inputs);
    assert.match((await grader.evaluate(lesson, code, result, inputs)).details, /A  B/);
    const empty = [''];
    assert.equal(await grader.evaluate(lesson, lesson.answer, await runner.run(lesson.answer, empty), empty), null);
});

test('bounds and field defaults follow the course examples for strings, arrays and classes', async () => {
    const samples = [
        ['int[] items = { 1 }; items[1] = 2;', /数组下标超出范围/],
        ['int[] items = new int[1]; Console.WriteLine(items[-1]);', /数组下标超出范围/],
        ['Console.WriteLine("abc".Substring(1, 3));', /字符串范围/],
        ['if (1) Console.WriteLine("yes");', /必须是 bool/],
    ];
    for (const [code, error] of samples) {
        const result = await runner.run(code);
        assert.equal(result.status, 'error');
        assert.match(result.output, error);
    }
    const defaults = await runner.run(`class Child : Parent { }
        class Parent { public int Count; public bool Flag; public string Name;
            public void Print() { Console.WriteLine("Name: " + Name); }
        }
        class Program { static void Main() {
            Child child = new Child(); child.Print();
            Console.WriteLine(child.Count); Console.WriteLine(child.Flag);
        } }`);
    assert.equal(defaults.output, 'Name: \n0\nFalse\n');
});

test('printing the samples passes only the introductory printing and comment exercises', async () => {
    const passed = [];
    for (const lesson of lessons.filter(item => !item.echoPrefix)) {
        const code = '// 打印示例\n' + lesson.expectedOutput.split('\n').map(line =>
            'Console.WriteLine(' + JSON.stringify(line) + ');').join(' ');
        const result = await runner.run(code);
        assert.equal(result.status, 'success');
        if (!await grader.evaluate(lesson, code, result, [])) passed.push(lesson.id);
    }
    assert.deepEqual(passed, ['c1l1', 'c1l2']);
});

test('progress repairs invalid fields and saves an intentionally empty draft', () => {
    const values = new Map();
    const localStorage = { getItem: key => values.get(key), setItem: (key, value) => values.set(key, value) };
    const storage = load(['storage'], { localStorage })('Storage');
    values.set(storage.key, '{"completedLessons":null,"codeHistory":null,"stars":"bad"}');
    assert.equal(storage.load().completedLessons.length, 0);
    assert.equal(storage.load().stars, 0);
    assert.equal(storage.getCode('c1l1'), null);
    assert.equal(storage.saveCode('c1l1', ''), true);
    assert.equal(storage.getCode('c1l1'), '');
    storage.completeLesson('c1l1');
    assert.ok(storage.isCompleted('c1l1'));
    assert.ok(storage.reset().epoch > 0);
    assert.equal(storage.getCode('c1l1'), null);
    assert.equal(storage.isCompleted('c1l1'), false);
});

test('unavailable storage keeps progress usable in the current page', () => {
    const blocked = () => { throw new Error('storage blocked'); };
    const storage = load(['storage'], { localStorage: { getItem: blocked, setItem: blocked } })('Storage');
    assert.equal(storage.saveCode('c1l1', 'draft'), false);
    storage.completeLesson('c1l1');
    assert.equal(storage.getCode('c1l1'), 'draft');
    assert.equal(storage.isCompleted('c1l1'), true);
});

function sharedStorage() {
    const values = new Map();
    function tab(blockWrite = () => false) {
        const localStorage = {
            get length() { return values.size; },
            key: index => [...values.keys()][index] ?? null,
            getItem: key => values.get(key) ?? null,
            setItem(key, value) {
                if (blockWrite()) throw new Error('temporary quota failure');
                values.set(key, value);
            },
            removeItem: key => values.delete(key),
        };
        return load(['storage'], { localStorage })('Storage');
    }
    return { tab, values };
}

test('failed writes cannot overwrite drafts or completions saved by another tab', () => {
    const { tab } = sharedStorage();
    let blocked = true;
    const a = tab(() => blocked);
    const b = tab();
    assert.equal(a.saveCode('c1l1', 'pending A'), false);
    assert.equal(b.saveCode('c1l2', 'saved B'), true);
    b.completeLesson('c1l1');
    blocked = false;
    assert.equal(a.saveCode('c1l1', 'recovered A'), true);
    const persisted = tab().load();
    assert.equal(persisted.codeHistory.c1l1, 'recovered A');
    assert.equal(persisted.codeHistory.c1l2, 'saved B');
    assert.equal(persisted.stars, 1);
});

test('a same-lesson conflicting draft stays local without overwriting the latest persisted version', () => {
    const { tab } = sharedStorage();
    let blocked = true;
    const a = tab(() => blocked);
    const b = tab();
    assert.equal(a.draftState('c1l1').status, 'empty');
    assert.equal(a.saveCode('c1l1', 'from A'), false);
    assert.equal(a.draftState('c1l1').status, 'pending');
    assert.equal(b.saveCode('c1l1', 'from B'), true);
    assert.equal(b.draftState('c1l1').status, 'saved');
    blocked = false;
    assert.equal(a.saveCode('c1l1', 'new A'), false);
    assert.equal(a.getCode('c1l1'), 'new A');
    assert.equal(b.getCode('c1l1'), 'from B');
    assert.equal(a.draftState('c1l1').status, 'conflict');
    assert.equal(a.draftState('c1l1').saved, 'from B');
});

test('legacy progress and blank drafts load while reset fences off old tab writes', () => {
    const { tab, values } = sharedStorage();
    const a = tab();
    values.set(a.key, JSON.stringify({
        completedLessons: ['c1l1'], usedAnswerLessons: ['c1l1'], stars: 0,
        codeHistory: { c1l1: '', c1l2: 'old draft' }, lastLessonId: 'c1l2',
    }));
    const b = tab();
    assert.equal(b.load().lastLessonId, 'c1l2');
    assert.equal(b.hasUsedAnswer('c1l1'), true);
    assert.equal(b.getCode('c1l1'), '');
    const oldEpoch = b.getResetAt();
    const reset = a.reset();
    assert.equal(reset.persisted, true);
    assert.equal(b.saveCode('c1l2', 'stale', oldEpoch), false);
    assert.equal(b.getCode('c1l2'), null);
    assert.equal(b.isCompleted('c1l1'), false);
});

test('C# highlighter escapes HTML and tokenizes keywords, types, strings and comments', () => {
    const scope = vm.createContext({ globalThis: {} });
    vm.runInContext(readFileSync(path.join(__dirname, '../js/csharp-highlight.js'), 'utf8'), scope);
    const { highlightCSharp } = scope.globalThis.CSharpHighlight;
    const html = highlightCSharp('if (x < 10) Console.WriteLine("Hi <world>"); // end');
    assert.match(html, /<span class="cs-kw">if<\/span>/);
    assert.match(html, /<span class="cs-type">Console<\/span>/);
    assert.match(html, /<span class="cs-num">10<\/span>/);
    assert.match(html, /<span class="cs-str">"Hi &lt;world&gt;"<\/span>/);
    assert.match(html, /<span class="cs-com">\/\/ end<\/span>/);
    assert.doesNotMatch(html, /<world>/);
});

test('enums, auto-properties, abstract base constructors, dictionaries and multi-catch work faithfully', async () => {
    const dictResult = await runner.run(`
        using System;
        using System.Collections.Generic;
        class Program {
            static void Main() {
                Dictionary<string, int> d = new Dictionary<string, int>();
                d.Add("alpha", 2);
                d["beta"] = 5;
                Console.WriteLine(d.ContainsKey("alpha"));
                Console.WriteLine(d.Count);
                foreach (var kv in d) Console.WriteLine($"{kv.Key}={kv.Value}");
            }
        }
    `);
    assert.equal(dictResult.status, 'success', dictResult.output);
    assert.equal(dictResult.output, 'True\n2\nalpha=2\nbeta=5\n');

    const missingKey = await runner.run(`
        using System.Collections.Generic;
        class Program { static void Main() { var d = new Dictionary<string, int>(); Console.WriteLine(d["none"]); } }
    `);
    assert.equal(missingKey.status, 'error');
    assert.match(missingKey.output, /找不到键/);

    const foreachVar = await runner.run(`
        using System.Collections.Generic;
        class Program { static void Main() {
            var nums = new List<int> { 2, 4, 6 };
            nums.Remove(4);
            foreach (var n in nums) Console.WriteLine(n);
        } }
    `);
    assert.equal(foreachVar.status, 'success', foreachVar.output);
    assert.equal(foreachVar.output, '2\n6\n');

    const catchMsg = await runner.run(`
        try { int.Parse("abc"); }
        catch (Exception ex) { Console.WriteLine(ex.Message); }
    `);
    assert.equal(catchMsg.status, 'success', catchMsg.output);
    assert.match(catchMsg.output, /有效的整数/);
});

test('casts, TryParse, Convert, expressions, namespaces, Dictionary initializers and string/array helpers work', async () => {
    const castsAndNums = await runner.run(`
        using System;
        namespace Demo;
        class Program {
            static void Main() {
                double pi = 3.14159;
                int a = 5, b = 2;
                float f = 1.5f; long l = 100L; decimal d = 9.5m;
                string? opt = null;
                Console.WriteLine((int)pi);
                Console.WriteLine((double)a / b);
                Console.WriteLine(Convert.ToInt32("123") + 77);
                int n;
                bool ok1 = int.TryParse("42", out n);
                bool ok2 = int.TryParse("bad", out int bad);
                Console.WriteLine($"{ok1}:{n}:{ok2}:{bad}");
                Console.WriteLine($"{f},{l},{d},{opt ?? "默认"}");
                bool flag = true;
                Console.WriteLine(flag.ToString());
                Console.WriteLine(pi.ToString("F2"));
            }
        }
    `);
    assert.equal(castsAndNums.status, 'success', castsAndNums.output);
    assert.equal(castsAndNums.output, '3\n2.5\n200\nTrue:42:False:0\n1.5,100,9.5,默认\nTrue\n3.14\n');

    const collectionsAndOop = await runner.run(`
        using System;
        using System.Collections.Generic;
        namespace App {
            class Box {
                private int _v = 7;
                public int V => _v;
            }
            class Program {
                static void Main() {
                    var box = new Box();
                    Console.WriteLine(box.V);
                    Console.WriteLine(DoubleVal(6));
                    var d = new Dictionary<string, int> { {"a", 1}, {"b", 2} };
                    var d2 = new Dictionary<string, int> { ["x"] = 9 };
                    Console.WriteLine($"{d["a"] + d["b"]}:{d.Keys.Count}:{d2["x"]}");
                    var xs = Make();
                    xs.Add(2);
                    xs.Sort();
                    Console.WriteLine(string.Join(",", xs) + ":" + xs.Count);
                    int n = 2;
                    int[] arr = new int[n + 2];
                    int[] s = { 3, 1, 2 };
                    Array.Sort(s);
                    Console.WriteLine(arr.Length + ":" + string.Join(",", s));
                    int p, q; p = 4; q = 5;
                    string str = "Hello C#";
                    string raw = @"C:\\a""b";
                    string rinterp = $@"p={raw}";
                    Console.WriteLine($"{p + q}:{str.StartsWith("He")}:{str.EndsWith("#")}:{str.IndexOf("C#")}:{string.IsNullOrWhiteSpace("  ")}:{rinterp}");
                }
                static int DoubleVal(int x) => x * 2;
                static List<int> Make() => new List<int> { 5, 1 };
            }
        }
    `);
    assert.equal(collectionsAndOop.status, 'success', collectionsAndOop.output);
    assert.equal(collectionsAndOop.output, '7\n12\n3:2:9\n1,2,5:3\n4:1,2,3\n9:True:True:6:True:p=C:\\a"b\n');
});

test('index.html uses consistent cache-busting asset versions', () => {
    const { execFileSync } = require('node:child_process');
    execFileSync(process.execPath, [path.join(__dirname, '../scripts/sync-version.cjs'), '--check']);
});

test('all 40 lessons include a guide, table, callout, task, hint, code example, and unique think prompt', () => {
    assert.equal(lessons.length, 40);
    const seenQuestions = new Set();
    for (const lesson of lessons) {
        assert.ok(lesson.hint && lesson.hint.trim().length > 0, `${lesson.id} should have a non-empty hint`);
        const parts = lesson.content.split('<h3>任务</h3>');
        assert.equal(parts.length, 2, `${lesson.id} should have exactly one <h3>任务</h3> delimiter`);
        assert.ok(parts[0].trim().length > 0 && parts[1].trim().length > 0, `${lesson.id} guide and task must both be non-empty`);
        assert.ok(/<pre><code>[\s\S]*?<\/code><\/pre>/.test(parts[0]), `${lesson.id} guide should include at least one <pre><code> snippet`);
        assert.ok(/<table class="lesson-table">[\s\S]*?<\/table>/.test(parts[0]), `${lesson.id} guide should include a structured .lesson-table`);
        assert.ok(/<div class="lesson-callout (?:warn|tip)">/.test(parts[0]), `${lesson.id} guide should include a callout box`);
        assert.ok(lesson.think && lesson.think.question.trim().length > 0 && lesson.think.answer.trim().length > 0, `${lesson.id} should include a think-first reflection prompt`);
        assert.ok(!seenQuestions.has(lesson.think.question), `${lesson.id} think prompt should be unique`);
        seenQuestions.add(lesson.think.question);
    }
});
