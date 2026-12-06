const Grader = (() => {
    const arrayDeclaration = /\b(?:int\s*\[\s*\]|new(?:\s+int)?\s*\[)/;
    const patterns = {
        c2l1: [code => {
            const decls = code.match(/\b(?:string|int|double|bool|char|var)\s+[A-Za-z_]\w*(?:\s*=\s*[^;]+)?;/g) ?? [];
            const assigns = code.match(/\b[A-Za-z_]\w*\s*=/g) ?? [];
            return decls.length >= 3 || assigns.length >= 3;
        }, '请声明三个变量，并用它们生成输出。'],
        c2l3: [/\b(?:int\s*\.\s*(?:Parse|TryParse)|Convert\s*\.\s*ToInt32)\s*\(/, '请把字符串转换为整数后再相加。'],
        c2l4: [/\bconst\s+(?:int|double)\s+HoursPerDay\b/, '请用 const 定义 HoursPerDay。'],
        c3l1: [code => code.includes('/') && code.includes('%'), '请用除法和取余分别求商和余数。'],
        c3l2: [code => code.includes('&&') || (code.includes('>=') && code.includes('<')), '请用比较和逻辑运算判断分数。'],
        c4l1: [/\bif\s*\(/, '请使用 if 判断温度。'],
        c4l2: [/\bswitch\b/, '请使用 switch 根据运算符决定输出。'],
        c4l3: [/\?(?!\?)[^;]*:/, '请使用三元运算符判断奇偶。'],
        c5l1: [/\bfor\s*\(/, '请用 for 循环计算每个数的平方。'],
        c5l2: [/\bwhile\s*\(/, '请用 while 循环求和。'],
        c5l3: [code => (code.match(/\b(?:for|while)\s*\(/g) ?? []).length >= 2, '请用两层循环生成乘法表。'],
        c5l4: [/\bbreak\s*;/, '请用 break 在遇到 15 时退出循环。'],
        c6l1: [arrayDeclaration, '请把数据存入数组后求和。'],
        c6l2: [arrayDeclaration, '请从数组中找出最大值。'],
        c6l3: [arrayDeclaration, '请把数据存入数组并倒序输出。'],
        c7l1: [/\.\s*Length\b/, '请用 Length 读取字符串的长度。'],
        c7l2: [code => /\.\s*ToUpper\s*\(/.test(code) && /\.\s*Replace\s*\(/.test(code), '请先转大写，再替换字符串。'],
        c7l3: [code => /\.\s*Split\s*\(/.test(code) && /\.\s*Join\s*\(/.test(code), '请用 Split 拆分，再用 Join 拼接。'],
        c8l2: [code => (code.match(/\b(?:int|double)\s+Add\s*\(/g) ?? []).length >= 2, '请定义 int 和 double 两个 Add 重载。'],
        c8l3: [code => [...code.matchAll(/\bint\s+(\w+)\s*\(\s*int\s+\w+\s*\)\s*\{/g)]
            .some(method => new RegExp('\\b' + method[1] + '\\s*\\(').test(code.slice(method.index + method[0].length))),
        '请让计算方法调用自身完成递归。'],
        c9l1: [/\bclass\s+Student\b/, '请定义 Student 类并用对象输出。'],
        c9l2: [/\bpublic\s+Book\s*\(/, '请用 Book 的构造函数接收书名和价格。'],
        c9l3: [/\bclass\s+BankAccount\b/, '请定义 BankAccount 类封装账户余额与存取款。'],
        c10l1: [/\bclass\s+Circle\s*:\s*Shape\b/, '请让 Circle 继承 Shape。'],
        c10l2: [code => /\bvirtual\s+void\s+Speak\s*\(/.test(code) && /\boverride\s+void\s+Speak\s*\(/.test(code),
            '请把 Animal 的 Speak 声明为 virtual，并在子类里重写。'],
        c10l3: [code => /\babstract\s+class\s+Employee\b/.test(code) && /:\s*base\s*\(/.test(code),
            '请定义抽象类 Employee，并在子类构造函数中使用 : base(...)。'],
        c11l1: [code => /\binterface\s+IPlayable\s*\{\s*(?:public\s+)?void\s+Play\s*\(\s*\)\s*;/.test(code)
            && /\bclass\s+Guitar\s*:\s*IPlayable\b/.test(code), '请在 IPlayable 中声明 void Play()，并让 Guitar 实现该接口。'],
        c11l2: [code => /\binterface\s+IPlayable\b/.test(code) && /\bclass\s+Piano\s*:\s*IPlayable\b/.test(code),
            '请定义 IPlayable 接口，并让 Guitar 与 Piano 都实现它。'],
        c11l3: [/\benum\s+OrderStatus\b/, '请定义枚举 OrderStatus，并在 Describe 中处理各状态。'],
        c12l1: [/\bList\s*<\s*int\s*>/, '请用 List<int> 存储数字。'],
        c12l2: [/\bDictionary\s*<\s*string\s*,\s*int\s*>/, '请使用 Dictionary<string, int> 统计词频。'],
        c12l3: [code => /\btry\s*\{[\s\S]*\bcatch\b/.test(code), '请用 try-catch 处理非法输入与除零异常。'],
    };

    function studentCase(...students) {
        return [
            'Student[] students = new Student[' + students.length + '];',
            ...students.map(([name, score], index) =>
                'students[' + index + '] = new Student { Name = ' + JSON.stringify(name) + ', Score = ' + score + ' };'),
            'Student best = FindTopStudent(students);',
            'Console.WriteLine($"最高分：{best.Name} {best.Score}分");',
        ].join('\n');
    }

    const seedPatterns = {
        number: /\b(?:int|var)\s+([\p{L}_][\p{L}\p{N}_]*)\s*=\s*(-?\d+)\s*;/gu,
        array: /\b(?:int\s*\[\s*\]|var)\s+([\p{L}_][\p{L}\p{N}_]*)\s*=\s*(?:new\s*(?:int\s*)?\[\s*\]\s*)?(\{[\s,\d-]+\})\s*;/gu,
        string: /\b(?:string|var)\s+([\p{L}_][\p{L}\p{N}_]*)\s*=(\s*);/gu,
    };

    function varied(kind, name, original, variants) {
        return variants.map(([label, value, expected]) => ({
            label,
            input: value,
            seed: { kind, name, original, value },
            expected,
        }));
    }

    function sourceForCase(code, sample, inspection) {
        const seed = sample.seed;
        if (!seed) return code;
        const syntax = inspection ?? CodeRunner.inspect(code);
        const values = Array.from(syntax.masked.matchAll(seedPatterns[seed.kind]), match => {
            const start = match.index + match[0].lastIndexOf(match[2]);
            const end = start + match[2].length;
            const value = seed.kind === 'string' ? syntax.withoutComments.slice(start, end).trim()
                : match[2].replace(/\s/g, '').replace(/,}$/, '}');
            return { name: match[1], start, end, value };
        }).filter(value => value.value === seed.original);
        const seedValue = values.find(candidate => candidate.name === seed.name) ?? (values.length === 1 ? values[0] : null);
        if (!seedValue) return null;
        const replacement = seed.kind === 'string' ? ' ' + seed.value : seed.value;
        return code.slice(0, seedValue.start) + replacement + code.slice(seedValue.end);
    }

    async function runCase(code, sample, signal, inspection) {
        let source;
        try {
            source = sourceForCase(code, sample, inspection);
        } catch {
            // The learner may have edited a literal or comment before retrying.
            return CodeRunner.run(code, sample.inputs, { signal });
        }
        if (source === null) return {
            status: 'error',
            output: '请保留起始代码中的示例数据 ' + sample.seed.original + '，验证时会自动换成另一组。变量名可以自定。',
        };
        const result = await CodeRunner.run(source, sample.inputs, { signal, entry: sample.entry });
        // Positions from a substituted source don't refer to the editor.
        if (source !== code) delete result.diagnostic;
        return result;
    }

    const cases = {
        c3l2: varied('number', 'score', '85', [
            ['刚好达到及格线', '60', 'True'],
            ['差一分及格', '59', 'False'],
            ['刚好是满分', '100', 'False'],
        ]),
        c4l1: varied('number', 'temp', '18', [
            ['低于 10 度', '9', '穿棉衣'],
            ['刚好 10 度', '10', '穿长袖'],
            ['刚好 25 度', '25', '穿短袖'],
        ]),
        c4l2: varied('string', 'op', '"*"', [
            ['加法', '"+"', '加法'],
            ['减法', '"-"', '减法'],
            ['除法', '"/"', '除法'],
        ]),
        c4l3: varied('number', 'num', '7', [
            ['零是偶数', '0', '偶数'],
            ['负奇数', '-3', '奇数'],
        ]),
        c6l1: varied('array', 'nums', '{5,12,8,21,3}', [
            ['包含负数和零', '{ -7, 12, 0 }', '5'],
            ['只有一个数', '{ -4 }', '-4'],
        ]),
        c6l2: varied('array', 'nums', '{12,45,7,89,23,56}', [
            ['最大值换到最后，数组全是负数', '{ -18, -42, -10, -9, -20, -2 }', '-2'],
            ['只有一个负数', '{ -7 }', '-7'],
        ]),
        c6l3: varied('array', 'nums', '{1,2,3,4,5}', [
            ['长度缩短，保留重复值', '{ 0, -2, -2, 7 }', '7 -2 -2 0'],
            ['只有一个数', '{ 8 }', '8'],
        ]),
        c7l2: varied('string', 's', '"Hello World"', [
            ['重复出现的单词', '"World and world"', 'C# AND C#'],
            ['没有可替换的单词', '"Hello again"', 'HELLO AGAIN'],
        ]),
        c8l1: [{
            label: 'Multiply 遇到负数和零',
            input: 'Multiply(-4, 3)、Multiply(0, 9)',
            entry: 'Console.WriteLine(Multiply(-4, 3)); Console.WriteLine(Multiply(0, 9));',
            expected: '-12\n0',
        }],
        c8l2: [{
            label: '给两个重载更换实参',
            input: 'Add(-4, 1)、Add(0.5, 0.25)',
            entry: 'Console.WriteLine(Add(-4, 1)); Console.WriteLine(Add(0.5, 0.25));',
            expected: '-3\n0.75',
        }],
        c8l3: [{
            label: '验证两个起点和后续项',
            input: 'Fib(1)、Fib(2)、Fib(8)',
            entry: 'Console.WriteLine(Fib(1)); Console.WriteLine(Fib(2)); Console.WriteLine(Fib(8));',
            expected: '1\n1\n21',
        }],
        c9l1: [{
            label: '分别介绍两位学生',
            input: '小周 72 分、小唐 96 分',
            entry: 'Student first = new Student(); first.Name = "小周"; first.Score = 72; first.Introduce();\n'
                + 'Student second = new Student(); second.Name = "小唐"; second.Score = 96; second.Introduce();',
            expected: '我叫小周，分数是72\n我叫小唐，分数是96',
        }],
        c9l2: [{
            label: '同一个构造函数接收两组数据',
            input: '《算法练习》36 元、《小工具》72 元',
            entry: 'Book first = new Book("算法练习", 36); first.Info();\nBook second = new Book("小工具", 72); second.Info();',
            expected: '《算法练习》售价 36 元\n《小工具》售价 72 元',
        }],
        c9l3: [{
            label: '存款边界、超额取款与正好取空',
            input: '初始 50，存 0、取 0、取 51、取 50',
            entry: [
                'BankAccount b = new BankAccount("小李", 50);',
                'b.Deposit(0);',
                'Console.WriteLine(b.Withdraw(0));',
                'Console.WriteLine(b.Withdraw(51));',
                'Console.WriteLine(b.Withdraw(50));',
                'Console.WriteLine($"{b.Owner}余额：{b.Balance}");',
            ].join('\n'),
            expected: 'False\nFalse\nTrue\n小李余额：0',
        }],
        c10l1: [{
            label: '换一个名称和半径',
            input: '名称 测试圆，半径 4',
            entry: 'Circle c = new Circle(); c.Name = "测试圆"; c.Radius = 4; c.Area();',
            expected: '测试圆面积是 50.24',
        }],
        c10l2: [{
            label: '同一个父类变量依次调用三种实现',
            input: 'Animal、Dog、Cat',
            entry: 'Animal animal = new Animal(); animal.Speak(); animal = new Dog(); animal.Speak(); animal = new Cat(); animal.Speak();',
            expected: '动物发声\n汪汪\n喵',
        }],
        c10l3: [{
            label: '换一组员工薪资并验证多态调用',
            input: '全职陈一 12000、兼职吴二 15h×120',
            entry: [
                'Employee a = new FullTimeEmployee("陈一", 12000);',
                'Employee b = new PartTimeEmployee("吴二", 15, 120);',
                'Console.WriteLine($"{a.Name}：{a.CalcPay()}");',
                'Console.WriteLine($"{b.Name}：{b.CalcPay()}");',
            ].join('\n'),
            expected: '陈一：12000\n吴二：1800',
        }],
        c11l1: [{
            label: '通过接口类型调用对象的实现',
            input: 'IPlayable instrument = new Guitar()',
            entry: 'IPlayable instrument = new Guitar(); instrument.Play();',
            expected: '弹吉他',
        }],
        c11l2: [
            {
                label: '变换乐队组合与演奏顺序',
                input: 'Piano、Guitar、Piano',
                entry: 'IPlayable[] band = { new Piano(), new Guitar(), new Piano() }; PerformAll(band);',
                expected: '弹钢琴\n弹吉他\n弹钢琴',
            },
            {
                label: '空乐队时不输出内容',
                input: '空数组 {}',
                entry: 'IPlayable[] band = { }; PerformAll(band);',
                expected: '',
            },
        ],
        c11l3: [{
            label: '覆盖全部三种枚举状态',
            input: 'Pending、Paid、Shipped',
            entry: [
                'Console.WriteLine(Describe(OrderStatus.Paid));',
                'Console.WriteLine(Describe(OrderStatus.Pending));',
                'Console.WriteLine(Describe(OrderStatus.Shipped));',
            ].join('\n'),
            expected: '已付款\n待付款\n已发货',
        }],
        c12l2: [
            {
                label: '统计另一组词频并检查种类数',
                input: '{"go", "c#", "go", "rust"}',
                entry: [
                    'string[] words = { "go", "c#", "go", "rust" };',
                    'Dictionary<string, int> d = CountWords(words);',
                    'Console.WriteLine($"go: {d["go"]}");',
                    'Console.WriteLine($"rust: {d["rust"]}");',
                    'Console.WriteLine($"种类：{d.Count}");',
                ].join('\n'),
                expected: 'go: 2\nrust: 1\n种类：3',
            },
            {
                label: '空数组返回空字典',
                input: '{}',
                entry: 'string[] words = { }; Dictionary<string, int> d = CountWords(words); Console.WriteLine(d.Count);',
                expected: '0',
            },
        ],
        c12l3: [{
            label: '负数除法、被除数为零与第二个参数格式错误',
            input: '("-9", "3")、("0", "7")、("8", "bad")、("7", "0")',
            entry: [
                'Console.WriteLine(SafeDivide("-9", "3"));',
                'Console.WriteLine(SafeDivide("0", "7"));',
                'Console.WriteLine(SafeDivide("8", "bad"));',
                'Console.WriteLine(SafeDivide("7", "0"));',
            ].join('\n'),
            expected: '-3\n0\n格式错误\n除数不能为 0',
        }],
        c13l1: [{
            label: '不同数值、运算符和除零',
            input: '(-2.5, 4, "+")、(4, 9, "-")、(-2, 3, "*")、(9, 4, "/")、(-3, 0, "/")',
            entry: [
                'Console.WriteLine(Calculate(-2.5, 4, "+"));',
                'Console.WriteLine(Calculate(4, 9, "-"));',
                'Console.WriteLine(Calculate(-2, 3, "*"));',
                'Console.WriteLine(Calculate(9, 4, "/"));',
                'Console.WriteLine(Calculate(-3, 0, "/"));',
            ].join('\n'),
            expected: '1.5\n-5\n-6\n2.25\n错误：除数不能为 0',
        }],
        c13l2: [
            {
                label: '替换目标数和猜测顺序',
                input: '目标 -3；猜测 -3、2、-7',
                entry: 'int[] guesses = { -3, 2, -7 }; ShowGuesses(-3, guesses);',
                expected: '猜 -3：猜对了！\n猜 2：太大了\n猜 -7：太小了',
            },
            {
                label: '空猜测列表',
                input: '目标 5；猜测列表为空',
                entry: 'int[] guesses = { }; ShowGuesses(5, guesses);',
                expected: '',
            },
        ],
        c13l3: [
            {
                label: '最高分位于数组末尾',
                input: '陈一 0、王二 63、李三 100',
                entry: studentCase(['陈一', 0], ['王二', 63], ['李三', 100]),
                expected: '最高分：李三 100分',
            },
            {
                label: '并列最高分时保留先出现的学生',
                input: '陈一 90、王二 80、李三 90',
                entry: studentCase(['陈一', 90], ['王二', 80], ['李三', 90]),
                expected: '最高分：陈一 90分',
            },
            {
                label: '数组只包含一名学生',
                input: '周一 0',
                entry: studentCase(['周一', 0]),
                expected: '最高分：周一 0分',
            },
        ],
    };

    const strictOutput = text => text.replace(/\r\n/g, '\n').replace(/\n$/, '');

    function outputProblem(actual, expected, title, normalize = CodeRunner.normalizeOutput) {
        const got = normalize(actual).split('\n');
        const wanted = normalize(expected).split('\n');
        const display = line => line === undefined ? '（没有这一行）'
            : line.length > 120 ? JSON.stringify(line.slice(0, 120)) + '…' : JSON.stringify(line);
        for (let index = 0; index < Math.max(got.length, wanted.length); index++) {
            if (got[index] !== wanted[index]) return {
                message: '输出与任务要求不符',
                details: title + ' · 第 ' + (index + 1) + ' 行\n预期 ' + display(wanted[index]) + '\n实际 ' + display(got[index]),
            };
        }
        return null;
    }

    function compareCase(result, sample) {
        const input = sample.input ?? sample.inputs.map(line => JSON.stringify(line)).join('、');
        const context = sample.label + '\n输入 ' + input;
        const message = sample.additional ? '附加用例未通过' : '输出与任务要求不符';
        if (result.status !== 'success') return {
            message,
            details: context + '\n' + (result.status === 'input' ? '程序请求了额外输入。' : result.output.slice(0, 300)),
            replay: sample,
        };
        const mismatch = outputProblem(result.output, sample.expected, sample.label,
            sample.strict ? strictOutput : CodeRunner.normalizeOutput);
        return mismatch ? { message, details: mismatch.details + '\n输入 ' + input, replay: sample } : null;
    }

    async function evaluate(lesson, code, result, inputs, signal) {
        if (lesson.echoPrefix) {
            if (inputs.length !== 1) return { message: '请读取一行输入并按题目格式原样输出' };
            const original = compareCase(result, {
                label: '本次回显', inputs: [...inputs], expected: lesson.echoPrefix + inputs[0], strict: true,
            });
            if (original) return original;
            for (const sample of [' C#  空格 ', '', '你好 C#']) {
                if (sample === inputs[0]) continue;
                const check = await CodeRunner.run(code, [sample], { signal });
                if (signal?.aborted) return null;
                const mismatch = compareCase(check, {
                    label: '附加用例 · 原样回显输入', inputs: [sample], expected: lesson.echoPrefix + sample, strict: true,
                    additional: true,
                });
                if (mismatch) return mismatch;
            }
            return null;
        }

        const base = outputProblem(result.output, lesson.expectedOutput, '题目示例');
        if (base) return base;
        if (lesson.requiresComment && !CodeRunner.hasComment(code)) return { message: '请添加一条注释并保持输出不变' };

        const [condition, message] = patterns[lesson.id] ?? [];
        const samples = cases[lesson.id] ?? [];
        const inspectSource = condition || lesson.id === 'c2l2' || samples.some(sample => sample.seed);
        const source = inspectSource ? CodeRunner.inspect(code) : null;
        if (source) {
            if (lesson.id === 'c2l2' && !source.interpolation) return { message: '请用 $"…" 进行字符串插值' };
            if (condition && !(typeof condition === 'function' ? condition(source.code) : condition.test(source.code))) {
                return { message };
            }
        }

        for (const sample of samples) {
            const replay = { ...sample, label: '附加用例 · ' + sample.label, inputs: [], additional: true };
            const check = await runCase(code, replay, signal, source);
            if (signal?.aborted) return null;
            const mismatch = compareCase(check, replay);
            if (mismatch) return mismatch;
        }
        return null;
    }

    return { evaluate, compareCase, runCase, sourceForCase, cases };
})();
