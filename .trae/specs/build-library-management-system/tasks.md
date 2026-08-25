# Tasks

- [x] Task 1: 搭建项目骨架与开发环境
  - [x] SubTask 1.1: 使用 Vite 初始化 React 项目，安装依赖（react-router-dom、recharts 等）
  - [x] SubTask 1.2: 配置项目目录结构（pages/admin、pages/student、components、services、context、data/seed、styles）
  - [x] SubTask 1.3: 配置全局样式与主题（渐变背景、玻璃拟态变量、高亮闪耀动画 keyframes）

- [x] Task 2: 实现统一数据服务层与种子数据
  - [x] SubTask 2.1: 创建 localStorage 封装工具（读写、序列化、命名空间）
  - [x] SubTask 2.2: 编写种子数据（管理员、学生、图书、二级分类、自习室座位、初始借阅记录）
  - [x] SubTask 2.3: 实现各领域 Service（auth、book、category、borrow、reservation、fine、studyRoom、feedback、notification、stats），对外暴露领域方法
  - [x] SubTask 2.4: 实现首次启动自动初始化种子数据逻辑

- [x] Task 3: 实现登录认证与全局状态
  - [x] SubTask 3.1: 创建 AuthContext + useReducer 管理登录态与当前用户
  - [x] SubTask 3.2: 实现登录页（账号密码、角色展示、登录校验）
  - [x] SubTask 3.3: 实现路由守卫组件（未登录跳登录、越权重定向）

- [x] Task 4: 实现通用布局与导航组件
  - [x] SubTask 4.1: 实现 AppLayout（左侧可折叠二级菜单 + 顶栏 + 内容区）
  - [x] SubTask 4.2: 实现菜单配置（管理员端/学生端分别配置菜单树与路由映射）
  - [x] SubTask 4.3: 实现通用 UI 组件（卡片、按钮、表格、弹窗、Toast 提示、高亮闪耀动画组件）

- [x] Task 5: 实现图书管理模块（管理员）
  - [x] SubTask 5.1: 图书列表页（分页、搜索、操作列）
  - [x] SubTask 5.2: 图书新增/编辑表单（书名、作者、ISBN、二级分类、馆藏数、简介、封面）
  - [x] SubTask 5.3: 二级分类管理页（一级/二级分类增删改）
  - [x] SubTask 5.4: 图书删除校验（已借出不可删）

- [x] Task 6: 实现图书采购入库模块（管理员）
  - [x] SubTask 6.1: 采购入库表单（图书信息 + 数量 + 单价，新书入库/已有图书加复本）
  - [x] SubTask 6.2: 采购历史记录页（按时间倒序、按书名/日期筛选）

- [x] Task 7: 实现查找图书模块（学生 + 管理员）
  - [x] SubTask 7.1: 检索页（关键词搜索、分类筛选、排序）
  - [x] SubTask 7.2: 图书卡片列表（封面、作者、可借数、高亮匹配项）
  - [x] SubTask 7.3: 图书详情页（馆藏、可借、借阅次数、借阅/预约入口）

- [x] Task 8: 实现借阅与归还模块（学生）
  - [x] SubTask 8.1: 借阅逻辑（校验上限、生成借阅记录、设定应还日期、扣减库存）
  - [x] SubTask 8.2: 我的借阅页（在借列表、应还日期、续借按钮、归还按钮）
  - [x] SubTask 8.3: 归还逻辑（归还、逾期罚款计算、回写库存与状态）

- [x] Task 9: 实现读者管理模块（管理员）
  - [x] SubTask 9.1: 读者列表（借阅数、逾期数、会员等级、启用状态）
  - [x] SubTask 9.2: 会员等级配置（不同等级借阅上限与借期）
  - [x] SubTask 9.3: 禁用/启用学生账号、调整等级

- [x] Task 10: 实现罚款与逾期管理模块（管理员 + 学生）
  - [x] SubTask 10.1: 逾期自动检测（标记逾期记录、生成逾期通知）
  - [x] SubTask 10.2: 罚款记录管理（学生待缴列表、缴纳/管理员标记已缴）
  - [x] SubTask 10.3: 管理员手动消除逾期警告（填写消除原因、归档通知）

- [x] Task 11: 实现预约与续借模块（学生）
  - [x] SubTask 11.1: 预约排队（可借数为 0 时预约、显示排队位置）
  - [x] SubTask 11.2: 到书通知（归还后轮到该学生时推送通知）
  - [x] SubTask 11.3: 在线续借（顺延应还日期、续借次数上限校验）

- [x] Task 12: 实现自习室管理模块（学生 + 管理员）
  - [x] SubTask 12.1: 座位地图页（可视化座位状态：空闲/已预约/使用中/暂离）
  - [x] SubTask 12.2: 学生预约、入座、离座、暂离操作流程
  - [x] SubTask 12.3: 物品占座检测与警告（暂离超时自动警告、超时释放座位、推送通知）
  - [x] SubTask 12.4: 管理员自习室管理（实时状态、手动释放座位、配置暂离超时时长）

- [x] Task 13: 实现统计报表与仪表盘模块（管理员）
  - [x] SubTask 13.1: 仪表盘概览卡片（图书总数、在借、逾期、今日借还、自习室使用率）
  - [x] SubTask 13.2: 借阅趋势图 + 热门图书 Top10 + 活跃读者排行（recharts 图表）
  - [x] SubTask 13.3: 库存分析（分类馆藏分布、零库存预警、低借阅清单）

- [x] Task 14: 实现反馈系统模块
  - [x] SubTask 14.1: 学生提交反馈（类型、标题、内容）
  - [x] SubTask 14.2: 管理员反馈列表（查看、回复、标记处理状态）
  - [x] SubTask 14.3: 反馈回复通知推送给学生

- [x] Task 15: 实现通知中心模块
  - [x] SubTask 15.1: 通知聚合列表（逾期、占座、到书、反馈回复，按时间倒序）
  - [x] SubTask 15.2: 已读/未读管理、未读计数角标
  - [x] SubTask 15.3: 顶栏通知铃铛入口与实时未读数

- [x] Task 16: 联调、完善与自测
  - [x] SubTask 16.1: 全流程联调（登录→检索→借阅→逾期→归还→罚款→预约→续借→自习室→反馈→统计）
  - [x] SubTask 16.2: UI 细节打磨（动画、响应式、空状态、加载态）
  - [x] SubTask 16.3: 修复联调中发现的问题

# Task Dependencies
- Task 2 依赖 Task 1（项目骨架）
- Task 3、Task 4 依赖 Task 2（数据服务层）
- Task 5、6、7 依赖 Task 4（布局与组件）
- Task 8 依赖 Task 7（图书检索与详情）
- Task 10 依赖 Task 8（借阅归还数据）
- Task 11 依赖 Task 8（借阅数据）
- Task 12 依赖 Task 4（布局组件）
- Task 13 依赖 Task 2、8（统计数据来源）
- Task 14、15 依赖 Task 4
- Task 16 依赖所有功能模块完成
