export type Lang = 'zh' | 'en';

export interface UiCopy {
  brandSub: string;
  brandAriaTop: string;
  brandAriaBack: string;
  themeDark: string;
  themeLight: string;
  themeAriaToDark: string;
  themeAriaToLight: string;
  langLabel: string;
  langAria: string;
  indexBtnPrefix: string;
  indexBtnAria: (done: number, total: number) => string;

  // Hero
  heroSerial: string;
  heroTitle: string;
  heroStudio: string;
  heroDesc: string;
  heroAxis: string;
  heroLatent: string;
  heroBarDesc: string;
  heroDonePrefix: string;
  heroStartCta: string;

  // Chapter Band
  bandCode: string;
  bandTitle: string;
  bandSub: string;

  // Spread
  spreadEyebrow: string;
  spreadHeading: string;
  spreadSub: string;
  spreadStepsUnit: string;
  spreadTotalLabel: string;
  spreadTotalUnit: string;
  spreadStartFirst: string;
  spreadContinue: (title: string) => string;
  spreadFigPrefix: string;
  spreadDone: string;
  spreadStepsCount: (n: number) => string;

  // Catalog
  catalogEyebrow: string;
  catalogHeading: string;
  catalogAll: string;
  catalogFilterAria: string;
  catalogProgress: string;
  catalogCardDone: string;
  catalogCardStep: (cur: number, total: number) => string;
  catalogCardSteps: (total: number) => string;
  catalogReview: string;
  catalogContinue: string;
  catalogEnter: string;
  catalogHoverCta: string;

  // Footer
  footerBrand: string;
  footerModules: (n: number) => string;
  footerTop: string;

  // Drawer
  drawerTitle: string;
  drawerClose: string;
  drawerCloseAria: string;
  drawerModules: (n: number) => string;
  drawerCompleted: string;
  drawerDoneBadge: string;
  drawerStepBadge: (cur: string, total: string) => string;
  drawerStepsBadge: (n: number) => string;
  drawerCompletion: string;
  drawerEnter: (title: string) => string;
  drawerContinue: (title: string) => string;
  drawerReset: string;

  // LabStage
  stageAutoplay: string;
  stageBench: string;
  stageStepLabel: string;
  stageLabPrefix: string;
  stageBack: string;
  stageScriptPrefix: (stepNum: string) => string;
  specModule: string;
  specStep: string;
  specStatus: string;
  specDone: string;
  specInProgress: string;
  specPlayback: string;
  specSpeedUnit: (s: number) => string;
  manifestHead: string;
  manifestActive: string;
  ctrlReset: string;
  ctrlPrev: string;
  ctrlPlay: string;
  ctrlPause: string;
  ctrlReplay: string;
  ctrlNext: string;
  ctrlSpeedAria: string;
  kbdHint: string;
  nextLesson: (title: string) => string;
  backCatalog: string;
}

export const UI_COPY: Record<Lang, UiCopy> = {
  zh: {
    brandSub: 'Graphia AI',
    brandAriaTop: 'Graphia AI · 返回顶部',
    brandAriaBack: '返回课程目录',
    themeDark: '深炭',
    themeLight: '纸墨',
    themeAriaToDark: '切换至深炭暗色主题',
    themeAriaToLight: '切换至纸墨浅色主题',
    langLabel: '中 / EN',
    langAria: 'Switch to English',
    indexBtnPrefix: '目录',
    indexBtnAria: (done, total) => `打开实验目录，已完成 ${done} / ${total} 门课程`,

    heroSerial: '图解专著 // 07 个交互实验',
    heroTitle: '图解大语言模型',
    heroStudio: 'GRAPHIA AI · 原理解析工坊',
    heroDesc: '通过可实时调节参数的交互实验，直观拆解词元采样、注意力路由、缓存压缩与强化推理。',
    heroAxis: '主轴 // 张量与注意力',
    heroLatent: '潜空间 // 576—32768 维',
    heroBarDesc: '浏览全部 7 门可交互原理解析实验',
    heroDonePrefix: '已完成',
    heroStartCta: '开始实验 →',

    bandCode: '第一部分',
    bandTitle: '核心架构脉络',
    bandSub: '基础原理路径',

    spreadEyebrow: '核心路径 // 01—04',
    spreadHeading: '从生成到架构演进',
    spreadSub: '沿着自回归采样、注意力分配、混合专家稀疏路由与多头潜注意力缓存压缩四条主线，建立现代大模型的结构直觉。',
    spreadStepsUnit: '步',
    spreadTotalLabel: '核心实验总步数',
    spreadTotalUnit: '步',
    spreadStartFirst: '从第一课开始',
    spreadContinue: (title) => `继续：${title}`,
    spreadFigPrefix: '图',
    spreadDone: '已完成 ✓',
    spreadStepsCount: (n) => `${n} 个步骤`,

    catalogEyebrow: '第二部分 // 全部课程',
    catalogHeading: '全部交互实验',
    catalogAll: '全部课程',
    catalogFilterAria: '筛选课程',
    catalogProgress: '进度',
    catalogCardDone: '已完成',
    catalogCardStep: (cur, total) => `第 ${cur}/${total} 步`,
    catalogCardSteps: (total) => `${total} 个步骤`,
    catalogReview: '回顾实验',
    catalogContinue: '继续实验',
    catalogEnter: '进入实验',
    catalogHoverCta: '进入 →',

    footerBrand: 'GRAPHIA AI // 原理解析实验室',
    footerModules: (n) => `${String(n).padStart(2, '0')} 个交互实验`,
    footerTop: '返回顶部',

    drawerTitle: '实验目录',
    drawerClose: '关闭',
    drawerCloseAria: '关闭实验目录',
    drawerModules: (n) => `共 ${String(n).padStart(2, '0')} 门实验`,
    drawerCompleted: '已完成',
    drawerDoneBadge: '已完成',
    drawerStepBadge: (cur, total) => `第 ${cur}/${total} 步`,
    drawerStepsBadge: (n) => `${n} 步`,
    drawerCompletion: '学习完成度',
    drawerEnter: (title) => `进入：${title}`,
    drawerContinue: (title) => `继续：${title}`,
    drawerReset: '重置',

    stageAutoplay: '自动播放',
    stageBench: '交互实验台',
    stageStepLabel: '步骤',
    stageLabPrefix: '实验',
    stageBack: '返回目录 [ESC]',
    stageScriptPrefix: (stepNum) => `第 ${stepNum} 步`,
    specModule: '课程编号',
    specStep: '当前步骤',
    specStatus: '学习状态',
    specDone: '已完成 ✓',
    specInProgress: '进行中',
    specPlayback: '播放倍速',
    specSpeedUnit: (s) => `${s}× 速率`,
    manifestHead: '步骤清单',
    manifestActive: '当前',
    ctrlReset: '重置',
    ctrlPrev: '上一步',
    ctrlPlay: '播放',
    ctrlPause: '暂停',
    ctrlReplay: '重播',
    ctrlNext: '下一步',
    ctrlSpeedAria: '播放速度',
    kbdHint: '空格 播放/暂停 · ← → 切换 · ESC 目录',
    nextLesson: (title) => `下一课：${title}`,
    backCatalog: '返回课程目录',
  },
  en: {
    brandSub: 'Graphia AI',
    brandAriaTop: 'Graphia AI · Back to top',
    brandAriaBack: 'Back to catalog',
    themeDark: 'CARBON',
    themeLight: 'PAPER',
    themeAriaToDark: 'Switch to Carbon dark mode',
    themeAriaToLight: 'Switch to Paper light mode',
    langLabel: 'EN / 中',
    langAria: '切换为中文',
    indexBtnPrefix: 'LABS',
    indexBtnAria: (done, total) => `Open lab index, ${done} of ${total} completed`,

    heroSerial: 'MONOGRAPH // 07 INTERACTIVE LABS',
    heroTitle: 'Visualizing LLMs',
    heroStudio: 'GRAPHIA AI · MECHANISM STUDIO',
    heroDesc: 'Interactive experiments with live parameters to demystify token sampling, attention routing, KV compression, and RL reasoning.',
    heroAxis: 'AXIS // TENSOR & ATTENTION',
    heroLatent: 'LATENT // 576—32768 DIM',
    heroBarDesc: 'Explore all 7 interactive LLM mechanism labs',
    heroDonePrefix: 'DONE',
    heroStartCta: 'Start Lab →',

    bandCode: 'SECTION 01',
    bandTitle: 'Core Mechanisms',
    bandSub: 'ARCHITECTURE',

    spreadEyebrow: 'PATHWAY // 01—04',
    spreadHeading: 'From Generation to Scale',
    spreadSub: 'Follow autoregressive sampling, attention weighting, MoE sparse routing, and MLA latent compression to build end-to-end intuition.',
    spreadStepsUnit: 'STEPS',
    spreadTotalLabel: 'CORE LAB STEPS',
    spreadTotalUnit: 'STEPS',
    spreadStartFirst: 'Start Lesson 01',
    spreadContinue: (title) => `Continue: ${title}`,
    spreadFigPrefix: 'FIG.',
    spreadDone: 'Done ✓',
    spreadStepsCount: (n) => `${n} steps`,

    catalogEyebrow: 'SECTION 02 // ALL MODULES',
    catalogHeading: 'All Interactive Labs',
    catalogAll: 'All Labs',
    catalogFilterAria: 'Filter labs',
    catalogProgress: 'Progress',
    catalogCardDone: 'Done',
    catalogCardStep: (cur, total) => `Step ${cur}/${total}`,
    catalogCardSteps: (total) => `${String(total).padStart(2, '0')} STEPS`,
    catalogReview: 'Review Lab',
    catalogContinue: 'Resume Lab',
    catalogEnter: 'Open Lab',
    catalogHoverCta: 'LAUNCH →',

    footerBrand: 'GRAPHIA AI // MECHANISM LAB',
    footerModules: (n) => `${String(n).padStart(2, '0')} INTERACTIVE MODULES`,
    footerTop: 'TOP',

    drawerTitle: 'LAB INDEX',
    drawerClose: 'ESC',
    drawerCloseAria: 'Close lab index',
    drawerModules: (n) => `MODULES // ${String(n).padStart(2, '0')}`,
    drawerCompleted: 'COMPLETED',
    drawerDoneBadge: 'DONE',
    drawerStepBadge: (cur, total) => `STEP ${cur}/${total}`,
    drawerStepsBadge: (n) => `${n} STEPS`,
    drawerCompletion: 'OVERALL COMPLETION',
    drawerEnter: (title) => `Open: ${title}`,
    drawerContinue: (title) => `Resume: ${title}`,
    drawerReset: 'Reset',

    stageAutoplay: 'AUTOPLAY',
    stageBench: 'INTERACTIVE BENCH',
    stageStepLabel: 'STEP',
    stageLabPrefix: 'LAB',
    stageBack: 'Catalog [ESC]',
    stageScriptPrefix: (stepNum) => `STEP ${stepNum}`,
    specModule: 'MODULE',
    specStep: 'CURRENT STEP',
    specStatus: 'STATUS',
    specDone: 'Completed ✓',
    specInProgress: 'In Progress',
    specPlayback: 'PLAYBACK',
    specSpeedUnit: (s) => `${s}× Speed`,
    manifestHead: 'STEP SEQUENCE',
    manifestActive: 'ACTIVE',
    ctrlReset: 'Reset',
    ctrlPrev: 'Prev',
    ctrlPlay: 'Play',
    ctrlPause: 'Pause',
    ctrlReplay: 'Replay',
    ctrlNext: 'Next',
    ctrlSpeedAria: 'Playback speed',
    kbdHint: 'SPACE Play/Pause · ← → Step · ESC Catalog',
    nextLesson: (title) => `Next: ${title}`,
    backCatalog: 'Back to Catalog',
  },
};
