/* ============================================================
 * 种子数据 - 图书馆管理系统
 * 保证开箱可演示，日期相对今天动态计算，确保逾期记录始终有效
 * ============================================================ */

import { today, addDays } from '../../utils/date.js';

const TODAY = today();

/* ---------- 会员等级配置 ---------- */
export const memberLevels = {
  gold: { key: 'gold', name: '黄金会员', maxBorrow: 10, borrowDays: 30, renewalLimit: 2 },
  silver: { key: 'silver', name: '白银会员', maxBorrow: 5, borrowDays: 20, renewalLimit: 1 },
  bronze: { key: 'bronze', name: '青铜会员', maxBorrow: 3, borrowDays: 15, renewalLimit: 1 },
};

/* ---------- 用户 ---------- */
export const users = [
  {
    id: 'user_admin',
    username: 'admin',
    password: 'admin123',
    name: '系统管理员',
    role: 'admin',
    phone: '13800000000',
    email: 'admin@lms.edu.cn',
    registerDate: addDays(TODAY, -365),
    status: 'active',
  },
  {
    id: 'user_s001',
    username: 's001',
    password: '123456',
    name: '张明',
    role: 'student',
    studentNo: '2021001',
    college: '计算机学院',
    memberLevel: 'gold',
    status: 'active',
    phone: '13800000001',
    email: 'zhangming@stu.edu.cn',
    registerDate: addDays(TODAY, -300),
  },
  {
    id: 'user_s002',
    username: 's002',
    password: '123456',
    name: '李华',
    role: 'student',
    studentNo: '2021002',
    college: '文学院',
    memberLevel: 'silver',
    status: 'active',
    phone: '13800000002',
    email: 'lihua@stu.edu.cn',
    registerDate: addDays(TODAY, -280),
  },
  {
    id: 'user_s003',
    username: 's003',
    password: '123456',
    name: '王芳',
    role: 'student',
    studentNo: '2021003',
    college: '历史学院',
    memberLevel: 'gold',
    status: 'active',
    phone: '13800000003',
    email: 'wangfang@stu.edu.cn',
    registerDate: addDays(TODAY, -260),
  },
  {
    id: 'user_s004',
    username: 's004',
    password: '123456',
    name: '赵磊',
    role: 'student',
    studentNo: '2021004',
    college: '科学学院',
    memberLevel: 'bronze',
    status: 'active',
    phone: '13800000004',
    email: 'zhaolei@stu.edu.cn',
    registerDate: addDays(TODAY, -240),
  },
  {
    id: 'user_s005',
    username: 's005',
    password: '123456',
    name: '陈静',
    role: 'student',
    studentNo: '2021005',
    college: '艺术学院',
    memberLevel: 'silver',
    status: 'active',
    phone: '13800000005',
    email: 'chenjing@stu.edu.cn',
    registerDate: addDays(TODAY, -220),
  },
  {
    id: 'user_s006',
    username: 's006',
    password: '123456',
    name: '刘洋',
    role: 'student',
    studentNo: '2021006',
    college: '计算机学院',
    memberLevel: 'bronze',
    status: 'inactive',
    phone: '13800000006',
    email: 'liuyang@stu.edu.cn',
    registerDate: addDays(TODAY, -200),
  },
];

/* ---------- 图书分类（二级） ---------- */
export const categories = [
  // 一级分类
  { id: 'cat_cs', name: '计算机', parentId: null, level: 1 },
  { id: 'cat_lit', name: '文学', parentId: null, level: 1 },
  { id: 'cat_his', name: '历史', parentId: null, level: 1 },
  { id: 'cat_sci', name: '科学', parentId: null, level: 1 },
  { id: 'cat_art', name: '艺术', parentId: null, level: 1 },
  // 计算机下二级
  { id: 'cat_cs_pl', name: '编程语言', parentId: 'cat_cs', level: 2 },
  { id: 'cat_cs_db', name: '数据库', parentId: 'cat_cs', level: 2 },
  { id: 'cat_cs_ai', name: '人工智能', parentId: 'cat_cs', level: 2 },
  // 文学下二级
  { id: 'cat_lit_cn', name: '中国文学', parentId: 'cat_lit', level: 2 },
  { id: 'cat_lit_fr', name: '外国文学', parentId: 'cat_lit', level: 2 },
  { id: 'cat_lit_po', name: '诗歌', parentId: 'cat_lit', level: 2 },
  // 历史下二级
  { id: 'cat_his_cn', name: '中国历史', parentId: 'cat_his', level: 2 },
  { id: 'cat_his_world', name: '世界历史', parentId: 'cat_his', level: 2 },
  // 科学下二级
  { id: 'cat_sci_phy', name: '物理学', parentId: 'cat_sci', level: 2 },
  { id: 'cat_sci_bio', name: '生物学', parentId: 'cat_sci', level: 2 },
  { id: 'cat_sci_math', name: '数学', parentId: 'cat_sci', level: 2 },
  // 艺术下二级
  { id: 'cat_art_paint', name: '绘画', parentId: 'cat_art', level: 2 },
  { id: 'cat_art_music', name: '音乐', parentId: 'cat_art', level: 2 },
];

const G = (c1, c2) => `linear-gradient(135deg, ${c1}, ${c2})`;

/* ---------- 图书 ---------- */
export const books = [
  {
    id: 'book_001', title: 'JavaScript高级程序设计', author: '[美] Matt Frisbie',
    isbn: '9787115545381', publisher: '人民邮电出版社', publishDate: '2020-09-01',
    categoryId: 'cat_cs_pl', totalCount: 5, availableCount: 2, borrowCount: 18,
    intro: 'JavaScript经典著作，全面深入讲解现代JavaScript开发的核心知识。',
    cover: G('#667eea', '#764ba2'), location: 'A区-计算机-1架', price: 129, createDate: addDays(TODAY, -120),
  },
  {
    id: 'book_002', title: 'Python编程从入门到实践', author: '[美] Eric Matthes',
    isbn: '9787115428028', publisher: '人民邮电出版社', publishDate: '2020-10-01',
    categoryId: 'cat_cs_pl', totalCount: 4, availableCount: 0, borrowCount: 25,
    intro: 'Python入门畅销书，通过项目实战带领读者掌握Python编程。',
    cover: G('#f093fb', '#f5576c'), location: 'A区-计算机-1架', price: 89, createDate: addDays(TODAY, -118),
  },
  {
    id: 'book_003', title: 'C++ Primer', author: 'Stanley B. Lippman',
    isbn: '9787121211942', publisher: '电子工业出版社', publishDate: '2013-09-01',
    categoryId: 'cat_cs_pl', totalCount: 3, availableCount: 1, borrowCount: 12,
    intro: 'C++领域权威入门指南，系统讲解C++语言特性与最佳实践。',
    cover: G('#4facfe', '#00f2fe'), location: 'A区-计算机-2架', price: 99, createDate: addDays(TODAY, -110),
  },
  {
    id: 'book_004', title: '深入理解MySQL', author: '姜承尧',
    isbn: '9787115317688', publisher: '人民邮电出版社', publishDate: '2013-05-01',
    categoryId: 'cat_cs_db', totalCount: 3, availableCount: 3, borrowCount: 8,
    intro: '深入剖析MySQL内核实现与索引优化原理。',
    cover: G('#43e97b', '#38f9d7'), location: 'A区-计算机-3架', price: 79, createDate: addDays(TODAY, -100),
  },
  {
    id: 'book_005', title: 'Redis设计与实现', author: '黄健宏',
    isbn: '9787111464747', publisher: '机械工业出版社', publishDate: '2014-06-01',
    categoryId: 'cat_cs_db', totalCount: 2, availableCount: 1, borrowCount: 10,
    intro: '图文并茂讲解Redis数据结构与底层实现细节。',
    cover: G('#fa709a', '#fee140'), location: 'A区-计算机-3架', price: 69, createDate: addDays(TODAY, -98),
  },
  {
    id: 'book_006', title: '机器学习实战', author: 'Peter Harrington',
    isbn: '9787115317220', publisher: '人民邮电出版社', publishDate: '2013-06-01',
    categoryId: 'cat_cs_ai', totalCount: 4, availableCount: 0, borrowCount: 30,
    intro: '以Python为工具，实战讲解经典机器学习算法。',
    cover: G('#a18cd1', '#fbc2eb'), location: 'A区-计算机-4架', price: 69, createDate: addDays(TODAY, -95),
  },
  {
    id: 'book_007', title: '深度学习', author: '[美] Ian Goodfellow',
    isbn: '9787115461476', publisher: '人民邮电出版社', publishDate: '2017-08-01',
    categoryId: 'cat_cs_ai', totalCount: 3, availableCount: 1, borrowCount: 22,
    intro: '深度学习领域圣经级教材，被誉为"花书"。',
    cover: G('#ff9a9e', '#fecfef'), location: 'A区-计算机-4架', price: 168, createDate: addDays(TODAY, -90),
  },
  {
    id: 'book_008', title: '红楼梦', author: '曹雪芹',
    isbn: '9787020002207', publisher: '人民文学出版社', publishDate: '1996-12-01',
    categoryId: 'cat_lit_cn', totalCount: 6, availableCount: 4, borrowCount: 40,
    intro: '中国古典四大名著之首，封建社会的百科全书。',
    cover: G('#d299c2', '#fef9d7'), location: 'B区-文学-1架', price: 59, createDate: addDays(TODAY, -150),
  },
  {
    id: 'book_009', title: '三国演义', author: '罗贯中',
    isbn: '9787020008728', publisher: '人民文学出版社', publishDate: '1998-05-01',
    categoryId: 'cat_lit_cn', totalCount: 5, availableCount: 3, borrowCount: 35,
    intro: '中国古典四大名著之一，演绎三国英雄争霸史。',
    cover: G('#84fab0', '#8fd3f4'), location: 'B区-文学-1架', price: 49, createDate: addDays(TODAY, -148),
  },
  {
    id: 'book_010', title: '百年孤独', author: '[哥伦比亚] 加西亚·马尔克斯',
    isbn: '9787544253994', publisher: '南海出版公司', publishDate: '2011-06-01',
    categoryId: 'cat_lit_fr', totalCount: 4, availableCount: 2, borrowCount: 28,
    intro: '魔幻现实主义文学代表作，布恩迪亚家族七代人的传奇。',
    cover: G('#ffecd2', '#fcb69f'), location: 'B区-文学-2架', price: 39, createDate: addDays(TODAY, -140),
  },
  {
    id: 'book_011', title: '巴黎圣母院', author: '[法] 维克多·雨果',
    isbn: '9787544250894', publisher: '南海出版公司', publishDate: '2010-08-01',
    categoryId: 'cat_lit_fr', totalCount: 3, availableCount: 1, borrowCount: 15,
    intro: '雨果浪漫主义文学代表作，美与丑的深刻对比。',
    cover: G('#cfd9df', '#e2ebf0'), location: 'B区-文学-2架', price: 35, createDate: addDays(TODAY, -135),
  },
  {
    id: 'book_012', title: '唐诗三百首', author: '[清] 蘅塘退士 编',
    isbn: '9787101075408', publisher: '中华书局', publishDate: '2009-07-01',
    categoryId: 'cat_lit_po', totalCount: 5, availableCount: 5, borrowCount: 20,
    intro: '收录唐代经典诗作三百首，启蒙必读选本。',
    cover: G('#f6d365', '#fda085'), location: 'B区-文学-3架', price: 25, createDate: addDays(TODAY, -130),
  },
  {
    id: 'book_013', title: '史记', author: '司马迁',
    isbn: '9787101003048', publisher: '中华书局', publishDate: '2006-06-01',
    categoryId: 'cat_his_cn', totalCount: 4, availableCount: 3, borrowCount: 16,
    intro: '中国第一部纪传体通史，"史家之绝唱，无韵之离骚"。',
    cover: G('#a8edea', '#fed6e3'), location: 'C区-历史-1架', price: 89, createDate: addDays(TODAY, -125),
  },
  {
    id: 'book_014', title: '明朝那些事儿', author: '当年明月',
    isbn: '9787553807281', publisher: '北京十月文艺出版社', publishDate: '2011-12-01',
    categoryId: 'cat_his_cn', totalCount: 6, availableCount: 2, borrowCount: 50,
    intro: '以通俗幽默笔法讲述明朝三百年兴衰史。',
    cover: G('#ff8177', '#ff867a'), location: 'C区-历史-1架', price: 198, createDate: addDays(TODAY, -120),
  },
  {
    id: 'book_015', title: '全球通史', author: '[美] 斯塔夫里阿诺斯',
    isbn: '9787301110201', publisher: '北京大学出版社', publishDate: '2006-10-01',
    categoryId: 'cat_his_world', totalCount: 3, availableCount: 1, borrowCount: 18,
    intro: '站在全球视角审视人类历史进程的世界史经典。',
    cover: G('#5ee7df', '#b490ca'), location: 'C区-历史-2架', price: 78, createDate: addDays(TODAY, -115),
  },
  {
    id: 'book_016', title: '时间简史', author: '[英] 史蒂芬·霍金',
    isbn: '9787535732309', publisher: '湖南科学技术出版社', publishDate: '2010-04-01',
    categoryId: 'cat_sci_phy', totalCount: 5, availableCount: 0, borrowCount: 45,
    intro: '霍金科普经典，探讨宇宙起源与时间本质。',
    cover: G('#30cfd0', '#330867'), location: 'D区-科学-1架', price: 45, createDate: addDays(TODAY, -110),
  },
  {
    id: 'book_017', title: '费曼物理学讲义', author: '[美] 理查德·费曼',
    isbn: '9787532766827', publisher: '上海科学技术出版社', publishDate: '2013-04-01',
    categoryId: 'cat_sci_phy', totalCount: 3, availableCount: 2, borrowCount: 14,
    intro: '物理学大师费曼的经典讲义，物理学习必读。',
    cover: G('#0ba360', '#3cba92'), location: 'D区-科学-1架', price: 99, createDate: addDays(TODAY, -105),
  },
  {
    id: 'book_018', title: '物种起源', author: '[英] 查尔斯·达尔文',
    isbn: '9787100026313', publisher: '商务印书馆', publishDate: '1995-06-01',
    categoryId: 'cat_sci_bio', totalCount: 2, availableCount: 1, borrowCount: 11,
    intro: '进化论奠基之作，颠覆人类对生命起源的认知。',
    cover: G('#d4fc79', '#96e6a1'), location: 'D区-科学-2架', price: 38, createDate: addDays(TODAY, -100),
  },
  {
    id: 'book_019', title: '数学之美', author: '吴军',
    isbn: '9787115282828', publisher: '人民邮电出版社', publishDate: '2012-05-01',
    categoryId: 'cat_sci_math', totalCount: 4, availableCount: 3, borrowCount: 26,
    intro: '用通俗语言揭示数学在工程与算法中的优雅应用。',
    cover: G('#84fab0', '#8fd3f4'), location: 'D区-科学-3架', price: 49, createDate: addDays(TODAY, -95),
  },
  {
    id: 'book_020', title: '高等数学', author: '同济大学数学系',
    isbn: '9787040396638', publisher: '高等教育出版社', publishDate: '2014-07-01',
    categoryId: 'cat_sci_math', totalCount: 5, availableCount: 4, borrowCount: 19,
    intro: '高校通用高等数学教材，工科基础必读。',
    cover: G('#a1c4fd', '#c2e9fb'), location: 'D区-科学-3架', price: 56, createDate: addDays(TODAY, -90),
  },
  {
    id: 'book_021', title: '中国绘画史', author: '陈师曾',
    isbn: '9787108030444', publisher: '三联书店', publishDate: '2008-05-01',
    categoryId: 'cat_art_paint', totalCount: 2, availableCount: 2, borrowCount: 7,
    intro: '系统梳理中国绘画发展脉络的美术史经典。',
    cover: G('#fbc2eb', '#a6c1ee'), location: 'E区-艺术-1架', price: 42, createDate: addDays(TODAY, -85),
  },
  {
    id: 'book_022', title: '贝多芬传', author: '[法] 罗曼·罗兰',
    isbn: '9787544251907', publisher: '南海出版公司', publishDate: '2011-01-01',
    categoryId: 'cat_art_music', totalCount: 3, availableCount: 2, borrowCount: 9,
    intro: '罗曼·罗兰笔下的音乐巨匠贝多芬传记。',
    cover: G('#fdcbf1', '#e6dee9'), location: 'E区-艺术-2架', price: 32, createDate: addDays(TODAY, -80),
  },
  {
    id: 'book_023', title: 'TypeScript编程实战', author: 'Boris Cherny',
    isbn: '9787115556348', publisher: '人民邮电出版社', publishDate: '2020-06-01',
    categoryId: 'cat_cs_pl', totalCount: 4, availableCount: 3, borrowCount: 14,
    intro: '系统讲解TypeScript类型系统与工程化实践。',
    cover: G('#667eea', '#764ba2'), location: 'A区-计算机-1架', price: 89, createDate: addDays(TODAY, -78),
  },
  {
    id: 'book_024', title: 'Go语言圣经', author: '[美] Alan A. A. Donovan',
    isbn: '9787111558424', publisher: '机械工业出版社', publishDate: '2018-01-01',
    categoryId: 'cat_cs_pl', totalCount: 3, availableCount: 2, borrowCount: 11,
    intro: 'Go语言领域权威著作，由Google官方团队成员编写。',
    cover: G('#0ba360', '#3cba92'), location: 'A区-计算机-1架', price: 79, createDate: addDays(TODAY, -76),
  },
  {
    id: 'book_025', title: 'Rust程序设计语言', author: 'Steve Klabnik',
    isbn: '9787115585161', publisher: '人民邮电出版社', publishDate: '2021-08-01',
    categoryId: 'cat_cs_pl', totalCount: 3, availableCount: 1, borrowCount: 13,
    intro: 'Rust官方入门书，系统讲解内存安全与并发编程。',
    cover: G('#f6d365', '#fda085'), location: 'A区-计算机-1架', price: 99, createDate: addDays(TODAY, -74),
  },
  {
    id: 'book_026', title: 'Java核心技术 卷I', author: 'Cay S. Horstmann',
    isbn: '9787111612547', publisher: '机械工业出版社', publishDate: '2019-12-01',
    categoryId: 'cat_cs_pl', totalCount: 5, availableCount: 4, borrowCount: 17,
    intro: 'Java开发经典入门教材，覆盖Java SE核心特性。',
    cover: G('#4facfe', '#00f2fe'), location: 'A区-计算机-2架', price: 119, createDate: addDays(TODAY, -72),
  },
  {
    id: 'book_027', title: 'MongoDB权威指南', author: 'Kristina Chodorow',
    isbn: '9787115309213', publisher: '人民邮电出版社', publishDate: '2014-09-01',
    categoryId: 'cat_cs_db', totalCount: 3, availableCount: 3, borrowCount: 7,
    intro: 'MongoDB官方文档核心作者编写的NoSQL数据库指南。',
    cover: G('#43e97b', '#38f9d7'), location: 'A区-计算机-3架', price: 69, createDate: addDays(TODAY, -70),
  },
  {
    id: 'book_028', title: 'PostgreSQL实战', author: '唐成',
    isbn: '9787111597670', publisher: '机械工业出版社', publishDate: '2018-10-01',
    categoryId: 'cat_cs_db', totalCount: 2, availableCount: 1, borrowCount: 6,
    intro: '深入讲解PostgreSQL运维与性能优化实战经验。',
    cover: G('#5ee7df', '#b490ca'), location: 'A区-计算机-3架', price: 79, createDate: addDays(TODAY, -68),
  },
  {
    id: 'book_029', title: '数据密集型应用系统设计', author: '[美] Martin Kleppmann',
    isbn: '9787115116356', publisher: '人民邮电出版社', publishDate: '2018-09-01',
    categoryId: 'cat_cs_db', totalCount: 4, availableCount: 1, borrowCount: 24,
    intro: '分布式数据系统设计圣经，涵盖数据存储、复制与一致性。',
    cover: G('#fa709a', '#fee140'), location: 'A区-计算机-3架', price: 108, createDate: addDays(TODAY, -66),
  },
  {
    id: 'book_030', title: '图解HTTP', author: '[日] 上野宣',
    isbn: '9787115328864', publisher: '人民邮电出版社', publishDate: '2014-05-01',
    categoryId: 'cat_cs_pl', totalCount: 4, availableCount: 2, borrowCount: 16,
    intro: '图文并茂讲解HTTP协议原理与Web安全基础。',
    cover: G('#a18cd1', '#fbc2eb'), location: 'A区-计算机-2架', price: 49, createDate: addDays(TODAY, -64),
  },
  {
    id: 'book_031', title: '统计学习方法', author: '李航',
    isbn: '9787302474869', publisher: '清华大学出版社', publishDate: '2017-06-01',
    categoryId: 'cat_cs_ai', totalCount: 4, availableCount: 2, borrowCount: 28,
    intro: '机器学习经典教材，系统讲解统计学习核心算法。',
    cover: G('#ff9a9e', '#fecfef'), location: 'A区-计算机-4架', price: 65, createDate: addDays(TODAY, -62),
  },
  {
    id: 'book_032', title: 'Pattern Recognition and Machine Learning', author: 'Christopher M. Bishop',
    isbn: '9787115240705', publisher: '人民邮电出版社', publishDate: '2011-12-01',
    categoryId: 'cat_cs_ai', totalCount: 2, availableCount: 1, borrowCount: 9,
    intro: 'PRML，贝叶斯学派机器学习权威著作。',
    cover: G('#30cfd0', '#330867'), location: 'A区-计算机-4架', price: 159, createDate: addDays(TODAY, -60),
  },
  {
    id: 'book_033', title: '强化学习', author: '[英] Richard S. Sutton',
    isbn: '9787115398460', publisher: '人民邮电出版社', publishDate: '2018-08-01',
    categoryId: 'cat_cs_ai', totalCount: 3, availableCount: 2, borrowCount: 12,
    intro: '强化学习领域奠基性教材，被业界誉为"强化学习圣经"。',
    cover: G('#84fab0', '#8fd3f4'), location: 'A区-计算机-4架', price: 89, createDate: addDays(TODAY, -58),
  },
  {
    id: 'book_034', title: '西游记', author: '吴承恩',
    isbn: '9787020008728', publisher: '人民文学出版社', publishDate: '1995-06-01',
    categoryId: 'cat_lit_cn', totalCount: 6, availableCount: 5, borrowCount: 38,
    intro: '中国古典四大名著之一，浪漫主义神魔小说巅峰之作。',
    cover: G('#d299c2', '#fef9d7'), location: 'B区-文学-1架', price: 55, createDate: addDays(TODAY, -145),
  },
  {
    id: 'book_035', title: '水浒传', author: '施耐庵',
    isbn: '9787020008728', publisher: '人民文学出版社', publishDate: '1997-08-01',
    categoryId: 'cat_lit_cn', totalCount: 5, availableCount: 3, borrowCount: 33,
    intro: '中国古典四大名著之一，描写北宋末年梁山英雄传奇。',
    cover: G('#ff8177', '#ff867a'), location: 'B区-文学-1架', price: 49, createDate: addDays(TODAY, -143),
  },
  {
    id: 'book_036', title: '活着', author: '余华',
    isbn: '9787506365437', publisher: '作家出版社', publishDate: '2012-08-01',
    categoryId: 'cat_lit_cn', totalCount: 4, availableCount: 0, borrowCount: 42,
    intro: '余华代表作，讲述福贵在时代洪流中坚韧活着的故事。',
    cover: G('#cfd9df', '#e2ebf0'), location: 'B区-文学-1架', price: 28, createDate: addDays(TODAY, -138),
  },
  {
    id: 'book_037', title: '平凡的世界', author: '路遥',
    isbn: '9787020042596', publisher: '人民文学出版社', publishDate: '2005-01-01',
    categoryId: 'cat_lit_cn', totalCount: 5, availableCount: 2, borrowCount: 44,
    intro: '茅盾文学奖作品，描绘改革开放时代青年的奋斗史诗。',
    cover: G('#f6d365', '#fda085'), location: 'B区-文学-1架', price: 78, createDate: addDays(TODAY, -136),
  },
  {
    id: 'book_038', title: '三体', author: '刘慈欣',
    isbn: '9787536693931', publisher: '重庆出版社', publishDate: '2008-01-01',
    categoryId: 'cat_lit_cn', totalCount: 6, availableCount: 1, borrowCount: 56,
    intro: '中国科幻里程碑之作，雨果奖获奖小说。',
    cover: G('#0ba360', '#3cba92'), location: 'B区-文学-1架', price: 36, createDate: addDays(TODAY, -134),
  },
  {
    id: 'book_039', title: '老人与海', author: '[美] 海明威',
    isbn: '9787544254090', publisher: '南海出版公司', publishDate: '2011-06-01',
    categoryId: 'cat_lit_fr', totalCount: 4, availableCount: 3, borrowCount: 22,
    intro: '海明威获诺贝尔文学奖代表作，硬汉精神的赞歌。',
    cover: G('#5ee7df', '#b490ca'), location: 'B区-文学-2架', price: 22, createDate: addDays(TODAY, -132),
  },
  {
    id: 'book_040', title: '罪与罚', author: '[俄] 陀思妥耶夫斯基',
    isbn: '9787553801748', publisher: '江苏译林出版社', publishDate: '2011-05-01',
    categoryId: 'cat_lit_fr', totalCount: 3, availableCount: 2, borrowCount: 14,
    intro: '陀思妥耶夫斯基心理小说杰作，探讨罪与救赎。',
    cover: G('#667eea', '#764ba2'), location: 'B区-文学-2架', price: 38, createDate: addDays(TODAY, -128),
  },
  {
    id: 'book_041', title: '傲慢与偏见', author: '[英] 简·奥斯汀',
    isbn: '9787553808708', publisher: '江苏译林出版社', publishDate: '2010-06-01',
    categoryId: 'cat_lit_fr', totalCount: 4, availableCount: 2, borrowCount: 26,
    intro: '简·奥斯汀经典爱情小说，描绘英国乡绅家庭婚姻百态。',
    cover: G('#ffecd2', '#fcb69f'), location: 'B区-文学-2架', price: 28, createDate: addDays(TODAY, -126),
  },
  {
    id: 'book_042', title: '宋词三百首', author: '[清] 朱孝臧 编',
    isbn: '9787101068402', publisher: '中华书局', publishDate: '2009-07-01',
    categoryId: 'cat_lit_po', totalCount: 4, availableCount: 4, borrowCount: 12,
    intro: '精选两宋经典词作，感受宋词婉约豪放之美。',
    cover: G('#fbc2eb', '#a6c1ee'), location: 'B区-文学-3架', price: 32, createDate: addDays(TODAY, -122),
  },
  {
    id: 'book_043', title: '人间词话', author: '王国维',
    isbn: '9787553801779', publisher: '江苏译林出版社', publishDate: '2010-08-01',
    categoryId: 'cat_lit_po', totalCount: 3, availableCount: 2, borrowCount: 15,
    intro: '王国维融汇中西的词学批评经典，提出"境界说"。',
    cover: G('#a8edea', '#fed6e3'), location: 'B区-文学-3架', price: 18, createDate: addDays(TODAY, -118),
  },
  {
    id: 'book_044', title: '资治通鉴', author: '司马光',
    isbn: '9787101003048', publisher: '中华书局', publishDate: '2009-07-01',
    categoryId: 'cat_his_cn', totalCount: 4, availableCount: 3, borrowCount: 19,
    intro: '中国第一部编年体通史巨著，鉴前世之兴衰。',
    cover: G('#a1c4fd', '#c2e9fb'), location: 'C区-历史-1架', price: 198, createDate: addDays(TODAY, -113),
  },
  {
    id: 'book_045', title: '万历十五年', author: '黄仁宇',
    isbn: '9787101056790', publisher: '中华书局', publishDate: '2007-01-01',
    categoryId: 'cat_his_cn', totalCount: 4, availableCount: 2, borrowCount: 31,
    intro: '黄仁宇大历史观代表作，剖析明代晚期政治社会。',
    cover: G('#f093fb', '#f5576c'), location: 'C区-历史-1架', price: 22, createDate: addDays(TODAY, -108),
  },
  {
    id: 'book_046', title: '中国近代史', author: '蒋廷黻',
    isbn: '9787544754044', publisher: '岳麓书社', publishDate: '2011-12-01',
    categoryId: 'cat_his_cn', totalCount: 3, availableCount: 2, borrowCount: 14,
    intro: '蒋廷黻精炼勾勒近代中国变迁脉络的史学经典。',
    cover: G('#fa709a', '#fee140'), location: 'C区-历史-1架', price: 25, createDate: addDays(TODAY, -105),
  },
  {
    id: 'book_047', title: '罗马帝国衰亡史', author: '[英] 爱德华·吉本',
    isbn: '9787100011096', publisher: '商务印书馆', publishDate: '1997-02-01',
    categoryId: 'cat_his_world', totalCount: 3, availableCount: 2, borrowCount: 11,
    intro: '西方史学不朽经典，描绘罗马帝国千年兴衰。',
    cover: G('#d4fc79', '#96e6a1'), location: 'C区-历史-2架', price: 88, createDate: addDays(TODAY, -102),
  },
  {
    id: 'book_048', title: '人类简史', author: '[以色列] 尤瓦尔·赫拉利',
    isbn: '9787508647357', publisher: '中信出版社', publishDate: '2014-11-01',
    categoryId: 'cat_his_world', totalCount: 5, availableCount: 1, borrowCount: 48,
    intro: '从认知革命到科学革命，重新审视人类发展历程。',
    cover: G('#ff9a9e', '#fecfef'), location: 'C区-历史-2架', price: 68, createDate: addDays(TODAY, -98),
  },
  {
    id: 'book_049', title: '未来简史', author: '[以色列] 尤瓦尔·赫拉利',
    isbn: '9787508672069', publisher: '中信出版社', publishDate: '2017-01-01',
    categoryId: 'cat_his_world', totalCount: 4, availableCount: 2, borrowCount: 29,
    intro: '赫拉利展望人类未来，思考智人将走向何方。',
    cover: G('#84fab0', '#8fd3f4'), location: 'C区-历史-2架', price: 68, createDate: addDays(TODAY, -96),
  },
  {
    id: 'book_050', title: '上帝掷骰子吗', author: '曹天元',
    isbn: '9787553808708', publisher: '辽宁教育出版社', publishDate: '2011-05-01',
    categoryId: 'cat_sci_phy', totalCount: 4, availableCount: 2, borrowCount: 23,
    intro: '通俗解读量子物理发展史，被誉为中国版"量子物理史话"。',
    cover: G('#0ba360', '#3cba92'), location: 'D区-科学-1架', price: 45, createDate: addDays(TODAY, -92),
  },
  {
    id: 'book_051', title: '从一到无穷大', author: '[美] 乔治·伽莫夫',
    isbn: '9787030063426', publisher: '科学出版社', publishDate: '2002-08-01',
    categoryId: 'cat_sci_phy', totalCount: 3, availableCount: 2, borrowCount: 17,
    intro: '伽莫夫经典科普作品，启迪科学思维的名篇。',
    cover: G('#30cfd0', '#330867'), location: 'D区-科学-1架', price: 28, createDate: addDays(TODAY, -88),
  },
  {
    id: 'book_052', title: '寂静的春天', author: '[美] 蕾切尔·卡逊',
    isbn: '9787544254090', publisher: '上海译文出版社', publishDate: '2011-06-01',
    categoryId: 'cat_sci_bio', totalCount: 3, availableCount: 2, borrowCount: 13,
    intro: '现代环境保护运动开山之作，警醒生态危机。',
    cover: G('#d4fc79', '#96e6a1'), location: 'D区-科学-2架', price: 25, createDate: addDays(TODAY, -85),
  },
  {
    id: 'book_053', title: '自私的基因', author: '[英] 理查德·道金斯',
    isbn: '9787508648781', publisher: '中信出版社', publishDate: '2012-09-01',
    categoryId: 'cat_sci_bio', totalCount: 4, availableCount: 2, borrowCount: 27,
    intro: '从基因视角重新解读进化论，颠覆对生命的认知。',
    cover: G('#43e97b', '#38f9d7'), location: 'D区-科学-2架', price: 38, createDate: addDays(TODAY, -82),
  },
  {
    id: 'book_054', title: '线性代数', author: '同济大学数学系',
    isbn: '9787040396638', publisher: '高等教育出版社', publishDate: '2014-07-01',
    categoryId: 'cat_sci_math', totalCount: 5, availableCount: 4, borrowCount: 21,
    intro: '高校通用线性代数教材，工科数学基础必读。',
    cover: G('#a1c4fd', '#c2e9fb'), location: 'D区-科学-3架', price: 32, createDate: addDays(TODAY, -78),
  },
  {
    id: 'book_055', title: '概率论与数理统计', author: '盛骤',
    isbn: '9787040238969', publisher: '高等教育出版社', publishDate: '2008-06-01',
    categoryId: 'cat_sci_math', totalCount: 4, availableCount: 3, borrowCount: 18,
    intro: '浙大版概率统计经典教材，工科考研必备。',
    cover: G('#a18cd1', '#fbc2eb'), location: 'D区-科学-3架', price: 35, createDate: addDays(TODAY, -75),
  },
  {
    id: 'book_056', title: '西方美术史', author: '[美] 房龙',
    isbn: '9787544251907', publisher: '北京出版社', publishDate: '2011-01-01',
    categoryId: 'cat_art_paint', totalCount: 3, availableCount: 2, borrowCount: 10,
    intro: '房龙笔下的西方美术发展史，图文并茂。',
    cover: G('#fbc2eb', '#a6c1ee'), location: 'E区-艺术-1架', price: 48, createDate: addDays(TODAY, -70),
  },
  {
    id: 'book_057', title: '艺术的故事', author: '[英] 贡布里希',
    isbn: '9787549550869', publisher: '广西美术出版社', publishDate: '2014-08-01',
    categoryId: 'cat_art_paint', totalCount: 3, availableCount: 1, borrowCount: 16,
    intro: '西方艺术史入门圣经，被誉为"艺术史的圣经"。',
    cover: G('#fdcbf1', '#e6dee9'), location: 'E区-艺术-1架', price: 280, createDate: addDays(TODAY, -68),
  },
  {
    id: 'book_058', title: '古典音乐入门', author: '[美] 菲尔·G·古尔丁',
    isbn: '9787108030444', publisher: '三联书店', publishDate: '2008-05-01',
    categoryId: 'cat_art_music', totalCount: 3, availableCount: 2, borrowCount: 11,
    intro: '系统介绍古典音乐史上最伟大作曲家及其作品。',
    cover: G('#cfd9df', '#e2ebf0'), location: 'E区-艺术-2架', price: 38, createDate: addDays(TODAY, -65),
  },
  {
    id: 'book_059', title: '吉他自学三月通', author: '刘传',
    isbn: '9787100030444', publisher: '南海出版公司', publishDate: '2010-08-01',
    categoryId: 'cat_art_music', totalCount: 4, availableCount: 3, borrowCount: 19,
    intro: '国内吉他自学经典教程，零基础三月入门。',
    cover: G('#f6d365', '#fda085'), location: 'E区-艺术-2架', price: 45, createDate: addDays(TODAY, -62),
  },
  {
    id: 'book_060', title: '算法导论', author: '[美] Thomas H. Cormen',
    isbn: '9787111407010', publisher: '机械工业出版社', publishDate: '2013-01-01',
    categoryId: 'cat_cs_pl', totalCount: 4, availableCount: 1, borrowCount: 32,
    intro: '计算机算法领域圣经级教材，MIT经典课程用书。',
    cover: G('#4facfe', '#00f2fe'), location: 'A区-计算机-2架', price: 128, createDate: addDays(TODAY, -58),
  },
  {
    id: 'book_061', title: '代码大全', author: '[美] Steve McConnell',
    isbn: '9787121022982', publisher: '电子工业出版社', publishDate: '2006-03-01',
    categoryId: 'cat_cs_pl', totalCount: 3, availableCount: 2, borrowCount: 15,
    intro: '软件构建的百科全书，工程师必读经典。',
    cover: G('#fa709a', '#fee140'), location: 'A区-计算机-2架', price: 98, createDate: addDays(TODAY, -55),
  },
  {
    id: 'book_062', title: '红楼梦人物论', author: '王昆仑',
    isbn: '9787020002207', publisher: '人民文学出版社', publishDate: '2006-06-01',
    categoryId: 'cat_lit_cn', totalCount: 2, availableCount: 2, borrowCount: 8,
    intro: '从人物视角解读红楼梦的经典学术著作。',
    cover: G('#d299c2', '#fef9d7'), location: 'B区-文学-1架', price: 30, createDate: addDays(TODAY, -50),
  },
];

/* ---------- 借阅记录 ---------- */
// 含 2 条已逾期未还（record_001、record_002）
export const borrowRecords = [
  {
    id: 'br_001', bookId: 'book_001', userId: 'user_s001',
    borrowDate: addDays(TODAY, -31), dueDate: addDays(TODAY, -1),
    returnDate: null, status: 'borrowing', overdue: true, renewCount: 0, overdueCleared: false,
  },
  {
    id: 'br_002', bookId: 'book_006', userId: 'user_s003',
    borrowDate: addDays(TODAY, -47), dueDate: addDays(TODAY, -17),
    returnDate: null, status: 'borrowing', overdue: true, renewCount: 1, overdueCleared: false,
  },
  {
    id: 'br_003', bookId: 'book_008', userId: 'user_s002',
    borrowDate: addDays(TODAY, -12), dueDate: addDays(TODAY, 8),
    returnDate: null, status: 'borrowing', overdue: false, renewCount: 0, overdueCleared: false,
  },
  {
    id: 'br_004', bookId: 'book_012', userId: 'user_s004',
    borrowDate: addDays(TODAY, -17), dueDate: addDays(TODAY, -2),
    returnDate: addDays(TODAY, -4), status: 'returned', overdue: false, renewCount: 0, overdueCleared: false,
  },
  {
    id: 'br_005', bookId: 'book_014', userId: 'user_s005',
    borrowDate: addDays(TODAY, -7), dueDate: addDays(TODAY, 13),
    returnDate: null, status: 'borrowing', overdue: false, renewCount: 0, overdueCleared: false,
  },
  {
    id: 'br_006', bookId: 'book_010', userId: 'user_s001',
    borrowDate: addDays(TODAY, -34), dueDate: addDays(TODAY, -4),
    returnDate: addDays(TODAY, -6), status: 'returned', overdue: false, renewCount: 0, overdueCleared: false,
  },
  {
    id: 'br_007', bookId: 'book_019', userId: 'user_s006',
    borrowDate: addDays(TODAY, -14), dueDate: addDays(TODAY, 1),
    returnDate: null, status: 'borrowing', overdue: false, renewCount: 0, overdueCleared: false,
  },
];

/* ---------- 罚款记录 ---------- */
// 罚款规则：0.5 元/天
export const fines = [
  {
    id: 'fine_001', borrowRecordId: 'br_001', userId: 'user_s001',
    amount: 0.5, days: 1, status: 'unpaid', createDate: TODAY, paidDate: null,
  },
  {
    id: 'fine_002', borrowRecordId: 'br_002', userId: 'user_s003',
    amount: 8.5, days: 17, status: 'unpaid', createDate: addDays(TODAY, -17), paidDate: null,
  },
];

/* ---------- 预约记录 ---------- */
export const reservations = [
  {
    id: 'rsv_001', bookId: 'book_002', userId: 'user_s002',
    queuePosition: 1, status: 'waiting', reserveDate: addDays(TODAY, -4), fulfilledDate: null,
  },
  {
    id: 'rsv_002', bookId: 'book_016', userId: 'user_s005',
    queuePosition: 1, status: 'waiting', reserveDate: addDays(TODAY, -2), fulfilledDate: null,
  },
  {
    id: 'rsv_003', bookId: 'book_006', userId: 'user_s004',
    queuePosition: 2, status: 'waiting', reserveDate: addDays(TODAY, -3), fulfilledDate: null,
  },
];

/* ---------- 自习室 ---------- */
export const studyRooms = [
  { id: 'room_1', name: '一楼自习室', location: 'A栋1层', totalSeats: 6 },
  { id: 'room_2', name: '二楼静音自习室', location: 'A栋2层', totalSeats: 4 },
];

/* ---------- 座位 ---------- */
export const seats = [
  // 一楼自习室 A1-A6
  { id: 'seat_1', roomId: 'room_1', seatNo: 'A1', status: 'free', currentUser: null, reserveTime: null, checkInTime: null, awayTime: null },
  { id: 'seat_2', roomId: 'room_1', seatNo: 'A2', status: 'in-use', currentUser: 'user_s001', reserveTime: `${TODAY}T08:00`, checkInTime: `${TODAY}T08:30`, awayTime: null },
  { id: 'seat_3', roomId: 'room_1', seatNo: 'A3', status: 'reserved', currentUser: 'user_s002', reserveTime: `${TODAY}T09:00`, checkInTime: null, awayTime: null },
  { id: 'seat_4', roomId: 'room_1', seatNo: 'A4', status: 'away', currentUser: 'user_s003', reserveTime: `${TODAY}T08:00`, checkInTime: `${TODAY}T08:20`, awayTime: `${TODAY}T09:00` },
  { id: 'seat_5', roomId: 'room_1', seatNo: 'A5', status: 'free', currentUser: null, reserveTime: null, checkInTime: null, awayTime: null },
  { id: 'seat_6', roomId: 'room_1', seatNo: 'A6', status: 'in-use', currentUser: 'user_s005', reserveTime: `${TODAY}T10:00`, checkInTime: `${TODAY}T10:15`, awayTime: null },
  // 二楼静音自习室 B1-B4
  { id: 'seat_7', roomId: 'room_2', seatNo: 'B1', status: 'free', currentUser: null, reserveTime: null, checkInTime: null, awayTime: null },
  { id: 'seat_8', roomId: 'room_2', seatNo: 'B2', status: 'in-use', currentUser: 'user_s006', reserveTime: `${TODAY}T08:30`, checkInTime: `${TODAY}T08:45`, awayTime: null },
  { id: 'seat_9', roomId: 'room_2', seatNo: 'B3', status: 'free', currentUser: null, reserveTime: null, checkInTime: null, awayTime: null },
  { id: 'seat_10', roomId: 'room_2', seatNo: 'B4', status: 'reserved', currentUser: 'user_s004', reserveTime: `${TODAY}T14:00`, checkInTime: null, awayTime: null },
];

/* ---------- 座位预约 ---------- */
export const seatReservations = [
  {
    id: 'sr_001', seatId: 'seat_2', userId: 'user_s001', roomId: 'room_1',
    reserveDate: TODAY, startTime: '08:00', endTime: '18:00', status: 'checked-in',
    checkInTime: `${TODAY}T08:30`, checkOutTime: null,
  },
  {
    id: 'sr_002', seatId: 'seat_3', userId: 'user_s002', roomId: 'room_1',
    reserveDate: TODAY, startTime: '09:00', endTime: '12:00', status: 'reserved',
    checkInTime: null, checkOutTime: null,
  },
  {
    id: 'sr_003', seatId: 'seat_10', userId: 'user_s004', roomId: 'room_2',
    reserveDate: TODAY, startTime: '14:00', endTime: '18:00', status: 'reserved',
    checkInTime: null, checkOutTime: null,
  },
];

/* ---------- 采购记录 ---------- */
export const purchases = [
  {
    id: 'pur_001', bookId: 'book_006', title: '机器学习实战', author: 'Peter Harrington',
    isbn: '9787115317220', quantity: 2, unitPrice: 69, totalAmount: 138,
    supplier: '新华书店', purchaseDate: addDays(TODAY, -60), operator: 'user_admin',
  },
  {
    id: 'pur_002', bookId: null, title: 'Rust程序设计语言', author: 'Steve Klabnik',
    isbn: '9787115585161', quantity: 3, unitPrice: 99, totalAmount: 297,
    supplier: '当当网', purchaseDate: addDays(TODAY, -15), operator: 'user_admin',
  },
  {
    id: 'pur_003', bookId: 'book_012', title: '唐诗三百首', author: '蘅塘退士',
    isbn: '9787101075408', quantity: 5, unitPrice: 25, totalAmount: 125,
    supplier: '京东图书', purchaseDate: addDays(TODAY, -75), operator: 'user_admin',
  },
];

/* ---------- 反馈 ---------- */
export const feedbacks = [
  {
    id: 'fb_001', userId: 'user_s001', type: 'suggestion',
    title: '建议增加自习室座位', content: '期末临近，一楼自习室经常满座，建议开放更多自习空间。',
    status: 'pending', submitDate: addDays(TODAY, -12), adminReply: null, replyDate: null,
  },
  {
    id: 'fb_002', userId: 'user_s002', type: 'bug',
    title: '借阅记录显示异常', content: '学生端借阅记录页面有时无法加载历史记录，刷新后恢复。',
    status: 'processing', submitDate: addDays(TODAY, -7), adminReply: null, replyDate: null,
  },
  {
    id: 'fb_003', userId: 'user_s003', type: 'complaint',
    title: '自习室空调温度过低', content: '二楼静音自习室空调温度设定过低，长时间学习容易感冒。',
    status: 'resolved', submitDate: addDays(TODAY, -14), adminReply: '已联系物业调整空调温度至26度，感谢反馈。',
    replyDate: addDays(TODAY, -13),
  },
];

/* ---------- 通知 ---------- */
export const notifications = [
  {
    id: 'ntf_001', userId: 'user_s001', type: 'overdue',
    title: '借阅逾期提醒', content: '您借阅的《JavaScript高级程序设计》已逾期1天，请尽快归还。',
    isRead: false, createDate: TODAY, link: '/student/borrow',
  },
  {
    id: 'ntf_002', userId: 'user_s003', type: 'overdue',
    title: '借阅逾期提醒', content: '您借阅的《机器学习实战》已逾期17天，累计产生罚款8.5元。',
    isRead: false, createDate: addDays(TODAY, -17), link: '/student/fine',
  },
  {
    id: 'ntf_003', userId: 'user_s002', type: 'book-available',
    title: '预约图书到馆提醒', content: '您预约的《Python编程从入门到实践》已有复本归还，请于3日内前来借阅。',
    isRead: false, createDate: addDays(TODAY, -1), link: '/student/reservation',
  },
  {
    id: 'ntf_004', userId: 'user_s003', type: 'feedback-reply',
    title: '反馈回复通知', content: '您的反馈"自习室空调温度过低"已处理，请查看回复。',
    isRead: false, createDate: addDays(TODAY, -13), link: '/student/feedback',
  },
  {
    id: 'ntf_005', userId: 'user_s001', type: 'seat-warning',
    title: '座位暂离超时提醒', content: '您的座位A2暂离已超过规定时间，请尽快返回，否则座位将被释放。',
    isRead: true, createDate: addDays(TODAY, -2), link: '/student/study-room',
  },
];

/* ---------- 种子数据汇总 ---------- */
const seedData = {
  users,
  memberLevels,
  categories,
  books,
  borrowRecords,
  fines,
  reservations,
  studyRooms,
  seats,
  seatReservations,
  purchases,
  feedbacks,
  notifications,
};

export default seedData;
