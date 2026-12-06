/**
 * chapters-data.js — 完整 C# 入门到面向对象闯关课程
 * 6 大阶段 · 13 章 · 40 关
 * 从零基础小白到能独立编写小型控制台项目
 * 所有关卡均经 runner.js 模拟执行验证通过
 */
const CHAPTERS_DATA = [
    // ============ 阶段 1：入门基础 ============
    {
        stage: '入门基础', stageDesc: '从零开始，认识 C# 的世界',
        chapters: [
            { id:1, title:'第 1 章：初识 C#', desc:'了解 C# 是什么，写出第一行代码', lessons: [
                {
                    id:'c1l1',
                    title:'Hello World',
                    content:`<h3>第一行 C# 代码是如何跑起来的</h3><p>控制台程序从 <code>Main()</code> 方法的左花括号开始，按从上到下的顺序逐行执行。<code>Console.WriteLine(...)</code> 会把引号里的文本打印到控制台并自动换行；如果只想连续输出不换行，则用 <code>Console.Write(...)</code>。</p><pre><code>using System;\n\nConsole.Write("你好，");       // 不换行，光标留在同一行\nConsole.WriteLine("C# 世界"); // 输出后自动换行\nConsole.WriteLine("第二行");</code></pre><table class="lesson-table"><thead><tr><th>代码结构</th><th>作用说明</th></tr></thead><tbody><tr><td><code>using System;</code></td><td>引入基础命名空间，这样才能直接写 <code>Console</code></td></tr><tr><td><code>class Program</code></td><td>C# 的方法通常组织在类里面，本课由 <code>Program</code> 承担入口</td></tr><tr><td><code>static void Main()</code></td><td>程序入口；实际 .NET 9/10 项目中也常见省略外层样板的“顶级语句”</td></tr><tr><td><code>;</code> 英文分号</td><td>标记一条语句结束，多写少写都不影响换行，但漏写会报语法错误</td></tr></tbody></table><div class="lesson-callout warn"><span class="callout-title">新手避坑</span><ul><li><strong>严格区分大小写：</strong>必须写成 <code>Console.WriteLine</code>，写成 <code>console.writeline</code> 会编译失败。</li><li><strong>必须使用英文标点：</strong>双引号 <code>""</code>、括号 <code>()</code> 和分号 <code>;</code> 不能输成中文全角符号。</li></ul></div><h3>任务</h3><p>先运行起始代码，看到 <code>Hello, World!</code> 后，修改编辑区的输出语句，让程序输出两行。</p><pre><code>Hello, C#!\nI am learning.</code></pre>`,
                    starterCode:`using System;\n\nclass Program\n{\n    static void Main()\n    {\n        Console.WriteLine("Hello, World!");\n    }\n}`,
                    starterRunMessage:'起始代码已运行',
                    expectedOutput:'Hello, C#!\nI am learning.',
                    hint:'目标输出共有两行且各自独立。在 Main 中连续写两条 Console.WriteLine(...) 语句即可。',
                    answer:`using System;\n\nclass Program\n{\n    static void Main()\n    {\n        Console.WriteLine("Hello, C#!");\n        Console.WriteLine("I am learning.");\n    }\n}`
                },
                {
                    id:'c1l2',
                    requiresComment:true,
                    title:'注释与代码规范',
                    content:`<h3>注释：写给合作者与未来的自己看</h3><p>编译器会完全忽略注释，所以注释不会改变任何输出。好的注释不是把代码翻译成中文（如“给 x 加 1”），而是解释<strong>为什么这样写</strong>、边界条件或临时方案。</p><pre><code>// 单行注释：从 // 到当前行末尾都会被忽略\nint retryCount = 3; // 网络抖动时最多重试 3 次\n\n/*\n   多行注释：适合写模块说明，\n   或临时屏蔽几行代码做排查\n*/</code></pre><div class="lesson-callout tip"><span class="callout-title">快捷操作 &amp; 规范</span><ul><li><strong>快捷切换：</strong>在右侧编辑器按 <code>⌘ + /</code>（Windows 为 <code>Ctrl + /</code>）可以一键注释或取消注释当前行。</li><li><strong>注意边界：</strong>多行注释 <code>/* ... */</code> 不能嵌套；把注释写进引号 <code>"// ..."</code> 里只是普通字符串，不算代码注释。</li></ul></div><h3>任务</h3><p>给下面的代码加一行注释，输出保持不变：</p><pre><code>Learning C#</code></pre>`,
                    starterCode:`using System;\n\nclass Program\n{\n    static void Main()\n    {\n        Console.WriteLine("Learning C#");\n    }\n}`,
                    expectedOutput:'Learning C#',
                    hint:'在 Console.WriteLine 上方或同一行末尾用 // 写一条真实代码注释，不要放进引号里面。',
                    answer:`using System;\n\nclass Program\n{\n    static void Main()\n    {\n        // 输出一句话\n        Console.WriteLine("Learning C#");\n    }\n}`
                },
                {
                    id:'c1l3',
                    echoPrefix:'你输入的是：',
                    title:'输入与输出',
                    content:`<h3>读取用户输入</h3><p>程序执行到 <code>Console.ReadLine()</code> 时会暂停，等待用户输入一行文字并按回车，然后把整行文本作为 <code>string</code> 返回（不包含末尾的换行符）。</p><pre><code>Console.Write("请输入名字：");      // 先给用户看提示\nstring name = Console.ReadLine();   // 暂停并读取整行输入\nConsole.WriteLine("你好，" + name);  // 拼接并输出</code></pre><div class="lesson-callout warn"><span class="callout-title">常见易错点</span><ul><li><strong>ReadLine() 永远返回 string：</strong>即使用户输入 <code>100</code>，拿到的也是文本 <code>"100"</code>，需要参与数学运算时必须先转换类型。</li><li><strong>保留原始空格与空行：</strong>不要擅自改动读到的内容——如果用户输入了前后空格或直接按回车（空字符串 <code>""</code>），原样拼接才能保证信息完整。</li></ul></div><h3>任务</h3><p>读取一行输入，输出 <code>你输入的是：</code>，再接上收到的内容。保留原有空格。输入 <code>测试</code> 时，输出如下。</p><pre><code>你输入的是：测试</code></pre>`,
                    starterCode:`using System;\n\nclass Program\n{\n    static void Main()\n    {\n        // 读取输入并输出\n    }\n}`,
                    expectedOutput:'你输入的是：测试',
                    hint:'先用 Console.ReadLine() 把整行内容存入 string 变量，再直接将 "你输入的是：" 与它拼接输出。',
                    answer:`using System;\n\nclass Program\n{\n    static void Main()\n    {\n        string s = Console.ReadLine();\n        Console.WriteLine("你输入的是：" + s);\n    }\n}`
                }
            ]},
            { id:2, title:'第 2 章：变量与数据类型', desc:'学会存储和使用不同类型的数据', lessons: [
                {
                    id:'c2l1',
                    title:'变量声明',
                    content:`<h3>变量：强类型的命名容器</h3><p>C# 是<strong>静态强类型</strong>语言：每个变量都必须先声明类型，编译器就能提前帮你拦截“把文字当数字算”之类的低级错误。</p><pre><code>int age = 18;            // 整数\ndouble price = 9.9;      // 小数（双精度浮点）\nstring name = "小明";    // 文本，必须用双引号\nbool isStudent = true;   // 布尔值，仅 true / false\nchar grade = 'A';        // 单个字符，用单引号</code></pre><table class="lesson-table"><thead><tr><th>类型</th><th>适合存什么</th><th>字面量示例</th></tr></thead><tbody><tr><td><code>int</code></td><td>整数（人数、年龄、计数）</td><td><code>0</code>, <code>-5</code>, <code>2026</code></td></tr><tr><td><code>double</code></td><td>小数（温度、距离、均分）</td><td><code>3.14</code>, <code>-0.5</code></td></tr><tr><td><code>decimal</code></td><td>高精度金额（金融场景常用，后缀 <code>m</code>）</td><td><code>19.99m</code></td></tr><tr><td><code>string</code></td><td>任意长度文字</td><td><code>"你好"</code>, <code>""</code></td></tr><tr><td><code>char</code> / <code>bool</code></td><td>单个字符 / 真假开关</td><td><code>'A'</code> / <code>true</code>, <code>false</code></td></tr></tbody></table><div class="lesson-callout tip"><span class="callout-title">命名习惯</span><p>局部变量习惯用小驼峰 <code>camelCase</code>（如 <code>studentName</code>），使用前必须先赋值，不能先用未赋值的变量。</p></div><h3>任务</h3><p>创建三个变量，分别输出三行：</p><pre><code>我叫小明\n今年18岁\n来自北京</code></pre>`,
                    starterCode:`using System;\n\nclass Program\n{\n    static void Main()\n    {\n        // 创建变量并输出\n    }\n}`,
                    expectedOutput:'我叫小明\n今年18岁\n来自北京',
                    hint:'先分别为姓名（string）、年龄（int）和城市（string）声明三个变量并赋值，再按格式输出三行。',
                    answer:`using System;\n\nclass Program\n{\n    static void Main()\n    {\n        string name = "小明";\n        int age = 18;\n        string city = "北京";\n        Console.WriteLine("我叫" + name);\n        Console.WriteLine("今年" + age + "岁");\n        Console.WriteLine("来自" + city);\n    }\n}`
                },
                {
                    id:'c2l2',
                    title:'字符串插值',
                    content:`<h3>字符串插值：告别零碎加号</h3><p>用 <code>+</code> 拼接多个变量时引号经常开闭混乱。在字符串前面加一个 <code>$</code>，就可以直接把变量或表达式放进 <code>{...}</code> 占位符里，写法直观且可读性强。</p><pre><code>string name = "小明";\nint age = 18;\nConsole.WriteLine("我叫" + name + "，今年" + age + "岁");\nConsole.WriteLine($"我叫{name}，今年{age}岁，明年{age + 1}岁");</code></pre><div class="lesson-callout warn"><span class="callout-title">插值语法细节</span><ul><li><strong>别漏掉前面的 <code>$</code>：</strong>如果写成 <code>"我叫{name}"</code>（没有 <code>$</code>），程序会原样输出大括号和变量名。</li><li><strong>格式控制与转义：</strong>花括号里可以加格式说明（如 <code>$"{9.5:F2}"</code> 输出两位小数 <code>9.50</code>）；真要输出字面量花括号时写双层 <code>{{</code> <code>}}</code>。</li></ul></div><h3>任务</h3><p>用字符串插值输出三行：</p><pre><code>商品：苹果\n价格：5.5 元\n库存：100 个</code></pre>`,
                    starterCode:`using System;\n\nclass Program\n{\n    static void Main()\n    {\n        string product = "苹果";\n        double price = 5.5;\n        int stock = 100;\n        // 用插值输出\n    }\n}`,
                    expectedOutput:'商品：苹果\n价格：5.5 元\n库存：100 个',
                    hint:'务必使用 $"..." 形式，把 product、price、stock 放入花括号内，同时核对中文冒号和单位前的空格。',
                    answer:`using System;\n\nclass Program\n{\n    static void Main()\n    {\n        string product = "苹果";\n        double price = 5.5;\n        int stock = 100;\n        Console.WriteLine($"商品：{product}");\n        Console.WriteLine($"价格：{price} 元");\n        Console.WriteLine($"库存：{stock} 个");\n    }\n}`
                },
                {
                    id:'c2l3',
                    title:'类型转换',
                    content:`<h3>数据在不同类型间转换</h3><p>从外部输入拿到的是 <code>string</code>，而数值计算需要 <code>int</code> 或 <code>double</code>。不同宽度或不同家族的数据类型之间，需要采用对应的转换方式。</p><pre><code>// 1. 隐式转换：小范围 → 大范围，安全不丢数据\nint i = 10;\ndouble d = i;                // 10.0\n\n// 2. 强制转换：大范围 → 小范围，小数部分直接截断\ndouble pi = 3.9;\nint n = (int)pi;             // n = 3（注意不是四舍五入！）\n\n// 3. 字符串 ↔ 数字\nint num = int.Parse("42");   // 42\nstring text = num.ToString();</code></pre><table class="lesson-table"><thead><tr><th>转换场景</th><th>写法示例</th><th>说明</th></tr></thead><tbody><tr><td>整数 → 小数</td><td><code>double d = i;</code></td><td>隐式转换，无精度损失</td></tr><tr><td>小数 → 整数</td><td><code>(int)3.9</code></td><td>直接丢弃小数位，得 <code>3</code></td></tr><tr><td>已知合法文本 → 整数</td><td><code>int.Parse(s)</code> / <code>Convert.ToInt32(s)</code></td><td>若文本非数字会抛 <code>FormatException</code></td></tr><tr><td>不确定文本 → 整数</td><td><code>int.TryParse(s, out int v)</code></td><td>返回 <code>true/false</code>，失败也不崩溃</td></tr></tbody></table><div class="lesson-callout warn"><span class="callout-title">避坑提示</span><p><code>(int)3.9</code> 结果是 <code>3</code> 而不是 <code>4</code>。不要用强转代替四舍五入。</p></div><h3>任务</h3><p>把字符串 <code>"123"</code> 转成整数，加 77，输出结果 <strong>200</strong></p>`,
                    starterCode:`using System;\n\nclass Program\n{\n    static void Main()\n    {\n        string s = "123";\n        // 转换并计算\n    }\n}`,
                    expectedOutput:'200',
                    hint:'先用 int.Parse(s)（或 Convert.ToInt32(s)）把字符串转成整数，再加上 77 并打印结果。',
                    answer:`using System;\n\nclass Program\n{\n    static void Main()\n    {\n        string s = "123";\n        int num = int.Parse(s);\n        Console.WriteLine(num + 77);\n    }\n}`
                },
                {
                    id:'c2l4',
                    title:'常量与 var',
                    content:`<h3>常量 const 与隐式类型 var</h3><p>两者看起来都省了“普通写死变量”的麻烦，但用途完全不同：<code>const</code> 表达<strong>编译期就锁定、全程不可修改的业务常数</strong>；<code>var</code> 只是让编译器按右侧表达式<strong>帮你少写一遍类型名</strong>。</p><pre><code>const double Pi = 3.14159; // 常量，惯例用 PascalCase 首字母大写\n// Pi = 3;                 // ❌ 编译错误：常量不能被修改\n\nvar name = "小明";         // 编译器确定为 string\nvar age = 18;              // 编译器确定为 int\n// age = "十八";           // ❌ 编译错误：var 依然是强类型！</code></pre><div class="lesson-callout warn"><span class="callout-title">两条使用红线</span><ul><li><code>const</code> 必须在声明时赋予编译期常量，不能用用户输入或运行期函数赋值。</li><li><code>var</code> 必须在同一行初始化（写成 <code>var x;</code> 会报错），且初始化后类型不可再变。</li></ul></div><h3>任务</h3><p>定义常量 <code>HoursPerDay = 24</code>，计算 7 天共有多少小时，输出 <strong>168</strong></p>`,
                    starterCode:`using System;\n\nclass Program\n{\n    static void Main()\n    {\n        // 定义常量并计算\n    }\n}`,
                    expectedOutput:'168',
                    hint:'用 const int HoursPerDay = 24; 声明常量，再用 HoursPerDay * 7 计算结果并输出。',
                    answer:`using System;\n\nclass Program\n{\n    static void Main()\n    {\n        const int HoursPerDay = 24;\n        Console.WriteLine(HoursPerDay * 7);\n    }\n}`
                }
            ]},
            { id:3, title:'第 3 章：运算符', desc:'算术、比较、逻辑运算', lessons: [
                {
                    id:'c3l1',
                    title:'算术运算',
                    content:`<h3>算术运算与整数除法</h3><p>C# 支持四则运算 <code>+ - * /</code>、取余 <code>%</code> 以及快捷更新写法（<code>+=</code>、<code>-=</code>、<code>i++</code>）。但最容易让初学者算错的一点，是<strong>两个整数相除的行为</strong>。</p><pre><code>int a = 10, b = 3;\nConsole.WriteLine(a + b);        // 13\nConsole.WriteLine(a / b);        // 3  （两个 int 相除，只保留整数商）\nConsole.WriteLine(a % b);        // 1  （10 除以 3 的余数）\nConsole.WriteLine((double)a / b);// 3.333...（有一边转成 double 才会得小数）</code></pre><div class="lesson-callout warn"><span class="callout-title">整数除法陷阱</span><p>写 <code>double avg = 10 / 4;</code> 得到的是 <code>2</code> 而不是 <code>2.5</code>——因为右边的 <code>10 / 4</code> 先按整数算出 <code>2</code>，才存进 <code>avg</code>。至少把一侧写成 <code>10.0</code> 或 <code>(double)a</code> 才能保留小数。</p></div><h3>任务</h3><p>计算 100 除以 7 的<strong>商</strong>和<strong>余数</strong>：</p><pre><code>商：14\n余数：2</code></pre>`,
                    starterCode:`using System;\n\nclass Program\n{\n    static void Main()\n    {\n        int a = 100, b = 7;\n        // 计算\n    }\n}`,
                    expectedOutput:'商：14\n余数：2',
                    hint:'直接用 a / b 得到整数商，用 a % b 得到余数，再用 $"..." 分别输出两行。',
                    answer:`using System;\n\nclass Program\n{\n    static void Main()\n    {\n        int a = 100, b = 7;\n        Console.WriteLine($"商：{a / b}");\n        Console.WriteLine($"余数：{a % b}");\n    }\n}`
                },
                {
                    id:'c3l2',
                    title:'比较与逻辑运算',
                    content:`<h3>比较与布尔逻辑组合</h3><p>比较运算符把数值比较转换成 <code>bool</code>（<code>true</code> / <code>false</code>），逻辑运算符再把多个条件组合起来做复杂判断。</p><pre><code>int age = 20;\nbool isAdult = age &gt;= 18;            // True\nbool hasTicket = false;\nbool canEnter = isAdult &amp;&amp; hasTicket;// False（必须同时为真）\nConsole.WriteLine(!hasTicket);       // True（取反）</code></pre><table class="lesson-table"><thead><tr><th>运算符</th><th>含义</th><th>短路特性说明</th></tr></thead><tbody><tr><td><code>==</code> 与 <code>!=</code></td><td>等于 / 不等于</td><td>注意：<code>=</code> 是赋值，判断相等一定要写两个等号 <code>==</code></td></tr><tr><td><code>&amp;&amp;</code>（逻辑与）</td><td>两边都真才真</td><td>左边为 <code>false</code> 时直接返回 <code>false</code>，不再算右边</td></tr><tr><td><code>||</code>（逻辑或）</td><td>有一边真就真</td><td>左边为 <code>true</code> 时直接返回 <code>true</code>，常用于防御空值检查</td></tr><tr><td><code>!</code>（逻辑非）</td><td>真假反转</td><td><code>!true</code> 为 <code>false</code></td></tr></tbody></table><div class="lesson-callout warn"><span class="callout-title">两处常见误区</span><p>1. C# 不能写成数学连等 <code>60 &lt;= score &lt; 100</code>，必须拆成 <code>score &gt;= 60 &amp;&amp; score &lt; 100</code>。<br>2. <code>Console.WriteLine(bool值)</code> 在 C# 中会输出首字母大写的 <code>True</code> 或 <code>False</code>。</p></div><h3>任务</h3><p>判断 score=85 是否"<strong>既及格（≥60）又不是满分（&lt;100）</strong>"，输出 <strong>True</strong></p><p>保留起始代码中的示例值。判题时会换值验证。</p>`,
                    starterCode:`using System;\n\nclass Program\n{\n    static void Main()\n    {\n        int score = 85;\n        // 写判断\n    }\n}`,
                    expectedOutput:'True',
                    hint:'拆成两个条件 score >= 60 和 score < 100，用 && 连接并直接打印结果。',
                    answer:`using System;\n\nclass Program\n{\n    static void Main()\n    {\n        int score = 85;\n        Console.WriteLine(score >= 60 && score < 100);\n    }\n}`
                }
            ]}
        ]
    },
    // ============ 阶段 2：控制流 ============
    {
        stage: '控制流', stageDesc: '让程序学会判断和重复',
        chapters: [
            { id:4, title:'第 4 章：条件判断', desc:'if / else / switch', lessons: [
                {
                    id:'c4l1',
                    title:'if-else 判断',
                    content:`<h3>多分支选择的互斥顺序</h3><p><code>if / else if / else</code> 会按从上到下的顺序逐个检查条件；只要命中第一个为 <code>true</code> 的分支，执行完就会立刻跳过后面所有分支。</p><pre><code>int score = 85;\nif (score &gt;= 90)\n    Console.WriteLine("优秀");\nelse if (score &gt;= 60)\n    Console.WriteLine("及格"); // 上面没命中，这里说明已满足 &lt; 90 且 &gt;= 60\nelse\n    Console.WriteLine("不及格");</code></pre><div class="lesson-callout warn"><span class="callout-title">边界值与花括号</span><ul><li><strong>注意分支顺序：</strong>如果把大范围条件（如 <code>temp &lt; 25</code>）写在前面，<code>temp &lt; 10</code> 就会永远走不到！</li><li><strong>多行语句要加 <code>{}</code>：</strong>省略花括号时，<code>if</code> 只管紧跟的那一条语句；只要分支超过一行，务必套上花括号。</li></ul></div><h3>任务</h3><p>用 <code>if</code> 根据温度输出穿衣建议。起始值 <code>18</code> 应输出 <strong>穿长袖</strong>。</p><ul><li>低于 10 度，穿棉衣</li><li>达到 10 度、低于 25 度，穿长袖</li><li>达到 25 度，穿短袖</li></ul><p>保留起始代码中的示例值。判题时会换值验证。</p>`,
                    starterCode:`using System;\n\nclass Program\n{\n    static void Main()\n    {\n        int temp = 18;\n        // 写判断\n    }\n}`,
                    expectedOutput:'穿长袖',
                    hint:'从小到大判断：先写 temp < 10，再写 else if (temp < 25)（重点看清边界 10 和 25 是否包含在区间内），最后是 else。',
                    answer:`using System;\n\nclass Program\n{\n    static void Main()\n    {\n        int temp = 18;\n        if (temp < 10)\n            Console.WriteLine("穿棉衣");\n        else if (temp < 25)\n            Console.WriteLine("穿长袖");\n        else\n            Console.WriteLine("穿短袖");\n    }\n}`
                },
                {
                    id:'c4l2',
                    title:'switch 多分支',
                    content:`<h3>switch：固定值精准分发</h3><p>当判断围绕同一个变量的几个<strong>离散值</strong>展开时，<code>switch</code> 比一长串 <code>else if (x == ...)</code> 更一目了然。</p><pre><code>int day = 3;\nswitch (day)\n{\n    case 1: Console.WriteLine("周一"); break;\n    case 2: Console.WriteLine("周二"); break;\n    case 3: Console.WriteLine("周三"); break;\n    default: Console.WriteLine("其他"); break;\n}</code></pre><div class="lesson-callout tip"><span class="callout-title">C# switch 的安全规定</span><p>与 C/C++ 不同，C# <strong>不允许非空 case 自动穿透到下一个 case</strong>——每个写有代码体的分支末尾都必须用 <code>break</code> 或 <code>return</code> 显式离开（只有多个空 <code>case</code> 叠在一起共享同一段代码才例外）。养成加 <code>default</code> 分支兜底的习惯也很重要。</p></div><h3>任务</h3><p>用 <code>switch</code> 将 <code>+</code>、<code>-</code>、<code>*</code>、<code>/</code> 映射为加法、减法、乘法、除法。起始值 <code>"*"</code> 应输出 <strong>乘法</strong>。</p><p>保留起始代码中的示例值。判题时会换值验证。</p>`,
                    starterCode:`using System;\n\nclass Program\n{\n    static void Main()\n    {\n        string op = "*";\n        // switch\n    }\n}`,
                    expectedOutput:'乘法',
                    hint:'为 "+"、"-"、"*"、"/" 各写一个 case 分支，别忘了每个分支末尾加 break;。',
                    answer:`using System;\n\nclass Program\n{\n    static void Main()\n    {\n        string op = "*";\n        switch (op)\n        {\n            case "+": Console.WriteLine("加法"); break;\n            case "-": Console.WriteLine("减法"); break;\n            case "*": Console.WriteLine("乘法"); break;\n            case "/": Console.WriteLine("除法"); break;\n        }\n    }\n}`
                },
                {
                    id:'c4l3',
                    title:'三元运算符',
                    content:`<h3>三元运算符：有返回值的二选一</h3><p>三元运算符 <code>条件 ? 真值 : 假值</code> 本质上是一个<strong>表达式</strong>，直接算成一个值（不像 <code>if-else</code> 是控制语句），最适合用于变量赋值、参数传入或 <code>return</code>。</p><pre><code>int age = 20;\nstring label = age &gt;= 18 ? "成年" : "未成年";\nConsole.WriteLine($"年龄 {age}：{label}");</code></pre><div class="lesson-callout warn"><span class="callout-title">负数取余的隐藏坑</span><ul><li><strong>判断奇偶优先写 <code>num % 2 == 0</code>：</strong>在 C# 中 <code>-3 % 2</code> 的结果是 <code>-1</code> 而不是 <code>1</code>！如果写成 <code>num % 2 == 1 ? "奇数" : "偶数"</code>，负奇数就会被误判成偶数。</li><li><strong>类型必须匹配：</strong>冒号两边的值需要能统一成同一类型，简单场景用三元，多层嵌套仍建议改回 <code>if-else</code>。</li></ul></div><h3>任务</h3><p>用三元运算符判断整数的奇偶。能被 2 整除的是偶数。起始值 <code>7</code> 应输出 <strong>奇数</strong>。</p><p>保留起始代码中的示例值。判题时会换值验证。</p>`,
                    starterCode:`using System;\n\nclass Program\n{\n    static void Main()\n    {\n        int num = 7;\n        // 三元\n    }\n}`,
                    expectedOutput:'奇数',
                    hint:'用 num % 2 == 0 判断是否为偶数（这样可以同时兼容正数、0 和负数），搭配 ? "偶数" : "奇数"。',
                    answer:`using System;\n\nclass Program\n{\n    static void Main()\n    {\n        int num = 7;\n        Console.WriteLine(num % 2 == 0 ? "偶数" : "奇数");\n    }\n}`
                }
            ]},
            { id:5, title:'第 5 章：循环', desc:'for / while / foreach', lessons: [
                {
                    id:'c5l1',
                    title:'for 循环',
                    content:`<h3>for 循环：精确控制次数与步长</h3><p><code>for</code> 把<strong>初始化、继续条件、步进更新</strong>集中在圆括号里，一眼就能看出“从几开始、到几结束、每次走几步”。</p><pre><code>for (int i = 1; i &lt;= 5; i++)\n{\n    Console.WriteLine(i); // 依次输出 1 2 3 4 5\n}</code></pre><table class="lesson-table"><thead><tr><th>部分</th><th>示例</th><th>何时执行</th></tr></thead><tbody><tr><td>1. 初始化</td><td><code>int i = 1</code></td><td>进入循环前只执行一次（<code>i</code> 只在循环内有效）</td></tr><tr><td>2. 条件检查</td><td><code>i &lt;= 5</code></td><td>每轮开始前检查；为 <code>false</code> 时立刻结束循环</td></tr><tr><td>3. 步进更新</td><td><code>i++</code> / <code>i += 2</code></td><td>每轮循环体执行完毕后触发，再去复查条件</td></tr></tbody></table><div class="lesson-callout warn"><span class="callout-title">差一错误（Off-by-One）</span><p>写 <code>i &lt; 10</code> 只会运行到 9；要包含 10 本身必须写成 <code>i &lt;= 10</code>。每次拿不定主意时，手动代入首项和末项数一遍最稳妥。</p></div><h3>任务</h3><p>用 <code>for</code> 输出 1 到 10 每个数的平方，每行一项。下面只列出首两行与最后一行。</p><pre><code>1 的平方是 1\n2 的平方是 4\n…\n10 的平方是 100</code></pre>`,
                    starterCode:`using System;\n\nclass Program\n{\n    static void Main()\n    {\n        // 写循环\n    }\n}`,
                    expectedOutput:'1 的平方是 1\n2 的平方是 4\n3 的平方是 9\n4 的平方是 16\n5 的平方是 25\n6 的平方是 36\n7 的平方是 49\n8 的平方是 64\n9 的平方是 81\n10 的平方是 100',
                    hint:'循环范围从 int i = 1 到 i <= 10，每轮用字符串插值输出 $"{i} 的平方是 {i * i}"。',
                    answer:`using System;\n\nclass Program\n{\n    static void Main()\n    {\n        for (int i = 1; i <= 10; i++)\n        {\n            Console.WriteLine($"{i} 的平方是 {i * i}");\n        }\n    }\n}`
                },
                {
                    id:'c5l2',
                    title:'while 循环',
                    content:`<h3>while 循环：按条件持续运转</h3><p>不知道精确要跑多少次、只关心“满足什么状态就继续”时，用 <code>while</code> 最自然。</p><pre><code>int n = 1;\nwhile (n &lt;= 100)\n{\n    Console.WriteLine(n);\n    n *= 2;  // 推进状态：让条件最终走向 false\n}\n// 依次输出 1 2 4 8 16 32 64</code></pre><table class="lesson-table"><thead><tr><th>循环风格</th><th>更适合的场景</th></tr></thead><tbody><tr><td><code>for</code></td><td>遍历固定区间（1..N）、按数组下标访问</td></tr><tr><td><code>while</code></td><td>状态持续变化（例如不断除以 2、直到读取到有效输入为止）</td></tr></tbody></table><div class="lesson-callout warn"><span class="callout-title">死循环检查清单</span><p>写完 <code>while</code> 前先确认两件事：<strong>累加器设好初始值了吗</strong>（求和从 <code>0</code> 开始，连乘从 <code>1</code> 开始），以及<strong>循环体内是否每次都推进了条件变量</strong>（例如别忘了写 <code>i++</code>）。</p></div><h3>任务</h3><p>用 while 求 1 加到 100 的和，输出 <strong>5050</strong></p>`,
                    starterCode:`using System;\n\nclass Program\n{\n    static void Main()\n    {\n        // while 累加\n    }\n}`,
                    expectedOutput:'5050',
                    hint:'准备 sum = 0 和 i = 1，在 while (i <= 100) 内累加 sum += i 并更新 i++，最后在循环外输出 sum。',
                    answer:`using System;\n\nclass Program\n{\n    static void Main()\n    {\n        int sum = 0, i = 1;\n        while (i <= 100)\n        {\n            sum += i;\n            i++;\n        }\n        Console.WriteLine(sum);\n    }\n}`
                },
                {
                    id:'c5l3',
                    title:'嵌套循环',
                    content:`<h3>嵌套循环：行与列的配合</h3><p>外层每走 <strong>1 步</strong>，内层就会<strong>从头到尾跑完一轮</strong>。外层控制“第几行”，内层控制“这一行打多少列”。</p><pre><code>for (int i = 1; i &lt;= 3; i++)       // 外层控制行号：1, 2, 3\n{\n    for (int j = 1; j &lt;= 3; j++)   // 内层控制当前行的列数\n    {\n        Console.Write($"{i}*{j}={i*j} ");\n    }\n    Console.WriteLine();           // 这一行打完了再换行\n}</code></pre><table class="lesson-table"><thead><tr><th>外层 <code>i</code></th><th>内层 <code>j &lt;= i</code> 的范围</th><th>输出项数</th></tr></thead><tbody><tr><td><code>i = 1</code></td><td><code>j = 1</code></td><td>1 项</td></tr><tr><td><code>i = 2</code></td><td><code>j = 1, 2</code></td><td>2 项</td></tr><tr><td><code>i = 3</code></td><td><code>j = 1, 2, 3</code></td><td>3 项</td></tr></tbody></table><div class="lesson-callout tip"><span class="callout-title">行末不留多余空格</span><p>同一行用 <code>Console.Write</code> 拼接，只在 <code>if (j &lt; i) Console.Write(" ");</code> 时补分隔空格，这样每行末尾干净利落，判题最不容易踩空字符误差。</p></div><h3>任务</h3><p>输出九九乘法表<strong>前 3 行</strong>：</p><pre><code>1*1=1\n2*1=2 2*2=4\n3*1=3 3*2=6 3*3=9</code></pre>`,
                    starterCode:`using System;\n\nclass Program\n{\n    static void Main()\n    {\n        // 嵌套循环\n    }\n}`,
                    expectedOutput:'1*1=1\n2*1=2 2*2=4\n3*1=3 3*2=6 3*3=9',
                    hint:'外层 i 从 1 到 3，内层 j 从 1 到 i。仅在 j < i 时输出项间空格，内层结束调用 Console.WriteLine() 换行。',
                    answer:`using System;\n\nclass Program\n{\n    static void Main()\n    {\n        for (int i = 1; i <= 3; i++)\n        {\n            for (int j = 1; j <= i; j++)\n            {\n                Console.Write($"{i}*{j}={i*j}");\n                if (j < i) Console.Write(" ");\n            }\n            Console.WriteLine();\n        }\n    }\n}`
                },
                {
                    id:'c5l4',
                    title:'break 与 continue',
                    content:`<h3>提前结束与跳过本轮</h3><p>循环不一定要每次都跑完。需要“找到目标立刻收工”或“过滤掉不符合的数据”时，可以用两个关键字控制流向。</p><pre><code>for (int i = 1; i &lt;= 10; i++)\n{\n    if (i == 5) break;        // 遇到 5 立刻终止整个循环\n    if (i % 2 == 0) continue; // 跳过偶数，不执行下方输出\n    Console.WriteLine(i);     // 只会输出 1 和 3\n}</code></pre><table class="lesson-table"><thead><tr><th>关键字</th><th>作用范围</th><th>典型用途</th></tr></thead><tbody><tr><td><code>break</code></td><td>跳出<strong>所在的那一层循环</strong></td><td>找到了目标结果、遇到停止信号</td></tr><tr><td><code>continue</code></td><td>跳过本轮剩余代码，直接去下一轮</td><td>过滤空数据、跳过非法项</td></tr></tbody></table><div class="lesson-callout warn"><span class="callout-title">语句顺序决定结果</span><p>若要遇到 15 时“停下来且不输出 15”，必须把 <code>if (i == 15) break;</code> 写在 <code>Console.WriteLine</code> <strong>之前</strong>。顺序写反就会多输出一个 15。</p></div><h3>任务</h3><p>遍历 1 到 20，遇到 15 就用 <code>break</code> 停下来。停下之前，逐行输出遇到的 3 的倍数。</p><pre><code>3\n6\n9\n12</code></pre>`,
                    starterCode:`using System;\n\nclass Program\n{\n    static void Main()\n    {\n        // 循环 + break\n    }\n}`,
                    expectedOutput:'3\n6\n9\n12',
                    hint:'先判断 if (i == 15) break;，再判断 i % 3 == 0 并输出。这样 15 不会误输出。',
                    answer:`using System;\n\nclass Program\n{\n    static void Main()\n    {\n        for (int i = 1; i <= 20; i++)\n        {\n            if (i == 15) break;\n            if (i % 3 == 0) Console.WriteLine(i);\n        }\n    }\n}`
                }
            ]}
        ]
    },
    // ============ 阶段 3：数据结构 ============
    {
        stage: '数据结构', stageDesc: '数组、字符串、集合',
        chapters: [
            { id:6, title:'第 6 章：数组', desc:'一次存储多个数据', lessons: [
                {
                    id:'c6l1',
                    title:'数组基础',
                    content:`<h3>数组：连续存一组同类型数据</h3><p>数组一旦创建，长度固定，通过从 <code>0</code> 开始的下标在常数时间内直接读取任意位置的元素。</p><pre><code>int[] nums = { 10, 20, 30, 40 };\nConsole.WriteLine(nums[0]);      // 10（第 1 个）\nConsole.WriteLine(nums.Length);  // 4（元素总个数）\n\nforeach (int n in nums)          // 只读遍历推荐用 foreach，不用操心下标\n{\n    Console.WriteLine(n);\n}</code></pre><div class="lesson-callout warn"><span class="callout-title">下标越界红线</span><ul><li>长度为 4 的数组有效下标只有 <code>0, 1, 2, 3</code>；访问 <code>nums[4]</code> 会直接触发 <code>IndexOutOfRangeException</code>。</li><li>只读取全部元素时优先用 <code>foreach</code>；只有需要修改元素值或需要知道当前是第几个位置时才用 <code>for</code> 下标遍历。</li></ul></div><h3>任务</h3><p>给定数组 { 5, 12, 8, 21, 3 }，输出所有元素之和 <strong>49</strong></p><p>保留起始数组的内容。判题时会换一组数据，长度也可能变化。</p>`,
                    starterCode:`using System;\n\nclass Program\n{\n    static void Main()\n    {\n        int[] nums = { 5, 12, 8, 21, 3 };\n        int sum = 0;\n        // 累加\n        Console.WriteLine(sum);\n    }\n}`,
                    expectedOutput:'49',
                    hint:'用 foreach (int n in nums) 逐个取出元素并累加进 sum，保留原 nums 声明不要改数值。',
                    answer:`using System;\n\nclass Program\n{\n    static void Main()\n    {\n        int[] nums = { 5, 12, 8, 21, 3 };\n        int sum = 0;\n        foreach (int n in nums) sum += n;\n        Console.WriteLine(sum);\n    }\n}`
                },
                {
                    id:'c6l2',
                    title:'遍历查找最大值',
                    content:`<h3>擂台法找最大值</h3><p>典型做法是先请数组里的<strong>第一位成员上台当擂主</strong>（<code>max = nums[0]</code>），然后让后续每位元素逐一挑战，谁更大谁就坐上擂主之位。</p><pre><code>int[] nums = { 3, 9, 2, 7 };\nint max = nums[0];           // 用第一个真实元素初始化，不要随便写 0！\nforeach (int n in nums)\n{\n    if (n &gt; max) max = n;    // 遇到更大的就更新\n}\nConsole.WriteLine(max);      // 9</code></pre><div class="lesson-callout warn"><span class="callout-title">经典坑：全负数数组</span><p>如果图省事写成 <code>int max = 0;</code>，一旦遇到 <code>{ -18, -42, -2 }</code>，所有元素都比 <code>0</code> 小，最终会错误输出 <code>0</code>。永远从 <code>nums[0]</code>（或极小初值）起手，判题会自动拿全负数数组验证！</p></div><h3>任务</h3><p>找出数组 { 12, 45, 7, 89, 23, 56 } 的最大值，输出 <strong>89</strong></p><p>保留起始数组的内容。判题时会换一组数据，长度也可能变化。</p>`,
                    starterCode:`using System;\n\nclass Program\n{\n    static void Main()\n    {\n        int[] nums = { 12, 45, 7, 89, 23, 56 };\n        // 找最大\n    }\n}`,
                    expectedOutput:'89',
                    hint:'令 int max = nums[0]; 再遍历数组，遇到 n > max 时更新 max。',
                    answer:`using System;\n\nclass Program\n{\n    static void Main()\n    {\n        int[] nums = { 12, 45, 7, 89, 23, 56 };\n        int max = nums[0];\n        foreach (int n in nums)\n            if (n > max) max = n;\n        Console.WriteLine(max);\n    }\n}`
                },
                {
                    id:'c6l3',
                    title:'数组反转',
                    content:`<h3>倒序遍历与分隔符控制</h3><p>如果只是倒序输出而不需要改动原数组，只要让下标从最后一个位置 <code>nums.Length - 1</code> 一步步减到 <code>0</code> 即可（若要原地翻转数组则可调用 <code>Array.Reverse(nums)</code>）。</p><pre><code>int[] nums = { 1, 2, 3, 4, 5 };\nfor (int i = nums.Length - 1; i &gt;= 0; i--)\n{\n    Console.Write(nums[i]);\n    if (i &gt; 0) Console.Write(" "); // 不是最后一个才补空格\n}</code></pre><div class="lesson-callout warn"><span class="callout-title">两个高频小错误</span><ul><li><strong>漏掉首元素或越界：</strong>起点必须是 <code>nums.Length - 1</code>（直接用 <code>Length</code> 会越界），条件必须是 <code>i &gt;= 0</code>（写 <code>i &gt; 0</code> 会漏掉 <code>nums[0]</code>）。</li><li><strong>边界单元素数组：</strong>当数组只有 1 个元素时，<code>i == 0</code>，不会输出多余空格。</li></ul></div><h3>任务</h3><p>把数组 { 1, 2, 3, 4, 5 } 反转后输出（空格分隔）：</p><pre><code>5 4 3 2 1</code></pre><p>保留起始数组的内容。判题时会换一组数据，长度也可能变化。</p>`,
                    starterCode:`using System;\n\nclass Program\n{\n    static void Main()\n    {\n        int[] nums = { 1, 2, 3, 4, 5 };\n        // 反转并输出\n    }\n}`,
                    expectedOutput:'5 4 3 2 1',
                    hint:'for (int i = nums.Length - 1; i >= 0; i--)，打印 nums[i]，并在 i > 0 时补一个空格。',
                    answer:`using System;\n\nclass Program\n{\n    static void Main()\n    {\n        int[] nums = { 1, 2, 3, 4, 5 };
        for (int i = nums.Length - 1; i >= 0; i--)
        {
            Console.Write(nums[i]);
            if (i > 0) Console.Write(" ");
        }
    }
}`
                }
            ]},
            { id:7, title:'第 7 章：字符串', desc:'文本处理的利器', lessons: [
                {
                    id:'c7l1',
                    title:'字符串常用属性',
                    content:`<h3>字符串的属性与索引</h3><p>可以把 <code>string</code> 理解成一段只读的字符序列：<code>.Length</code> 告诉你它有几个字符，<code>s[0]</code> 能按位置取单个 <code>char</code>。</p><pre><code>string s = "Hello";\nConsole.WriteLine(s.Length);       // 5（属性，不写括号）\nConsole.WriteLine(s[0]);           // 'H'\nConsole.WriteLine($"{s} World");   // Hello World</code></pre><div class="lesson-callout tip"><span class="callout-title">属性 vs 方法 · 只读性</span><ul><li><strong>属性不加括号：</strong>写 <code>s.Length</code>，写成 <code>s.Length()</code> 会报错。</li><li><strong>字符串不可变（Immutable）：</strong>创建后不能写成 <code>s[0] = 'h';</code> 原地改某个字符；每次修改实际都会生成一个新字符串。判空推荐用 <code>string.IsNullOrWhiteSpace(s)</code>。</li></ul></div><h3>任务</h3><p>给定 str="Programming"，输出它的长度 <strong>11</strong></p>`,
                    starterCode:`using System;\n\nclass Program\n{\n    static void Main()\n    {\n        string str = "Programming";\n        // 输出长度\n    }\n}`,
                    expectedOutput:'11',
                    hint:'直接读取 str.Length 属性并输出（注意 Length 后面没有括号）。',
                    answer:`using System;\n\nclass Program\n{\n    static void Main()\n    {\n        string str = "Programming";\n        Console.WriteLine(str.Length);\n    }\n}`
                },
                {
                    id:'c7l2',
                    title:'字符串方法',
                    content:`<h3>常用字符串处理方法</h3><p>几乎所有字符串方法都会<strong>返回一个新的处理后字符串</strong>，多个操作可以直接用点号链式串起来。</p><pre><code>string s = "Red Apple";\nConsole.WriteLine(s.ToUpper());              // "RED APPLE"\nConsole.WriteLine(s.ToLower());              // "red apple"\nConsole.WriteLine(s.Replace("Apple", "Pear")); // "Red Pear"\nConsole.WriteLine(s.Substring(0, 3));        // "Red"\nConsole.WriteLine(s.Contains("Apple"));      // True</code></pre><table class="lesson-table"><thead><tr><th>方法</th><th>作用</th><th>示例 / 细节</th></tr></thead><tbody><tr><td><code>ToUpper()</code> / <code>ToLower()</code></td><td>统一大小写</td><td>常用于忽略大小写的文本清洗</td></tr><tr><td><code>Replace(old, new)</code></td><td>替换所有匹配子串</td><td>区分大小写，所以先转大写再替换很常见</td></tr><tr><td><code>Trim()</code></td><td>去掉首尾空白</td><td>清洗用户输入时的必备步骤</td></tr><tr><td><code>Contains()</code> / <code>StartsWith()</code></td><td>返回 <code>bool</code> 判断包含或前缀</td><td>还有 <code>EndsWith()</code>、<code>IndexOf()</code></td></tr></tbody></table><div class="lesson-callout warn"><span class="callout-title">高频陷阱：忘记接收返回值</span><p>因为字符串不可变，只写一句 <code>s.ToUpper();</code> 是白写的——原变量 <code>s</code> 丝毫不会变，必须写 <code>s = s.ToUpper();</code> 或直接链式接着写。</p></div><h3>任务</h3><p>把 "Hello World" 先转大写，再替换 "WORLD" 为 "C#"，输出 <strong>HELLO C#</strong></p><p>保留起始代码中的示例值。判题时会换值验证。</p>`,
                    starterCode:`using System;\n\nclass Program\n{\n    static void Main()\n    {\n        string s = "Hello World";\n        // 转换\n    }\n}`,
                    expectedOutput:'HELLO C#',
                    hint:'把 s.ToUpper() 返回的新字符串接着链式调用 .Replace("WORLD", "C#")，并输出返回值。',
                    answer:`using System;\n\nclass Program\n{\n    static void Main()\n    {\n        string s = "Hello World";\n        string result = s.ToUpper().Replace("WORLD", "C#");\n        Console.WriteLine(result);\n    }\n}`
                },
                {
                    id:'c7l3',
                    title:'字符串分割与拼接',
                    content:`<h3>Split 拆散，Join 组装</h3><p>处理 CSV 行、标签列表或命令行参数时，常先按分隔符把文本切分成字符串数组，清洗或筛选后，再按新的分隔符拼回去。</p><pre><code>// 1. Split：字符串 → 字符串数组\nstring csv = "苹果,香蕉,橘子";\nstring[] fruits = csv.Split(',');      // 单引号 char 或双引号 string 都可\n\n// 2. Join：分隔符 + 数组 → 新字符串\nstring joined = string.Join(" | ", fruits);\nConsole.WriteLine(joined);             // 苹果 | 香蕉 | 橘子</code></pre><div class="lesson-callout tip"><span class="callout-title">参数顺序别记反</span><p><code>string.Join(分隔符, 数组)</code> 中<strong>分隔符永远排在第一个参数</strong>。另外 <code>Join</code> 会自动只在元素之间插入分隔符，天然不会出现末尾多一个符号的问题。</p></div><h3>任务</h3><p>把 "a-b-c" 用 Split 按 <code>-</code> 拆开，再用 Join 用 <code>+</code> 拼回，输出 <strong>a+b+c</strong></p>`,
                    starterCode:`using System;\n\nclass Program\n{\n    static void Main()\n    {\n        string s = "a-b-c";\n        // 分割再拼接\n    }\n}`,
                    expectedOutput:'a+b+c',
                    hint:'先 string[] arr = s.Split(\'-\'); 再用 string.Join("+", arr) 拼回去并输出。',
                    answer:`using System;\n\nclass Program\n{\n    static void Main()\n    {\n        string s = "a-b-c";\n        string[] arr = s.Split('-');\n        string result = string.Join("+", arr);\n        Console.WriteLine(result);\n    }\n}`
                }
            ]}
        ]
    },
    // ============ 阶段 4：方法与面向对象 ============
    {
        stage: '方法与面向对象', stageDesc: '迈向真正的工程化编程',
        chapters: [
            { id:8, title:'第 8 章：方法', desc:'把代码组织成可复用的块', lessons: [
                {
                    id:'c8l1',
                    title:'定义与调用方法',
                    content:`<h3>把重复逻辑封装成方法</h3><p>方法是一段带名字、可传参、可复用的代码块。拆出方法后，主流程更清晰，也能让独立的功能单独接受测试验证。</p><pre><code>// 在 Program 类中、Main 方法外定义方法\nstatic int Add(int a, int b)\n{\n    return a + b;\n}\n\n// 在 Main 中传入参数调用，并接住返回值\nint result = Add(3, 5); // 8</code></pre><table class="lesson-table"><thead><tr><th>方法头部分</th><th>示例</th><th>含义说明</th></tr></thead><tbody><tr><td><code>static</code></td><td><code>static int ...</code></td><td>属于类本身，可直接从同样是 <code>static</code> 的 <code>Main</code> 调用</td></tr><tr><td>返回类型</td><td><code>int</code> / <code>void</code></td><td>有结果就写返回类型并配 <code>return</code>；只做事不返回值写 <code>void</code></td></tr><tr><td>方法名与参数</td><td><code>Add(int a, int b)</code></td><td>参数类型和顺序决定调用方怎么传值</td></tr></tbody></table><div class="lesson-callout tip"><span class="callout-title">返回值 vs 直接打印</span><p>如果方法只是自己写死 <code>Console.WriteLine(a * b);</code> 而返回类型写了 <code>int</code>，编译就会报错——既然声明了返回 <code>int</code>，就用 <code>return</code> 把结果交给调用方去打印或继续计算。</p></div><h3>任务</h3><p>定义 <code>static int Multiply(int a, int b)</code>，返回两个参数的乘积。<code>Multiply(6, 7)</code> 应输出 <strong>42</strong>。</p>`,
                    starterCode:`using System;\n\nclass Program\n{\n    static void Main()\n    {\n        Console.WriteLine(Multiply(6, 7));\n    }\n    // 定义 Multiply\n}`,
                    expectedOutput:'42',
                    hint:'在 Main 下方写 static int Multiply(int a, int b)，方法体内 return a * b;。',
                    answer:`using System;\n\nclass Program\n{\n    static void Main()\n    {\n        Console.WriteLine(Multiply(6, 7));\n    }\n    static int Multiply(int a, int b)\n    {\n        return a * b;\n    }\n}`
                },
                {
                    id:'c8l2',
                    title:'方法重载',
                    content:`<h3>方法重载：同一个名字适配多种参数</h3><p>在同一个类里，只要<strong>参数个数或参数类型不同</strong>，就可以写多个同名方法，编译器会在调用点按传入实参的类型自动挑选最匹配的版本。</p><pre><code>static int Add(int a, int b) { return a + b; }\nstatic double Add(double a, double b) { return a + b; }\n\nAdd(3, 5);     // 自动匹配 int 版 → 8\nAdd(1.5, 2.0); // 自动匹配 double 版 → 3.5</code></pre><div class="lesson-callout warn"><span class="callout-title">重载判定规则</span><ul><li><strong>返回值不算区分条件：</strong>只改返回类型、参数列表完全一样的两个同名方法无法编译。</li><li><strong>工程中的重载：</strong>其实你一直在用重载——<code>Console.WriteLine</code> 本身就有十几个重载版本，分别接收整数、小数、布尔、字符串甚至无参数。</li></ul></div><h3>任务</h3><p>写两个同名的 <code>Add</code>，一个接收两个 <code>int</code>，另一个接收两个 <code>double</code>。两个版本都返回参数的和。</p><pre><code>8\n3.5</code></pre>`,
                    starterCode:`using System;\n\nclass Program\n{\n    static void Main()\n    {\n        Console.WriteLine(Add(3, 5));\n        Console.WriteLine(Add(1.5, 2.0));\n    }\n    // 两个 Add\n}`,
                    expectedOutput:'8\n3.5',
                    hint:'两个方法名都叫 Add，分别把参数写为 (int a, int b) 和 (double a, double b)，各自返回 a + b。',
                    answer:`using System;\n\nclass Program\n{\n    static void Main()\n    {\n        Console.WriteLine(Add(3, 5));\n        Console.WriteLine(Add(1.5, 2.0));\n    }\n    static int Add(int a, int b) { return a + b; }\n    static double Add(double a, double b) { return a + b; }\n}`
                },
                {
                    id:'c8l3',
                    title:'递归',
                    content:`<h3>递归：把大问题拆成更小的同类问题</h3><p>方法在自己的方法体里调用自己，就是递归。想让递归正确收束并算对结果，必须同时满足两条铁律：</p><pre><code>static int Factorial(int n)\n{\n    if (n &lt;= 1) return 1;        // 1. 基准终止条件：小到能直接作答\n    return n * Factorial(n - 1); // 2. 向终止条件推进的递归步骤\n}\n// Factorial(4) → 4 * Factorial(3) → ... → 24</code></pre><table class="lesson-table"><thead><tr><th>以 <code>Fib(4)</code> 为例</th><th>展开过程</th></tr></thead><tbody><tr><td>第 1 步</td><td><code>Fib(4)</code> 需要先算出 <code>Fib(3) + Fib(2)</code></td></tr><tr><td>第 2 步</td><td><code>Fib(3)</code> 展开为 <code>Fib(2) + Fib(1)</code>；<code>Fib(2)</code> 直接返回 <code>1</code></td></tr><tr><td>收敛回传</td><td><code>1 + 1 = 2</code>（即 <code>Fib(3)</code>），再与 <code>Fib(2)</code> 相加得 <code>3</code></td></tr></tbody></table><div class="lesson-callout warn"><span class="callout-title">两处易错细节</span><p>写 <code>if (n &lt;= 2) return 1;</code> 比只写 <code>n == 1</code> 更安全，能同时兜住 <code>Fib(1)</code>、<code>Fib(2)</code> 以及意外传来的非正数，防止无限递归导致栈溢出（StackOverflow）。</p></div><h3>任务</h3><p>用递归实现 <code>static int Fib(int n)</code>。从第 1 项数起，前两项都是 1，之后每项是前两项之和。运行 <code>Fib(7)</code>，应输出 <strong>13</strong>。</p>`,
                    starterCode:`using System;\n\nclass Program\n{\n    static void Main()\n    {\n        Console.WriteLine(Fib(7));\n    }\n    // 递归 Fib\n}`,
                    expectedOutput:'13',
                    hint:'先写基准条件 if (n <= 2) return 1;，其余情况返回 Fib(n - 1) + Fib(n - 2)。',
                    answer:`using System;\n\nclass Program\n{\n    static void Main()\n    {\n        Console.WriteLine(Fib(7));\n    }\n    static int Fib(int n)\n    {\n        if (n <= 2) return 1;\n        return Fib(n - 1) + Fib(n - 2);\n    }\n}`
                }
            ]},
            { id:9, title:'第 9 章：类与对象', desc:'面向对象的核心', lessons: [
                {
                    id:'c9l1',
                    title:'创建第一个类',
                    content:`<h3>类是图纸，对象是按图纸造出来的实例</h3><p>类把“相关的字段（数据）”与“操作这些数据的方法（行为）”打包在一起。每执行一次 <code>new</code>，都会在内存里生成一份彼此独立的对象实例。</p><pre><code>class Dog\n{\n    public string Name;  // 字段：每个对象各自保存一份\n    public void Bark()   // 方法：类定义一次，每个对象按自身数据执行\n    {\n        Console.WriteLine($"{Name} 汪汪！");\n    }\n}\n\nDog d1 = new Dog(); d1.Name = "旺财"; d1.Bark();\nDog d2 = new Dog(); d2.Name = "来福"; d2.Bark();</code></pre><div class="lesson-callout tip"><span class="callout-title">成员访问与默认值</span><ul><li><code>public</code> 允许类外部访问这些字段和方法。</li><li>在类中声明但尚未赋值的字段会有默认值：<code>int</code> 为 <code>0</code>，<code>string</code> 为 <code>null</code>。</li></ul></div><h3>任务</h3><p>定义 <code>Student</code> 类，包含 <code>Name</code> 和 <code>Score</code> 字段。<code>Introduce()</code> 根据当前学生的数据输出一行。</p><pre><code>我叫小明，分数是90</code></pre>`,
                    starterCode:`using System;\n\nclass Program\n{\n    static void Main()\n    {\n        Student s = new Student();\n        s.Name = "小明";\n        s.Score = 90;\n        s.Introduce();\n    }\n}\n// 定义 Student 类`,
                    expectedOutput:'我叫小明，分数是90',
                    hint:'在 Program 类外定义 class Student，里面声明 public string Name;、public int Score; 和 public void Introduce()。',
                    answer:`using System;\n\nclass Program\n{\n    static void Main()\n    {\n        Student s = new Student();\n        s.Name = "小明";\n        s.Score = 90;\n        s.Introduce();\n    }\n}\nclass Student\n{\n    public string Name;\n    public int Score;\n    public void Introduce()\n    {\n        Console.WriteLine($"我叫{Name}，分数是{Score}");\n    }\n}`
                },
                {
                    id:'c9l2',
                    title:'构造函数',
                    content:`<h3>构造函数：在 new 的瞬间完成初始化</h3><p>如果先 <code>new</code> 对象再一行行给字段赋值，很容易漏掉必填数据。<strong>构造函数</strong>是与类完全同名、且没有任何返回类型声明（连 <code>void</code> 都不写）的特殊方法，在 <code>new 类名(实参)</code> 时自动触发。</p><pre><code>class Point\n{\n    public int X, Y;\n    public Point(int x, int y) // 与类名完全一致，无返回类型\n    {\n        X = x;\n        Y = y;\n    }\n}\n\nPoint p = new Point(3, 4);</code></pre><div class="lesson-callout warn"><span class="callout-title">写了带参构造后的变化</span><p>一旦你自己定义了带参数的构造函数，编译器就不再自动赠送无参的 <code>new Book()</code>——除非你显式再写一个无参构造。另外当参数名和字段名相同时，可以用 <code>this.Title = title;</code> 区分当前对象成员与参数。</p></div><h3>任务</h3><p>定义 <code>Book</code> 类。构造函数接收书名和价格，并保存到对象中。<code>Info()</code> 根据保存的值输出一行。</p><pre><code>《C#入门》售价 59 元</code></pre>`,
                    starterCode:`using System;\n\nclass Program\n{\n    static void Main()\n    {\n        Book b = new Book("C#入门", 59);\n        b.Info();\n    }\n}\n// Book 类`,
                    expectedOutput:'《C#入门》售价 59 元',
                    hint:'在 Book 类中添加 public Book(string title, int price) 保存两个字段，再实现 public void Info() 打印结果。',
                    answer:`using System;\n\nclass Program\n{\n    static void Main()\n    {\n        Book b = new Book("C#入门", 59);\n        b.Info();\n    }\n}\nclass Book\n{\n    public string Title;\n    public int Price;\n    public Book(string title, int price)\n    {\n        Title = title;\n        Price = price;\n    }\n    public void Info()\n    {\n        Console.WriteLine($"《{Title}》售价 {Price} 元");\n    }\n}`
                },
                {
                    id:'c9l3',
                    title:'属性与封装',
                    content:`<h3>封装：对外只读，受控修改</h3><p>如果把账户余额设为公开字段 <code>public int Balance;</code>，外部代码就能随意改写成 <code>acc.Balance = -999;</code>。工程中通过<strong>属性访问权限</strong>搭配<strong>业务校验方法</strong>保护对象的合法状态。</p><pre><code>class Counter\n{\n    public string Name { get; }             // 只在构造或初始化时赋值\n    public int Value { get; private set; }   // 外部可读，仅类内部能修改\n\n    public Counter(string name) { Name = name; }\n    public void Add(int step) { if (step &gt; 0) Value += step; }\n}</code></pre><table class="lesson-table"><thead><tr><th>属性写法</th><th>外部可读？</th><th>外部可改？</th><th>适用场景</th></tr></thead><tbody><tr><td><code>{ get; set; }</code></td><td>可以</td><td>可以</td><td>普通可自由修改的配置数据</td></tr><tr><td><code>{ get; private set; }</code></td><td>可以</td><td>不行（仅类内可改）</td><td>余额、库存、积分等状态值</td></tr><tr><td><code>{ get; }</code></td><td>可以</td><td>不行（仅构造函数内可改）</td><td>卡号、姓名等创建后不变的身份信息</td></tr></tbody></table><div class="lesson-callout tip"><span class="callout-title">返回值设计技巧</span><p>让 <code>Withdraw(int amount)</code> 返回 <code>bool</code>，调用方就能立刻知道“本次扣款是成功还是因余额不足/非法金额被拒绝”。</p></div><h3>任务</h3><p>定义 <code>BankAccount</code> 类，包含属性 <code>public string Owner { get; }</code> 和 <code>public int Balance { get; private set; }</code>，构造函数 <code>BankAccount(string owner, int initial)</code>。实现 <code>Deposit(int amount)</code>（仅当 <code>amount &gt; 0</code> 时增加余额）和 <code>bool Withdraw(int amount)</code>（仅当 <code>0 &lt; amount &lt;= Balance</code> 时扣款并返回 <code>true</code>，否则返回 <code>false</code>）。起始代码应输出：</p><pre><code>小明余额：110</code></pre>`,
                    starterCode:`using System;\n\nclass Program\n{\n    static void Main()\n    {\n        BankAccount acc = new BankAccount("小明", 100);\n        acc.Deposit(50);\n        acc.Deposit(-20);\n        acc.Withdraw(200);\n        acc.Withdraw(40);\n        Console.WriteLine($"{acc.Owner}余额：{acc.Balance}");\n    }\n}\n// 定义 BankAccount 类`,
                    expectedOutput:'小明余额：110',
                    hint:'用 { get; } 与 { get; private set; } 定义属性；Deposit 只放行正数，Withdraw 先判断 amount <= 0 || amount > Balance 返回 false。',
                    answer:`using System;\n\nclass Program\n{\n    static void Main()\n    {\n        BankAccount acc = new BankAccount("小明", 100);\n        acc.Deposit(50);\n        acc.Deposit(-20);\n        acc.Withdraw(200);\n        acc.Withdraw(40);\n        Console.WriteLine($"{acc.Owner}余额：{acc.Balance}");\n    }\n}\nclass BankAccount\n{\n    public string Owner { get; }\n    public int Balance { get; private set; }\n    public BankAccount(string owner, int initial)\n    {\n        Owner = owner;\n        Balance = initial;\n    }\n    public void Deposit(int amount)\n    {\n        if (amount > 0) Balance += amount;\n    }\n    public bool Withdraw(int amount)\n    {\n        if (amount <= 0 || amount > Balance) return false;\n        Balance -= amount;\n        return true;\n    }\n}`
                }
            ]}
        ]
    },
    // ============ 阶段 5：进阶特性 ============
    {
        stage: '进阶特性', stageDesc: '面向对象进阶与高级语法',
        chapters: [
            { id:10, title:'第 10 章：继承与多态', desc:'代码复用的精髓', lessons: [
                {
                    id:'c10l1',
                    title:'继承基础',
                    content:`<h3>继承：子类自动拥有父类的成员</h3><p>当多种类型共享同一批属性和行为时，可以把公共部分抽进父类，子类用 <code>: 父类</code> 继承并扩展专属功能。</p><pre><code>class Animal\n{\n    public string Name;\n    public void Eat() { Console.WriteLine($"{Name} 在进食"); }\n}\nclass Dog : Animal\n{\n    public void Bark() { Console.WriteLine($"{Name} 汪汪"); }\n}\n\nDog d = new Dog();\nd.Name = "旺财"; // 继承自 Animal\nd.Bark();</code></pre><table class="lesson-table"><thead><tr><th>访问修饰符</th><th>父类自己</th><th>子类（派生类）</th><th>无关外部类</th></tr></thead><tbody><tr><td><code>public</code></td><td>可访问</td><td>可访问</td><td>可访问</td></tr><tr><td><code>protected</code></td><td>可访问</td><td>可访问</td><td>不可访问</td></tr><tr><td><code>private</code></td><td>可访问</td><td>不可访问</td><td>不可访问</td></tr></tbody></table><div class="lesson-callout tip"><span class="callout-title">判断该不该用继承</span><p>C# 只支持<strong>单继承</strong>（一个类只能有一个直接父类）。使用前先问一句“子类 <strong>是一个（is-a）</strong> 父类吗？”——圆是一种形状、狗是一种动物，语义成立再用继承。</p></div><h3>任务</h3><p>定义 <code>Shape</code> 类的公开 <code>Name</code> 字段。让 <code>Circle</code> 继承它，新增 <code>Radius</code> 和 <code>Area()</code>，用 3.14 计算面积并输出名称和结果。半径为 2 时输出 <strong>圆形面积是 12.56</strong>。</p>`,
                    starterCode:`using System;\n\nclass Program\n{\n    static void Main()\n    {\n        Circle c = new Circle();\n        c.Name = "圆形";\n        c.Radius = 2;\n        c.Area();\n    }\n}\n// Shape 和 Circle 类`,
                    expectedOutput:'圆形面积是 12.56',
                    hint:'Shape 只声明 public string Name;；class Circle : Shape 中增加 public double Radius; 与计算 3.14 * Radius * Radius 的 Area()。',
                    answer:`using System;\n\nclass Program\n{\n    static void Main()\n    {\n        Circle c = new Circle();\n        c.Name = "圆形";\n        c.Radius = 2;\n        c.Area();\n    }\n}\nclass Shape\n{\n    public string Name;\n}\nclass Circle : Shape\n{\n    public double Radius;\n    public void Area()\n    {\n        Console.WriteLine($"{Name}面积是 {3.14 * Radius * Radius}");\n    }\n}`
                },
                {
                    id:'c10l2',
                    title:'virtual 与 override',
                    content:`<h3>多态：看对象的真实类型，而不是变量的壳</h3><p>当父类方法标记为 <code>virtual</code>，且子类使用 <code>override</code> 重写它时，哪怕调用点只拿着 <code>Animal</code> 类型的引用，运行时也会根据里面实际装着的具体对象，自动分派到对应子类的实现。</p><pre><code>class Animal\n{\n    public virtual void Speak() { Console.WriteLine("动物发声"); }\n}\nclass Sparrow : Animal\n{\n    public override void Speak() { Console.WriteLine("啾啾"); }\n}\n\nAnimal speaker = new Animal(); speaker.Speak(); // 动物发声\nspeaker = new Sparrow();       speaker.Speak(); // 啾啾</code></pre><div class="lesson-callout warn"><span class="callout-title">多态失效的典型原因</span><p>如果父类忘了写 <code>virtual</code>、或者子类忘了写 <code>override</code>（只写了一个普通同名方法），通过 <code>Animal speaker</code> 调用时就会退化回永远执行父类的 <code>Speak()</code>，不会走子类重写版本。</p></div><h3>任务</h3><p>补全 <code>Animal</code>、<code>Cat</code> 和 <code>Dog</code>。父类的 <code>Speak()</code> 输出「动物发声」，猫和狗各自重写。起始代码通过同一个 <code>Animal</code> 变量先调用猫，再调用狗。</p><pre><code>喵\n汪汪</code></pre>`,
                    starterCode:`using System;\n\nclass Program\n{\n    static void Main()\n    {\n        Animal speaker = new Cat();\n        speaker.Speak();\n        speaker = new Dog();\n        speaker.Speak();\n    }\n}\n// 定义 Animal、Cat 和 Dog`,
                    expectedOutput:'喵\n汪汪',
                    hint:'Animal 中的 Speak 加 virtual，Cat 和 Dog 继承 Animal 并用 override 重写 Speak。',
                    answer:`using System;\n\nclass Program\n{\n    static void Main()\n    {\n        Animal speaker = new Cat();\n        speaker.Speak();\n        speaker = new Dog();\n        speaker.Speak();\n    }\n}\nclass Animal\n{\n    public virtual void Speak() { Console.WriteLine("动物发声"); }\n}\nclass Cat : Animal\n{\n    public override void Speak() { Console.WriteLine("喵"); }\n}\nclass Dog : Animal\n{\n    public override void Speak() { Console.WriteLine("汪汪"); }\n}`
                },
                {
                    id:'c10l3',
                    title:'抽象类与 base',
                    content:`<h3>抽象类：定规则，不给泛泛的“占位实现”</h3><p>如果“员工”本身就是一个抽象概念、根本没有通用算法可算，就可以把父类写成 <code>abstract class</code>，并用 <code>abstract</code> 声明没有方法体的规则——这样编译器会<strong>强制所有非抽象子类必须用 <code>override</code> 实现它</strong>，既不会漏，也不允许直接 <code>new Employee()</code>。</p><pre><code>abstract class Shape\n{\n    public string Name;\n    public Shape(string name) { Name = name; }\n    public abstract int Score();\n}\nclass Square : Shape\n{\n    public int Side;\n    public Square(string name, int side) : base(name) { Side = side; }\n    public override int Score() { return Side * Side; }\n}</code></pre><div class="lesson-callout tip"><span class="callout-title">构造函数链的执行顺序</span><p>在子类构造函数参数列表后写 <code>: base(name)</code> 时，运行时会<strong>先执行父类构造函数</strong>把 <code>Name</code> 等公共字段初始化好，然后再执行子类自己的构造函数体。</p></div><h3>任务</h3><p>定义抽象类 <code>Employee</code>（含 <code>public string Name;</code>、构造函数 <code>Employee(string name)</code> 和抽象方法 <code>public abstract int CalcPay();</code>）。实现子类 <code>FullTimeEmployee</code>（接收姓名和月薪）和 <code>PartTimeEmployee</code>（接收姓名、工时和时薪），并分别重写 <code>CalcPay()</code>。起始代码应输出：</p><pre><code>林华：8000\n周敏：1600</code></pre>`,
                    starterCode:`using System;\n\nclass Program\n{\n    static void Main()\n    {\n        Employee e1 = new FullTimeEmployee("林华", 8000);\n        Employee e2 = new PartTimeEmployee("周敏", 20, 80);\n        Console.WriteLine($"{e1.Name}：{e1.CalcPay()}");\n        Console.WriteLine($"{e2.Name}：{e2.CalcPay()}");\n    }\n}\n// 定义 Employee、FullTimeEmployee 和 PartTimeEmployee`,
                    expectedOutput:'林华：8000\n周敏：1600',
                    hint:'Employee 类和 CalcPay() 都加 abstract；两个子类构造函数后面加上 : base(name)，并用 override 实现 CalcPay()。',
                    answer:`using System;\n\nclass Program\n{\n    static void Main()\n    {\n        Employee e1 = new FullTimeEmployee("林华", 8000);\n        Employee e2 = new PartTimeEmployee("周敏", 20, 80);\n        Console.WriteLine($"{e1.Name}：{e1.CalcPay()}");\n        Console.WriteLine($"{e2.Name}：{e2.CalcPay()}");\n    }\n}\nabstract class Employee\n{\n    public string Name;\n    public Employee(string name)\n    {\n        Name = name;\n    }\n    public abstract int CalcPay();\n}\nclass FullTimeEmployee : Employee\n{\n    public int Salary;\n    public FullTimeEmployee(string name, int salary) : base(name)\n    {\n        Salary = salary;\n    }\n    public override int CalcPay() { return Salary; }\n}\nclass PartTimeEmployee : Employee\n{\n    public int Hours, Rate;\n    public PartTimeEmployee(string name, int hours, int rate) : base(name)\n    {\n        Hours = hours;\n        Rate = rate;\n    }\n    public override int CalcPay() { return Hours * Rate; }\n}`
                }
            ]},
            { id:11, title:'第 11 章：接口与枚举', desc:'定义契约与状态类型', lessons: [
                {
                    id:'c11l1',
                    title:'接口入门',
                    content:`<h3>接口：约定“具备某种能力”的纯契约</h3><p>接口按惯例以大写 <code>I</code> 开头（如 <code>IPlayable</code>），只描述“能做什么”，不承载具体存储字段。和单继承不同，一个类可以同时实现<strong>多个接口</strong>，灵活拼装多种能力。</p><pre><code>interface IShape\n{\n    double GetArea(); // 接口方法只声明签名，末尾写分号\n}\nclass Circle : IShape\n{\n    public double R;\n    public double GetArea() { return 3.14 * R * R; } // 实现时必须写 public\n}</code></pre><table class="lesson-table"><thead><tr><th>对比维度</th><th>抽象类 <code>abstract class</code></th><th>接口 <code>interface</code></th></tr></thead><tbody><tr><td>语义侧重</td><td>“是什么”（共享血缘与字段）</td><td>“能做什么”（能力契约）</td></tr><tr><td>数量限制</td><td>只能继承 1 个父类</td><td>可同时实现多个接口（逗号分隔）</td></tr><tr><td>实现写法</td><td>子类必须写 <code>override</code></td><td>成员必须为 <code>public</code>，不写 <code>override</code></td></tr></tbody></table><div class="lesson-callout warn"><span class="callout-title">接口成员不能忘写 public</span><p>接口里的方法声明默认是公开契约（不用手写 <code>public</code>），但在<strong>类里面实现该方法时</strong>必须加上 <code>public</code>，否则默认是私有的，编译器会报错。</p></div><h3>任务</h3><p>定义 <code>IPlayable</code> 的 <code>void Play()</code>。让 <code>Guitar</code> 实现接口，并用起始代码里的 <code>IPlayable</code> 变量调用它，输出 <strong>弹吉他</strong>。</p>`,
                    starterCode:`using System;\n\nclass Program\n{\n    static void Main()\n    {\n        IPlayable g = new Guitar();\n        g.Play();\n    }\n}\n// IPlayable 和 Guitar`,
                    expectedOutput:'弹吉他',
                    hint:'定义 interface IPlayable { void Play(); }，再让 class Guitar : IPlayable 用 public void Play() 实现。',
                    answer:`using System;\n\nclass Program\n{\n    static void Main()\n    {\n        IPlayable g = new Guitar();\n        g.Play();\n    }\n}\ninterface IPlayable\n{\n    void Play();\n}\nclass Guitar : IPlayable\n{\n    public void Play() { Console.WriteLine("弹吉他"); }\n}`
                },
                {
                    id:'c11l2',
                    title:'接口多态与协作',
                    content:`<h3>面向接口编程：对扩展开放</h3><p>面向接口写出调度代码（比如 <code>PerformAll(IPlayable[] band)</code>）后，即使以后新增小提琴、架子鼓，只要它们也实现了 <code>IPlayable</code>，原来的 <code>PerformAll</code> 方法<strong>一行都不用改</strong>。</p><pre><code>interface IGreeting { void Say(); }\nclass English : IGreeting { public void Say() { Console.WriteLine("Hi"); } }\nclass Chinese : IGreeting { public void Say() { Console.WriteLine("你好"); } }\n\nstatic void RunAll(IGreeting[] items)\n{\n    foreach (IGreeting item in items) item.Say();\n}</code></pre><div class="lesson-callout tip"><span class="callout-title">空集合边界自动兼容</span><p>在 <code>PerformAll</code> 里使用 <code>foreach</code> 遍历传入数组时，即使判题传入一个空数组 <code>{ }</code>，循环也会安全执行 0 次并直接返回，不用写危险的 <code>band[0]</code>。</p></div><h3>任务</h3><p>定义接口 <code>IPlayable</code>（含 <code>void Play();</code>），实现 <code>Guitar</code>（输出 <code>弹吉他</code>）和 <code>Piano</code>（输出 <code>弹钢琴</code>），并在 <code>Program</code> 中实现 <code>static void PerformAll(IPlayable[] band)</code> 按顺序演奏所有乐器：</p><pre><code>弹吉他\n弹钢琴</code></pre>`,
                    starterCode:`using System;\n\nclass Program\n{\n    static void Main()\n    {\n        IPlayable[] band = { new Guitar(), new Piano() };\n        PerformAll(band);\n    }\n    // 实现 PerformAll\n}\n// 定义 IPlayable、Guitar 和 Piano`,
                    expectedOutput:'弹吉他\n弹钢琴',
                    hint:'在 PerformAll 里用 foreach (IPlayable item in band) 依次调用 item.Play()；再分别让 Guitar 与 Piano 实现 IPlayable。',
                    answer:`using System;\n\nclass Program\n{\n    static void Main()\n    {\n        IPlayable[] band = { new Guitar(), new Piano() };\n        PerformAll(band);\n    }\n    static void PerformAll(IPlayable[] band)\n    {\n        foreach (IPlayable item in band) item.Play();\n    }\n}\ninterface IPlayable\n{\n    void Play();\n}\nclass Guitar : IPlayable\n{\n    public void Play() { Console.WriteLine("弹吉他"); }\n}\nclass Piano : IPlayable\n{\n    public void Play() { Console.WriteLine("弹钢琴"); }\n}`
                },
                {
                    id:'c11l3',
                    title:'枚举 enum',
                    content:`<h3>枚举：消灭魔法数字和拼写错误</h3><p>用数字 <code>0 / 1 / 2</code> 或裸字符串 <code>"shipped"</code> 表示状态，几个月后自己都记不清 1 代表什么，敲错一个字母还很难察觉。用 <code>enum</code> 显式枚举所有合法状态，IDE 自动补全且编译器帮你防错。</p><pre><code>enum Light { Red, Yellow, Green }\n\nLight now = Light.Red;\nswitch (now)\n{\n    case Light.Red: Console.WriteLine("停"); break;\n    case Light.Green: Console.WriteLine("行"); break;\n    default: Console.WriteLine("等"); break;\n}</code></pre><div class="lesson-callout tip"><span class="callout-title">枚举细节</span><p>枚举成员默认底层依次对应整数 <code>0, 1, 2...</code>；在搭配 <code>switch</code> 返回值时，别忘了写一个兜底 <code>default</code>，确保所有代码路径都有返回值。</p></div><h3>任务</h3><p>定义枚举 <code>enum OrderStatus { Pending, Paid, Shipped }</code>，并实现 <code>static string Describe(OrderStatus status)</code>，分别返回 <code>"待付款"</code>、<code>"已付款"</code>、<code>"已发货"</code>。起始代码应输出：</p><pre><code>待付款\n已发货</code></pre>`,
                    starterCode:`using System;\n\nclass Program\n{\n    static void Main()\n    {\n        Console.WriteLine(Describe(OrderStatus.Pending));\n        Console.WriteLine(Describe(OrderStatus.Shipped));\n    }\n    // 定义 Describe\n}\n// 定义 enum OrderStatus`,
                    expectedOutput:'待付款\n已发货',
                    hint:'在 Program 外写 enum OrderStatus { Pending, Paid, Shipped }，再在 Describe 中用 switch(status) 返回对应中文文本与 default。',
                    answer:`using System;\n\nclass Program\n{\n    static void Main()\n    {\n        Console.WriteLine(Describe(OrderStatus.Pending));\n        Console.WriteLine(Describe(OrderStatus.Shipped));\n    }\n    static string Describe(OrderStatus status)\n    {\n        switch (status)\n        {\n            case OrderStatus.Pending: return "待付款";\n            case OrderStatus.Paid: return "已付款";\n            case OrderStatus.Shipped: return "已发货";\n            default: return "未知状态";\n        }\n    }\n}\nenum OrderStatus\n{\n    Pending,\n    Paid,\n    Shipped\n}`
                }
            ]},
            { id:12, title:'第 12 章：集合与异常处理', desc:'List、Dictionary 与 try-catch', lessons: [
                {
                    id:'c12l1',
                    title:'List 动态列表',
                    content:`<h3>List&lt;T&gt;：自动扩容的动态集合</h3><p>数组一旦建立长度就不能更改；当你需要陆续收集、过滤或删除数据时，<code>System.Collections.Generic</code> 命名空间下的泛型列表 <code>List&lt;T&gt;</code> 更合手。</p><pre><code>List&lt;int&gt; nums = new List&lt;int&gt;();\nnums.Add(1);    // 动态追加元素\nnums.Add(2);\nnums.Remove(1); // 也可以移除指定元素\nConsole.WriteLine(nums.Count); // 1（注意用 Count，不是 Length）\nforeach (int n in nums) Console.WriteLine(n);</code></pre><table class="lesson-table"><thead><tr><th>特性</th><th>数组 <code>T[]</code></th><th>列表 <code>List&lt;T&gt;</code></th></tr></thead><tbody><tr><td>长度能否增删</td><td>创建后固定</td><td>随时 <code>Add</code> / <code>Remove</code> / <code>Clear</code></td></tr><tr><td>读取个数</td><td><code>.Length</code></td><td><code>.Count</code></td></tr><tr><td>常用技巧</td><td>下标读写</td><td>支持集合初始化 <code>new List&lt;int&gt; { 1, 2 }</code> 与 <code>Contains</code></td></tr></tbody></table><div class="lesson-callout tip"><span class="callout-title">别漏引入命名空间</span><p>使用 <code>List&lt;T&gt;</code> 和 <code>Dictionary&lt;K, V&gt;</code> 时，文件顶部需要加上 <code>using System.Collections.Generic;</code>（起始代码已帮你写好）。</p></div><h3>任务</h3><p>用 List 存储 10、20、30，输出它们的和 <strong>60</strong></p>`,
                    starterCode:`using System;\nusing System.Collections.Generic;\n\nclass Program\n{\n    static void Main()\n    {\n        // List 操作\n    }\n}`,
                    expectedOutput:'60',
                    hint:'创建 List<int> 并依次 Add 10、20、30，用 foreach 累加所有元素后输出总和。',
                    answer:`using System;\nusing System.Collections.Generic;\n\nclass Program\n{\n    static void Main()\n    {\n        List<int> nums = new List<int>();\n        nums.Add(10);\n        nums.Add(20);\n        nums.Add(30);\n        int sum = 0;\n        foreach (int n in nums) sum += n;\n        Console.WriteLine(sum);\n    }\n}`
                },
                {
                    id:'c12l2',
                    title:'Dictionary 字典',
                    content:`<h3>Dictionary&lt;K, V&gt;：按唯一键瞬间查找</h3><p>统计词频、按学号查成绩、按商品名查价格时，如果每次从数组头扫到尾会很慢；字典通过哈希按<strong>键（Key）</strong>直接定位<strong>值（Value）</strong>，接近 O(1) 完成查找。</p><pre><code>Dictionary&lt;string, int&gt; ages = new Dictionary&lt;string, int&gt;();\nages["小明"] = 18;                         // 不存在则新增，存在则覆盖更新\nConsole.WriteLine(ages.ContainsKey("小明")); // True\nConsole.WriteLine(ages.Count);              // 键值对数量：1\nforeach (var kv in ages)\n    Console.WriteLine($"{kv.Key}: {kv.Value}");</code></pre><div class="lesson-callout warn"><span class="callout-title">查、改之前先做存在性判断</span><ul><li><strong>直接读不存在的键会抛异常：</strong>做计数器累加时不能直接写 <code>dict[w]++</code>；务必先用 <code>dict.ContainsKey(w)</code> 检查，已有则 <code>dict[w]++</code>，没有则初始化 <code>dict[w] = 1</code>。</li><li><strong><code>dict[k] = v</code> vs <code>dict.Add(k, v)</code>：</strong>重复对同一个键调用 <code>Add</code> 会抛异常，而用方括号索引赋新值会自动覆盖。</li></ul></div><h3>任务</h3><p>实现 <code>static Dictionary&lt;string, int&gt; CountWords(string[] words)</code>，统计每个单词出现的次数并返回字典。起始代码应输出：</p><pre><code>apple: 3\nbanana: 1\n种类：3</code></pre>`,
                    starterCode:`using System;\nusing System.Collections.Generic;\n\nclass Program\n{\n    static void Main()\n    {\n        string[] words = { "apple", "banana", "apple", "orange", "apple" };\n        Dictionary<string, int> counts = CountWords(words);\n        Console.WriteLine($"apple: {counts["apple"]}");\n        Console.WriteLine($"banana: {counts["banana"]}");\n        Console.WriteLine($"种类：{counts.Count}");\n    }\n    // 实现 CountWords\n}`,
                    expectedOutput:'apple: 3\nbanana: 1\n种类：3',
                    hint:'新建 Dictionary<string, int>()，遍历 words：若 dict.ContainsKey(w) 则 dict[w]++，否则 dict[w] = 1，最后返回 dict。',
                    answer:`using System;\nusing System.Collections.Generic;\n\nclass Program\n{\n    static void Main()\n    {\n        string[] words = { "apple", "banana", "apple", "orange", "apple" };\n        Dictionary<string, int> counts = CountWords(words);\n        Console.WriteLine($"apple: {counts["apple"]}");\n        Console.WriteLine($"banana: {counts["banana"]}");\n        Console.WriteLine($"种类：{counts.Count}");\n    }\n    static Dictionary<string, int> CountWords(string[] words)\n    {\n        Dictionary<string, int> dict = new Dictionary<string, int>();\n        foreach (string w in words)\n        {\n            if (dict.ContainsKey(w)) dict[w]++;\n            else dict[w] = 1;\n        }\n        return dict;\n    }\n}`
                },
                {
                    id:'c12l3',
                    title:'异常处理 try-catch',
                    content:`<h3>try-catch：隔离风险并按异常分类兜底</h3><p>外部输入、文件读写或除法计算可能触发运行时异常，若不捕获程序会直接中断。把高风险步骤放进 <code>try</code>，再用多个精确的 <code>catch</code> 块分别返回友好结果。</p><pre><code>try\n{\n    int x = int.Parse(text);\n    Console.WriteLine(100 / x);\n}\ncatch (FormatException)\n{\n    Console.WriteLine("请输入整数");\n}\ncatch (DivideByZeroException)\n{\n    Console.WriteLine("不能除以 0");\n}</code></pre><table class="lesson-table"><thead><tr><th>常见异常类型</th><th>触发原因</th></tr></thead><tbody><tr><td><code>FormatException</code></td><td>字符串格式不符合要求（如把 <code>"abc"</code> 交给 <code>int.Parse</code>）</td></tr><tr><td><code>DivideByZeroException</code></td><td>整数除法（<code>int / 0</code>）或取余时除数为 <code>0</code></td></tr><tr><td><code>Exception ex</code></td><td>所有异常基类，可用 <code>ex.Message</code> 读错误信息；应放在具体异常之后</td></tr></tbody></table><div class="lesson-callout tip"><span class="callout-title">工程实践建议</span><p>抓异常时遵循<strong>由具体到泛化</strong>（<code>FormatException</code> 在前，<code>Exception</code> 在后）。当失败是常态（如校验用户输入）时，<code>int.TryParse</code> 通常比反复抛异常性能更好。</p></div><h3>任务</h3><p>实现 <code>static string SafeDivide(string aText, string bText)</code>：用 <code>int.Parse</code> 解析两个字符串并做整数除法返回结果文本；格式不对时返回 <code>"格式错误"</code>，除数为 0 时返回 <code>"除数不能为 0"</code>。</p><pre><code>5\n除数不能为 0\n格式错误</code></pre>`,
                    starterCode:`using System;\n\nclass Program\n{\n    static void Main()\n    {\n        Console.WriteLine(SafeDivide("20", "4"));\n        Console.WriteLine(SafeDivide("10", "0"));\n        Console.WriteLine(SafeDivide("abc", "2"));\n    }\n    // 实现 SafeDivide\n}`,
                    expectedOutput:'5\n除数不能为 0\n格式错误',
                    hint:'try 中先分别用 int.Parse 解析 aText 和 bText 再计算 (a / b).ToString()；catch 块分别捕获 FormatException 与 DivideByZeroException。',
                    answer:`using System;\n\nclass Program\n{\n    static void Main()\n    {\n        Console.WriteLine(SafeDivide("20", "4"));\n        Console.WriteLine(SafeDivide("10", "0"));\n        Console.WriteLine(SafeDivide("abc", "2"));\n    }\n    static string SafeDivide(string aText, string bText)\n    {\n        try\n        {\n            int a = int.Parse(aText);\n            int b = int.Parse(bText);\n            return (a / b).ToString();\n        }\n        catch (FormatException)\n        {\n            return "格式错误";\n        }\n        catch (DivideByZeroException)\n        {\n            return "除数不能为 0";\n        }\n    }\n}`
                }
            ]}
        ]
    },
    // ============ 阶段 6：实战项目 ============
    {
        stage: '实战项目', stageDesc: '综合运用所学，做出真正的东西',
        chapters: [
            { id:13, title:'第 13 章：综合实战', desc:'把所有知识串起来', lessons: [
                {
                    id:'c13l1',
                    title:'实战：简易计算器',
                    content:`<h3>设计思路：把计算做成纯函数方法</h3><p>把核心计算逻辑独立放进 <code>Calculate(double a, double b, string op)</code> 并返回字符串，而不是直接写死在 <code>Main</code> 里——这样不仅能应对加减乘除，也方便用不同测试数据反复校验。</p><pre><code>// 用 switch 按运算符分发分支，除法先挡住 0\nswitch (op)\n{\n    case "+": return (a + b).ToString();\n    case "/":\n        if (b == 0) return "错误：除数不能为 0";\n        return (a / b).ToString();\n    default: return "不支持的运算符";\n}</code></pre><div class="lesson-callout warn"><span class="callout-title">关键避坑：double 除以 0 不会报错！</span><p>注意第 12 章的 <code>DivideByZeroException</code> <strong>只针对整数</strong>。在 C# 中，<code>double</code> 类型的 <code>10.0 / 0</code> 会算成 <code>Infinity</code>（正无穷）而不抛异常，所以除法分支必须显式写 <code>if (b == 0) return ...;</code> 拦截！</p></div><h3>任务</h3><p>实现 <code>Calculate(double a, double b, string op)</code> 方法，调用 Calculate(10, 3, "+") 和 Calculate(10, 0, "/")，输出以下示例。提交时也会验证其他数值下的加、减、乘、除和除零分支。</p><pre><code>10 + 3 = 13\n错误：除数不能为 0</code></pre>`,
                    starterCode:`using System;\n\nclass Program\n{\n    static void Main()\n    {\n        Console.WriteLine($"10 + 3 = {Calculate(10, 3, "+")}");\n        Console.WriteLine(Calculate(10, 0, "/"));\n    }\n    static string Calculate(double a, double b, string op)\n    {\n        // 实现\n        return "";\n    }\n}`,
                    expectedOutput:'10 + 3 = 13\n错误：除数不能为 0',
                    hint:'用 switch(op) 处理 "+"、"-"、"*"、"/" 与 default，其中 case "/" 先判断 b == 0 返回 "错误：除数不能为 0"。',
                    answer:`using System;\n\nclass Program\n{\n    static void Main()\n    {\n        Console.WriteLine($"10 + 3 = {Calculate(10, 3, "+")}");\n        Console.WriteLine(Calculate(10, 0, "/"));\n    }\n    static string Calculate(double a, double b, string op)\n    {\n        switch (op)\n        {\n            case "+": return (a + b).ToString();\n            case "-": return (a - b).ToString();\n            case "*": return (a * b).ToString();\n            case "/":\n                if (b == 0) return "错误：除数不能为 0";\n                return (a / b).ToString();\n            default: return "不支持的运算符";\n        }\n    }\n}`
                },
                {
                    id:'c13l2',
                    title:'实战：猜数字游戏',
                    content:`<h3>设计思路：逻辑判断与输入来源解耦</h3><p>把目标数与猜测序列都作为参数传给 <code>ShowGuesses(int target, int[] guesses)</code>，程序就能脱离人工键盘输入直接回放整局过程。</p><pre><code>// 对列表中的每一次猜测给出三选一反馈\nforeach (int g in guesses)\n{\n    if (g &lt; target) Console.WriteLine($"猜 {g}：太小了");\n    else if (g &gt; target) Console.WriteLine($"猜 {g}：太大了");\n    else Console.WriteLine($"猜 {g}：猜对了！");\n}</code></pre><div class="lesson-callout tip"><span class="callout-title">边界核对清单</span><ul><li><strong>不要提前 <code>break</code>：</strong>本题明确要求猜中后依然继续处理列表中后续的猜测。</li><li><strong>负目标数与空数组：</strong>比较逻辑不假设目标数一定是正数，空数组时 <code>foreach</code> 自动不输出。</li></ul></div><h3>任务</h3><p>实现 <code>ShowGuesses(int target, int[] guesses)</code>。按原顺序处理每个猜测并输出提示，猜中后仍继续处理列表中剩余的猜测。空数组不输出。题目示例的目标数是 42，猜测依次是 30、50、42：</p><pre><code>猜 30：太小了\n猜 50：太大了\n猜 42：猜对了！</code></pre>`,
                    starterCode:`using System;\n\nclass Program\n{\n    static void Main()\n    {\n        int target = 42;\n        int[] guesses = { 30, 50, 42 };\n        ShowGuesses(target, guesses);\n    }\n\n    static void ShowGuesses(int target, int[] guesses)\n    {\n        // 按顺序处理每个猜测\n    }\n}`,
                    expectedOutput:'猜 30：太小了\n猜 50：太大了\n猜 42：猜对了！',
                    hint:'遍历 guesses，对每个 g 用 if (g < target) / else if (g > target) / else 三分支分别按格式输出，不要加 break。',
                    answer:`using System;\n\nclass Program\n{\n    static void Main()\n    {\n        int target = 42;\n        int[] guesses = { 30, 50, 42 };\n        ShowGuesses(target, guesses);\n    }\n\n    static void ShowGuesses(int target, int[] guesses)\n    {\n        foreach (int g in guesses)\n        {\n            if (g < target) Console.WriteLine($"猜 {g}：太小了");\n            else if (g > target) Console.WriteLine($"猜 {g}：太大了");\n            else Console.WriteLine($"猜 {g}：猜对了！");\n        }\n    }\n}`
                },
                {
                    id:'c13l3',
                    title:'实战：学生成绩工具',
                    content:`<h3>设计思路：记录对象引用，而不只记录分数</h3><p>在简单数组题里我们只需要记住最大整数 <code>max</code>；面对对象数组时，要把<strong>当前最高分的那整位 <code>Student</code> 引用</strong>存进 <code>best</code>，这样返回后调用方能同时拿到姓名和分数。</p><pre><code>// 先假定第 1 位学生是最高分，再逐一比较 Score\nStudent best = students[0];\nforeach (Student s in students)\n{\n    if (s.Score &gt; best.Score) best = s;\n}</code></pre><div class="lesson-callout warn"><span class="callout-title">同分平局陷阱（&gt; vs &gt;=）</span><ul><li>题目要求“<strong>并列最高分时保留数组中先出现的人</strong>”。用严格大于 <code>s.Score &gt; best.Score</code> 只有在遇到真正更高分时才换人；如果误写成 <code>&gt;=</code>，同分就会被后面的人覆盖！</li><li>通关本关后，页面上方会出现「继续开发学生成绩工具」折叠栏，可下载完整 .NET 10 本地项目与单元测试 ZIP。</li></ul></div><h3>任务</h3><p>实现 <code>Student FindTopStudent(Student[] students)</code>，返回至少含一位学生的数组中分数最高的人。并列时返回数组中先出现的人。用下面的三个学生验证：</p><pre><code>最高分：李四 92分</code></pre>`,
                    starterCode:`using System;\n\nclass Program\n{\n    static void Main()\n    {\n        Student[] students = new Student[3];\n        students[0] = new Student { Name = "张三", Score = 85 };\n        students[1] = new Student { Name = "李四", Score = 92 };\n        students[2] = new Student { Name = "王五", Score = 78 };\n        Student best = FindTopStudent(students);\n        Console.WriteLine($"最高分：{best.Name} {best.Score}分");\n    }\n\n    static Student FindTopStudent(Student[] students)\n    {\n        // 从第一个学生开始，遍历并更新最高分\n        return students[0];\n    }\n}\nclass Student\n{\n    public string Name = "";\n    public int Score;\n}`,
                    expectedOutput:'最高分：李四 92分',
                    hint:'先设 Student best = students[0]; 再遍历每个 Student s，仅当 s.Score > best.Score（严格大于）时更新 best = s，最后返回 best。',
                    answer:`using System;\n\nclass Program\n{\n    static void Main()\n    {\n        Student[] students = new Student[3];\n        students[0] = new Student { Name = "张三", Score = 85 };\n        students[1] = new Student { Name = "李四", Score = 92 };\n        students[2] = new Student { Name = "王五", Score = 78 };\n        Student best = FindTopStudent(students);\n        Console.WriteLine($"最高分：{best.Name} {best.Score}分");\n    }\n\n    static Student FindTopStudent(Student[] students)\n    {\n        Student best = students[0];\n        foreach (Student s in students)\n            if (s.Score > best.Score) best = s;\n        return best;\n    }\n}\nclass Student\n{\n    public string Name = "";\n    public int Score;\n}`
                }
            ]}
        ]
    }
];

function getTotalLessons() { let n=0; CHAPTERS_DATA.forEach(s=>s.chapters.forEach(c=>n+=c.lessons.length)); return n; }
function findLesson(id) { for(const s of CHAPTERS_DATA) for(const c of s.chapters) for(const l of c.lessons) if(l.id===id) return {lesson:l,chapter:c,stage:s}; return null; }
function findChapter(id) { for(const s of CHAPTERS_DATA) for(const c of s.chapters) if(c.id===id) return {chapter:c,stage:s}; return null; }
function getAllLessonsFlat() { const list=[]; CHAPTERS_DATA.forEach(s=>s.chapters.forEach(c=>c.lessons.forEach(l=>{list.push({id:l.id,title:l.title,lesson:l,chapter:c,stage:s})}))); return list; }
