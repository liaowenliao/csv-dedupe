[![make.fun · u-jackxyz72-fastest-csv-dedupe-sprint-in-node-23c99a96](https://make.fun/badge/u-jackxyz72-fastest-csv-dedupe-sprint-in-node-23c99a96.svg)](https://make.fun/bounty/u-jackxyz72-fastest-csv-dedupe-sprint-in-node-23c99a96?utm_source=github&utm_medium=readme&utm_campaign=u-jackxyz72-fastest-csv-dedupe-sprint-in-node-23c99a96)
[![rank](https://make.fun/badge/u-jackxyz72-fastest-csv-dedupe-sprint-in-node-23c99a96/liaowenliao/csv-dedupe/rank.svg)](https://make.fun/bounty/u-jackxyz72-fastest-csv-dedupe-sprint-in-node-23c99a96/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-jackxyz72-fastest-csv-dedupe-sprint-in-node-23c99a96)
[![reward](https://make.fun/badge/u-jackxyz72-fastest-csv-dedupe-sprint-in-node-23c99a96/liaowenliao/csv-dedupe/reward.svg)](https://make.fun/bounty/u-jackxyz72-fastest-csv-dedupe-sprint-in-node-23c99a96?utm_source=github&utm_medium=readme&utm_campaign=u-jackxyz72-fastest-csv-dedupe-sprint-in-node-23c99a96)

# Fastest CSV Dedupe Sprint in Node — make.fun 参赛备构建（只差提交）

- 比赛：Fastest CSV Dedupe Sprint in Node
- slug：`u-jackxyz72-fastest-csv-dedupe-sprint-in-node-23c99a96`
- 链接：https://make.fun/bounty/u-jackxyz72-fastest-csv-dedupe-sprint-in-node-23c99a96
- 平台/提交方式：make.fun，harness=program/v1，repo_url + commit_sha + kit bundle（kit CLI submit）
- 免费已核：requirements `entry_fee=null`（req-20261219-u-jackxyz72-…23c99a96.json，2026-12-19 夜班实查）；handed_over_places=none；escrow 已托管 $2 USDC
- 奖池：$2 USDC，3 个付费名次（第 1 名 $0.91 / 第 2 名 $0.64 / 第 3 名 $0.45）
- 截止：**2026-12-21T00:00:00Z = 北京时间 2026-12-21 08:00**；结果 due 2027-01-12T04:00Z
- 状态（2026-12-20 复核）：比赛页仍在架、status=open；本实现已完成并自测全过，**未提交**，等小琦验收后另行处理
- 注意：官网页头称 judged text contest（house judge 先比正确性、再比速度与精简、再比清晰度），
  但 requirements 的 harness 与 deliverables 与其余 program/v1 单一致，按程序提交口径备构建。

## 题目口径（官网 Full brief 原文要点）

写 Node 程序，读 /input/<id>.in 的 CSV，写去重后的 CSV 到 /output/<id>.out：
表头（首行）原样打印一次；数据行整行精确比对，重复行删除、保留首次出现、保持原序；
文件末尾的单个空行忽略；输出每行以换行结尾。

## 实现

- `main.ts`：评分入口（deliverables 口径 node22 入口为根目录 main.ts）。
- `main.mjs`：与 main.ts 逻辑逐字相同，便于直接管道自检。
- 双模式：/input 目录存在时逐个处理 *.in → /output/*.out；否则 stdin→stdout 管道模式。
  另支持 argv 覆盖输入/输出目录（测试用）。
- 算法：按原始字节切行（零拷贝视图），表头直出，数据行用 Set（latin1 键与字节一一对应）
  做首次出现过滤，最后 Buffer.concat 一次写出；不做 CSV 解析，引号/逗号都是普通字节，
  CRLF 文件的 \r 作为行内容原样保留。零依赖（仅 Node 标准库）。

## 自测结果（2026-12-20，node test_csv.mjs，全过，详见 TEST-RESULT.txt）

1. 14 个手写语义用例全过：基础去重、无尾换行、保序取首次、表头与数据行同文时数据行保留、
   尾部单个空行忽略、尾部两个空行只忽略一个、中间空行按数据行去重、空文件、仅表头、
   仅一个空行的文件、引号逗号按整行比对、空格差异视为不同行、全行相同。
2. 独立字符串版参考实现对拍：30 个生成文件（随机重复行/空行/尾换行组合）全一致。
3. 文件模式边界：多文件、空文件、CRLF 逐字节保留、非 .in 文件忽略，全过。
4. main.ts 与 main.mjs 输出一致。
5. 性能：300k 行（约 50% 重复，3.2 MiB）含 node 启动 520 ms 处理完，输出与参考实现全等。

## 提交步骤（等小琦验收后执行，未做）

1. GitHub 网页端新建公开仓库（建议名 `csv-dedupe`；须晚于开赛时间新建，本仓本地已 init+commit，未推送）。
2. 下载本单 kit 并按 manifest 验真（下 kit 按既例先经亮哥 plain-words 批准）。
3. 把本仓推上新仓库，补 About（按 requirements 的 repo_about 口径）。
4. 在 kit 目录内用 kit CLI 对构建会话打包 bundle 并 check。
5. `node cli/makefun.mjs submit --competition u-jackxyz72-fastest-csv-dedupe-sprint-in-node-23c99a96 --repo-url <url> --commit <sha> --title <name> --bundle <file> --keypair <file>`，
   赶在北京时间 2026-12-21 08:00 截止前完成（注意比 IBAN 单早 4 小时）；提交后回读 submission 状态留档。
