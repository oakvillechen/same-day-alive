# 同日生 · Same Day Alive

[打开中文版](https://same-day-alive.vercel.app/?lang=zh) · [English](https://same-day-alive.vercel.app/?lang=en) · [原版](https://same-day-alive.vercel.app/classic.html)

一个支持 20 种语言的生日统计网站。可以查看同日、同月、同年出生人群的在世人数估算，拖动或用方向键探索生存曲线，复制摘要、导出 PNG 或自行通过 X 分享。生日只在浏览器内计算，分享链接不含具体生日。浏览器仅保存用户选择的语言。

## 本地运行

使用 Node.js 24 执行 `node --test tests.mjs`。用 `python3 -m http.server 8000` 启动静态服务，打开 http://localhost:8000/ 。页面使用 ES 模块。Vercel 可直接发布此目录，无需构建、密钥、数据库或第三方运行时依赖。

## 数据与局限

- [联合国 World Population Prospects 2024](https://population.un.org/wpp/) 经 Our World in Data 整理的[出生与死亡人数](https://ourworldindata.org/grapher/births-and-deaths-projected-to-2100)及[年中人口](https://ourworldindata.org/grapher/population-long-run-with-projections)。world.js 内嵌 1950 至 2100 年全球年度序列，包含预测值。年份按顺序排列，每行依次为出生、死亡、年中人口。
- 人口时钟在相邻年中数据间做线性插值，今日出生和死亡按本地零点后的时间折算。变化由设备时钟驱动。没有连接实时出生死亡登记系统。
- 1950 年前的出生总量使用粗略锚点插值。各年出生数按 365 或 366 天均分。按本地出生日期零点计算时间，月、年人数按已到达的日期和月内中点生存率估算。
- model.js 沿用原站的简化队列生存函数，以婴儿期、基础风险和随年龄增长的风险估算存活比例。年龄排名由各年度模拟存活人口加权计算。中位余寿是队列存活概率降至当前一半所需的时间。122 岁只用于假设情景。以上均非官方个体预测。
- 心跳和呼吸采用固定的每分钟 72 次、15 次，仅作时间尺度演示。生肖优先使用浏览器农历年，缺少支持时回退到公历年份。
