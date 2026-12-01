const ProjectKit = (() => {
    const encoder = new TextEncoder();

    function crc32(bytes) {
        let crc = 0xffffffff;
        for (const byte of bytes) {
            crc ^= byte;
            for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
        }
        return (crc ^ 0xffffffff) >>> 0;
    }

    function zip(files) {
        const local = [];
        const directory = [];
        let offset = 0;
        let directorySize = 0;

        for (const [name, content] of Object.entries(files)) {
            const filename = encoder.encode(name);
            const data = encoder.encode(content);
            const checksum = crc32(data);
            const header = new DataView(new ArrayBuffer(30));
            header.setUint32(0, 0x04034b50, true);
            header.setUint16(4, 20, true);
            header.setUint16(6, 0x0800, true);
            header.setUint16(12, 33, true);
            header.setUint32(14, checksum, true);
            header.setUint32(18, data.length, true);
            header.setUint32(22, data.length, true);
            header.setUint16(26, filename.length, true);

            const entry = new DataView(new ArrayBuffer(46));
            entry.setUint32(0, 0x02014b50, true);
            entry.setUint16(4, 20, true);
            entry.setUint16(6, 20, true);
            entry.setUint16(8, 0x0800, true);
            entry.setUint16(14, 33, true);
            entry.setUint32(16, checksum, true);
            entry.setUint32(20, data.length, true);
            entry.setUint32(24, data.length, true);
            entry.setUint16(28, filename.length, true);
            entry.setUint32(42, offset, true);

            local.push(header.buffer, filename, data);
            directory.push(entry.buffer, filename);
            offset += header.byteLength + filename.length + data.length;
            directorySize += entry.byteLength + filename.length;
        }

        const end = new DataView(new ArrayBuffer(22));
        end.setUint32(0, 0x06054b50, true);
        end.setUint16(8, directory.length / 2, true);
        end.setUint16(10, directory.length / 2, true);
        end.setUint32(12, directorySize, true);
        end.setUint32(16, offset, true);
        return new Blob([...local, ...directory, end.buffer], { type: 'application/zip' });
    }

    function studentProject(source) {
        const name = 'StudentScores/';
        return zip({
            [name + 'README.md']: `# 学生成绩工具

先安装 [.NET 10 SDK](https://dotnet.microsoft.com/download/dotnet/10.0)。在解压后的 StudentScores 目录打开终端。用 \`dotnet --version\` 检查 SDK，再运行：

\`\`\`sh
dotnet run --project src/StudentScores -- top
dotnet run --project src/StudentScores -- list
\`\`\`

第一条命令会输出 \`最高分：李四 92分\`，第二条会列出三名学生。项目由命令入口 \`Program.cs\`、计算方法 \`StudentService.cs\` 和数据文件 \`data/students.json\` 组成，三者都在 \`src/StudentScores\` 下。

## 1. 改一条成绩，验证你的预测

打开 \`src/StudentScores/data/students.json\`，把王五的分数从 78 改为 95。先预测谁会变成第一名，再运行 \`dotnet run --project src/StudentScores -- top\`，确认结果是王五 95 分。这样可以看到，数据文件的变化会影响程序输出。

## 2. 接入自己的方法，再跑测试

原稿在 \`course/StudentManager.cs\`。可用 \`dotnet course/StudentManager.cs\` 单独运行。把自己找最高分的逻辑移到 \`StudentService.FindTopStudent\`，保留空数组检查。再加一个测试，给三名学生都记 0 分，检查返回的是先出现的那位。

\`\`\`sh
dotnet test tests/StudentScores.Tests
\`\`\`

第一次跑测试时，.NET 会下载 MSTest 依赖。你可以暂时把最高分方法改成直接返回第一项，看看是哪条测试失败，再恢复正确逻辑。

## 3. 做一个可交付的改动

先做按姓名查询，例如 \`find 李四\`。分别试查已有姓名和不存在的姓名。查询跑通后，可以继续做成绩录入，校验 0 到 100 分并保存到 JSON。关闭程序后重新运行，确认还能读到新增成绩。

想多练一步，可以开一个 Git 分支，增加按最低分筛选和 CSV 导出。更新 README 的使用示例，跑完测试，再打包交给另一个人试用。

\`\`\`sh
dotnet publish src/StudentScores -c Release -o out
dotnet out/StudentScores.dll list
\`\`\`

完成标准：另一个人能照 README 运行项目并看到结果，你能说明改了什么，以及哪个测试验证了它。
`,
            [name + '.gitignore']: 'bin/\nobj/\nout/\nTestResults/\n',
            [name + 'src/StudentScores/StudentScores.csproj']: `<Project Sdk="Microsoft.NET.Sdk">
  <PropertyGroup>
    <OutputType>Exe</OutputType>
    <TargetFramework>net10.0</TargetFramework>
    <ImplicitUsings>enable</ImplicitUsings>
    <Nullable>enable</Nullable>
  </PropertyGroup>
  <ItemGroup>
    <None Update="data/students.json" CopyToOutputDirectory="PreserveNewest" CopyToPublishDirectory="PreserveNewest" />
  </ItemGroup>
</Project>
`,
            [name + 'src/StudentScores/Program.cs']: `using System.Text.Json;
using StudentScores;

var command = args.Length == 0 ? "top" : args[0];
if (command is not ("top" or "list"))
{
    Console.Error.WriteLine("用法：StudentScores [top|list]");
    return 2;
}

var dataPath = Path.Combine(AppContext.BaseDirectory, "data", "students.json");
try
{
    var text = File.ReadAllText(dataPath);
    var students = JsonSerializer.Deserialize<Student[]>(text) ?? [];
    if (students.Length == 0)
    {
        Console.WriteLine("暂无学生记录。");
        return 0;
    }

    if (command == "list")
    {
        foreach (var student in students)
            Console.WriteLine($"{student.Name} {student.Score}分");
    }
    else
    {
        var best = StudentService.FindTopStudent(students);
        Console.WriteLine($"最高分：{best.Name} {best.Score}分");
    }
    return 0;
}
catch (Exception error) when (error is IOException or UnauthorizedAccessException or JsonException)
{
    Console.Error.WriteLine($"无法读取成绩文件：{error.Message}");
    return 1;
}
`,
            [name + 'src/StudentScores/StudentService.cs']: `namespace StudentScores;

public sealed record Student(string Name, int Score);

public static class StudentService
{
    public static Student FindTopStudent(Student[] students)
    {
        if (students.Length == 0)
            throw new ArgumentException("至少需要一条成绩。", nameof(students));

        var best = students[0];
        foreach (var student in students)
        {
            if (student.Score > best.Score)
                best = student;
        }
        return best;
    }
}
`,
            [name + 'src/StudentScores/data/students.json']: JSON.stringify([
                { Name: '张三', Score: 85 }, { Name: '李四', Score: 92 }, { Name: '王五', Score: 78 },
            ], null, 2) + '\n',
            [name + 'tests/StudentScores.Tests/StudentScores.Tests.csproj']: `<Project Sdk="Microsoft.NET.Sdk">
  <PropertyGroup>
    <TargetFramework>net10.0</TargetFramework>
    <ImplicitUsings>enable</ImplicitUsings>
    <Nullable>enable</Nullable>
    <IsPackable>false</IsPackable>
    <IsTestProject>true</IsTestProject>
  </PropertyGroup>
  <ItemGroup>
    <PackageReference Include="MSTest" Version="3.10.4" />
    <ProjectReference Include="../../src/StudentScores/StudentScores.csproj" />
  </ItemGroup>
</Project>
`,
            [name + 'tests/StudentScores.Tests/StudentServiceTests.cs']: `using Microsoft.VisualStudio.TestTools.UnitTesting;

namespace StudentScores.Tests;

[TestClass]
public sealed class StudentServiceTests
{
    [TestMethod]
    public void FindsHighestScoreAtTheEnd()
    {
        Student[] students = [new("张三", 68), new("李四", 85), new("王五", 99)];
        Assert.AreEqual(students[2], StudentService.FindTopStudent(students));
    }

    [TestMethod]
    public void KeepsTheFirstStudentWhenScoresAreTied()
    {
        Student[] students = [new("张三", 92), new("李四", 80), new("王五", 92)];
        Assert.AreEqual(students[0], StudentService.FindTopStudent(students));
    }

    [TestMethod]
    public void RejectsAnEmptyArray()
    {
        Assert.ThrowsExactly<ArgumentException>(() => StudentService.FindTopStudent([]));
    }
}
`,
            [name + 'course/StudentManager.cs']: source,
        });
    }

    return { zip, studentProject };
})();
