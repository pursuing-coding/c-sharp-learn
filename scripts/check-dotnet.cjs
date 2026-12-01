const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const vm = require('node:vm');
const { execFile, execFileSync } = require('node:child_process');
const { promisify } = require('node:util');

const execute = promisify(execFile);
const dotnet = process.env.CSHARP_DOTNET || 'dotnet';
const env = {
    ...process.env,
    DOTNET_CLI_TELEMETRY_OPTOUT: '1',
    DOTNET_NOLOGO: '1',
    DOTNET_SYSTEM_GLOBALIZATION_INVARIANT: '1',
};
const project = path.resolve(__dirname, '..');
const normalize = output => output.replace(/\r\n/g, '\n');

function selectInstallation(flag, pattern) {
    const installed = execFileSync(dotnet, [flag], { env, encoding: 'utf8' });
    return [...installed.matchAll(pattern)].at(-1);
}

async function setupCompiler() {
    const sdk = selectInstallation('--list-sdks', /^(10\.\S+) \[(.+)\]$/gm);
    const runtime = selectInstallation('--list-runtimes', /^Microsoft\.NETCore\.App (10\.\S+) \[(.+)\]$/gm);
    if (!sdk || !runtime) throw new Error('请安装 .NET 10 SDK 和运行时，或用 CSHARP_DOTNET 指定 dotnet 的路径。');
    const packs = path.resolve(sdk[2], '..', 'packs', 'Microsoft.NETCore.App.Ref');
    const versions = (await fs.readdir(packs)).filter(version => version.startsWith('10.'));
    versions.sort((left, right) => left.localeCompare(right, undefined, { numeric: true }));
    const pack = path.join(packs, versions.at(-1), 'ref', 'net10.0');
    const references = (await fs.readdir(pack)).filter(file => file.endsWith('.dll'))
        .map(file => '/reference:' + path.join(pack, file));
    const csc = path.join(sdk[2], sdk[1], 'Roslyn', 'bincore', 'csc.dll');
    return { csc, references, version: runtime[1] };
}

async function loadCourse() {
    const context = vm.createContext({});
    for (const name of ['chapters-data', 'runner', 'grader']) {
        const source = await fs.readFile(path.join(project, 'js', name + '.js'), 'utf8');
        vm.runInContext(source, context, { filename: name + '.js' });
    }
    return vm.runInContext('({ lessons: getAllLessonsFlat().map(({ lesson }) => lesson), runner: CodeRunner, grader: Grader })', context);
}

function examples(lessons, grader) {
    const tasks = lessons.map(lesson => ({
        id: lesson.id,
        answer: lesson.answer,
        expected: lesson.expectedOutput,
        inputs: lesson.echoPrefix ? ['测试'] : [],
    }));
    const checks = lessons.flatMap(lesson => (grader.cases[lesson.id] ?? []).map((sample, index) => {
        const { entry, expected } = sample;
        const answer = grader.sourceForCase(lesson.answer, sample);
        assert.ok(answer, lesson.id + ' 示例数据');
        const source = entry ? answer.replace(/(static void Main\(\)\s*\{)[\s\S]*?\n    \}/,
            (_, open) => open + '\n' + entry + '\n    }') : answer;
        assert.notEqual(source, lesson.answer, lesson.id + ' 附加用例');
        return { id: lesson.id + '-case-' + index, answer, source, entry, expected, inputs: [] };
    }));
    const echo = lessons.find(lesson => lesson.echoPrefix);
    [' C#  空格 ', '', '你好 C#'].forEach((text, index) => {
        checks.push({
            id: echo.id + '-case-' + index, answer: echo.answer, expected: echo.echoPrefix + text, inputs: [text],
        });
    });
    return [...tasks, ...checks];
}

async function runDotnet(workdir, inputs) {
    const child = execFile(dotnet, ['Program.dll'], { cwd: workdir, env, timeout: 6000, encoding: 'utf8' });
    child.stdin.on('error', () => {});
    const done = new Promise((resolve, reject) => {
        let output = '';
        let errors = '';
        child.stdout.on('data', text => { output += text; });
        child.stderr.on('data', text => { errors += text; });
        child.on('error', reject);
        child.on('close', code => code === 0 ? resolve(output) : reject(new Error(errors || '退出码 ' + code)));
    });
    child.stdin.end(inputs.map(input => input + '\n').join(''));
    return done;
}

async function compareCase(root, compiler, runner, sample) {
    const directory = path.join(root, sample.id);
    await fs.mkdir(directory);
    await Promise.all([
        fs.writeFile(path.join(directory, 'Program.cs'), sample.source ?? sample.answer),
        fs.writeFile(path.join(directory, 'Program.runtimeconfig.json'), JSON.stringify({
            runtimeOptions: { tfm: 'net10.0', framework: { name: 'Microsoft.NETCore.App', version: compiler.version } },
        })),
    ]);
    await execute(dotnet, [compiler.csc, '/nologo', '/target:exe', '/out:Program.dll', ...compiler.references, 'Program.cs'],
        { cwd: directory, env, timeout: 15000 });
    const native = await runDotnet(directory, sample.inputs);
    const web = await runner.run(sample.answer, sample.inputs, { entry: sample.entry });
    assert.equal(web.status, 'success');
    assert.equal(normalize(web.output), normalize(native));
    assert.ok(runner.checkOutput(native, sample.expected), '与题面输出不符');
}

async function main() {
    const compiler = await setupCompiler();
    const { lessons, runner, grader } = await loadCourse();
    const samples = examples(lessons, grader);
    const workdir = await fs.mkdtemp(path.join(os.tmpdir(), 'csharp-course-check-'));
    const failures = [];
    try {
        const queue = samples.slice();
        await Promise.all(Array.from({ length: 4 }, async () => {
            let sample;
            while ((sample = queue.shift())) {
                try { await compareCase(workdir, compiler, runner, sample); }
                catch (error) { failures.push(sample.id + ' ' + (error.stdout || error.message).trim()); }
            }
        }));
    } finally {
        await fs.rm(workdir, { recursive: true, force: true });
    }
    for (const failure of failures) console.error(failure);
    console.log('.NET ' + compiler.version + ' · ' + (samples.length - failures.length) + '/' + samples.length + ' 组输出与网页一致');
    if (failures.length) process.exitCode = 1;
}

main().catch(error => {
    console.error(error.message);
    process.exitCode = 1;
});
