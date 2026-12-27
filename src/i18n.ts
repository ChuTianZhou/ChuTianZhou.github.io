export type Lang = 'en' | 'zh';

// Assembled at runtime to avoid exposing raw addresses to static HTML scrapers
export const CONTACT = {
  email: ['zhouchti', 'hnu.edu.cn'].join('@'),
  wechat: ['zct', '15931174266'].join(''),
  orcid: '0009-0002-8850-5494',
  orcidUrl: 'https://orcid.org/0009-0002-8850-5494',
  githubUrl: 'https://github.com/ChuTianZhou',
  isgroupUrl: 'https://hnu-mingjiecai.github.io/',
  advisorUrl: 'https://grzy.hnu.edu.cn/site/index/caimingjie',
  schoolUrl: 'https://math.hnu.edu.cn/',
  paperUrl: 'https://doi.org/10.1016/j.knosys.2026.115717',
  eacfsUrl: 'https://github.com/ChuTianZhou/EACFS',
  grafagentUrl: 'https://github.com/ChuTianZhou/GraAgent',
} as const;

export const BIB = `@article{cai2026elastic,
  title={Elastic Agents in Cooperative Feature Selection through Multi-Agent Reinforcement Learning},
  author={Cai, Mingjie and Zhou, Chutian and Huang, Chaoqun and Zhan, Jiaxin and Fujita, Hamido},
  journal={Knowledge-Based Systems},
  volume={340},
  pages={115717},
  year={2026},
  publisher={Elsevier},
  doi={10.1016/j.knosys.2026.115717}
}`;

export type Dict = {
  title: string;
  htmlLang: string;
  nav: {
    about: string;
    research: string;
    journey: string;
    works: string;
    contact: string;
  };
  hero: {
    pill: string;
    coord: string;
    leadPrefix: string;
    leadEm: string;
    scroll: string;
    hintHtml: string;
    typerWords: string[];
  };
  about: {
    label: string;
    headingHtml: string;
    bio1Html: string;
    bio2Html: string;
    cardRoleLabel: string;
    cardRole: string;
    cardBornLabel: string;
    cardBaseLabel: string;
    cardBase: string;
    chipEmail: string;
    chipMailto: string;
    chipWechat: string;
    chipAdvisor: string;
    chipSchool: string;
  };
  marquee: string[];
  research: {
    label: string;
    heading: string;
    cards: Array<{
      title: string;
      desc: string;
      tags: string[];
    }>;
  };
  journey: {
    label: string;
    heading: string;
    items: Array<{
      when: string;
      badge?: string;
      title: string;
      sub: string;
      desc: string;
    }>;
  };
  works: {
    label: string;
    heading: string;
    journalBadge: string;
    copyBib: string;
    grafDesc: string;
    eacfsDesc: string;
  };
  contact: {
    label: string;
    headingHtml: string;
    emailTitle: string;
    emailSub: string;
    wechatTitle: string;
    wechatSub: string;
    orcidTitle: string;
    githubTitle: string;
    advisorTitle: string;
    advisorSub: string;
    isgroupTitle: string;
    isgroupSub: string;
    termPlaceholder: string;
    termTip: string;
  };
  footer: {
    copy: string;
    tech: string;
    top: string;
  };
  toast: {
    bib: string;
    email: string;
    wechat: string;
    rainbowOn: string;
    rainbowOff: string;
    langSwitched: string;
  };
};

export const I18N: Record<Lang, Dict> = {
  en: {
    title: 'Chutian Zhou (周楚天) · Ph.D. Student @ Hunan University',
    htmlLang: 'en',
    nav: {
      about: 'About',
      research: 'Research',
      journey: 'Journey',
      works: 'Works',
      contact: 'Contact',
    },
    hero: {
      pill: 'Ph.D. Student · School of Mathematics, Hunan University',
      coord: '28.18°N 112.94°E · CHANGSHA',
      leadPrefix: 'Teaching agents to decide ',
      leadEm: 'what matters',
      scroll: 'SCROLL',
      hintHtml: '[ move · click · or type <kbd>z</kbd><kbd>c</kbd><kbd>t</kbd> ]',
      typerWords: [
        'reinforcement learning',
        'multi-agent cooperation',
        'granular computing',
        'feature selection',
        'hierarchical policies',
      ],
    },
    about: {
      label: 'ABOUT',
      headingHtml: 'Exploring <span class="grad">intelligent decisions</span><br />at Hunan University.',
      bio1Html:
        'Member of <a class="inline-link" href="https://hnu-mingjiecai.github.io/" target="_blank" rel="noopener noreferrer"><b>ISGroup</b></a>, advised by <a class="inline-link" href="https://grzy.hnu.edu.cn/site/index/caimingjie" target="_blank" rel="noopener noreferrer"><b>Prof. Mingjie Cai</b></a>. Currently a Ph.D. student in Applied Mathematics at the <a class="inline-link" href="https://math.hnu.edu.cn/" target="_blank" rel="noopener noreferrer"><b>School of Mathematics, Hunan University</b></a>. Previously received my B.S. from <b>Hebei University of Science and Technology</b> (2020–2024) and M.S. from <b>Hunan University</b> (2024–2026).',
      bio2Html:
        'My research lives where <b>reinforcement learning</b> meets <b>granular computing</b>: building cooperative and hierarchical agents that learn <em>which features matter</em> — globally, and even sample by sample.',
      cardRoleLabel: 'ROLE',
      cardRole: 'Ph.D. Student',
      cardBornLabel: 'BORN',
      cardBaseLabel: 'BASE',
      cardBase: 'Changsha',
      chipEmail: 'Copy Email',
      chipMailto: 'Send',
      chipWechat: 'WeChat',
      chipAdvisor: 'Prof. Mingjie Cai',
      chipSchool: 'School of Math, HNU',
    },
    marquee: [
      'Multi-Agent RL',
      'Feature Selection',
      'Granular Computing',
      'Hierarchical PPO',
      'Sample-wise Selection',
      'Information Granules',
    ],
    research: {
      label: 'RESEARCH',
      heading: 'Research Interests',
      cards: [
        {
          title: 'Multi-Agent Reinforcement Learning',
          desc: 'Cooperative agents that negotiate and share credit — each agent owns a slice of the decision, while the team optimizes the whole.',
          tags: ['MARL', 'Cooperation', 'Credit Assignment'],
        },
        {
          title: 'Feature Selection',
          desc: 'From elastic agent populations to sample-wise selectors: finding compact, informative feature subsets in high-dimensional data.',
          tags: ['Elastic Agents', 'Sample-wise', 'High-Dim Data'],
        },
        {
          title: 'Granular Computing',
          desc: 'Dependency-aware information granules that compress raw features into reusable, interpretable building blocks for learning.',
          tags: ['Information Granules', 'Conditional Dependence', 'Interpretability'],
        },
        {
          title: 'Hierarchical Policy Learning',
          desc: 'Hierarchical PPO experts that first pick granules, then the features inside them — decisions made at the right level of abstraction.',
          tags: ['Hierarchical RL', 'PPO', 'Mixture of Experts'],
        },
      ],
    },
    journey: {
      label: 'JOURNEY',
      heading: 'The Journey',
      items: [
        {
          when: '2002.04.01',
          title: 'Hello, World.',
          sub: 'Agent initialized',
          desc: 'Random seed fixed. Exploration phase begins.',
        },
        {
          when: '2020 – 2024 · B.S.',
          title: 'Hebei University of Science and Technology',
          sub: 'College of Science · Information and Computing Science',
          desc: 'Built the foundations — mathematics, programming, and a growing curiosity for machine learning.',
        },
        {
          when: '2024 – 2026 · M.S.',
          title: 'Hunan University',
          sub: 'School of Mathematics · Applied Mathematics',
          desc: 'Joined ISGroup under Prof. Mingjie Cai and started research on multi-agent reinforcement learning for feature selection.',
        },
        {
          when: '2026 – PRESENT · PH.D.',
          badge: 'IN PROGRESS',
          title: 'Hunan University',
          sub: 'School of Mathematics · Applied Mathematics',
          desc: 'Pushing toward dependency-aware granular computing, hierarchical policies, and sample-wise decision making.',
        },
      ],
    },
    works: {
      label: 'SELECTED WORKS',
      heading: 'Publications & Code',
      journalBadge: 'JOURNAL',
      copyBib: 'Copy BibTeX',
      grafDesc:
        'Dependency-aware granular computing with hierarchical reinforcement learning for sample-wise feature selection.',
      eacfsDesc:
        'Official implementation of Elastic Agents in Cooperative Feature Selection — agents, environment and models.',
    },
    contact: {
      label: 'CONTACT',
      headingHtml: 'Let’s build something <span class="grad">intelligent.</span>',
      emailTitle: 'Email',
      emailSub: 'Click to copy',
      wechatTitle: 'WeChat',
      wechatSub: 'Click to copy ID',
      orcidTitle: 'ORCID',
      githubTitle: 'GitHub',
      advisorTitle: 'Advisor',
      advisorSub: 'Prof. Mingjie Cai · HNU ↗',
      isgroupTitle: 'ISGroup',
      isgroupSub: 'Team homepage ↗',
      termPlaceholder: 'Type a command (try "help") and press Enter...',
      termTip: 'Interactive shell · type or click a command below',
    },
    footer: {
      copy: '© 2026 Chutian Zhou · 周楚天',
      tech: 'Hand-crafted with WebGL2 · Canvas · zero frameworks',
      top: 'Back to top ↑',
    },
    toast: {
      bib: 'BibTeX copied to clipboard',
      email: `Email copied: ${CONTACT.email}`,
      wechat: `WeChat ID copied: ${CONTACT.wechat}`,
      rainbowOn: 'Rainbow mode: ON · Easter egg unlocked',
      rainbowOff: 'Rainbow mode: OFF',
      langSwitched: 'Switched to English',
    },
  },
  zh: {
    title: '周楚天 Chutian Zhou · 湖南大学数学学院博士在读',
    htmlLang: 'zh-CN',
    nav: {
      about: '关于',
      research: '研究',
      journey: '经历',
      works: '成果',
      contact: '联系',
    },
    hero: {
      pill: '湖南大学数学学院 · 博士在读',
      coord: '28.18°N 112.94°E · 长沙',
      leadPrefix: '让智能体学会判断',
      leadEm: '真正重要的特征',
      scroll: '向下滚动',
      hintHtml: '[ 划动 · 点击 · 或敲击 <kbd>z</kbd><kbd>c</kbd><kbd>t</kbd> ]',
      typerWords: [
        '多智能体强化学习',
        '高维特征选择',
        '依赖感知粒计算',
        '分层策略优化',
        '样本级自适应选择',
      ],
    },
    about: {
      label: 'ABOUT · 关于',
      headingHtml: '在湖南大学探索<br /><span class="grad">智能决策的边界。</span>',
      bio1Html:
        '<a class="inline-link" href="https://grzy.hnu.edu.cn/site/index/caimingjie" target="_blank" rel="noopener noreferrer"><b>蔡明杰教授</b></a>团队（<a class="inline-link" href="https://hnu-mingjiecai.github.io/" target="_blank" rel="noopener noreferrer"><b>ISGroup</b></a>）成员，<a class="inline-link" href="https://math.hnu.edu.cn/" target="_blank" rel="noopener noreferrer"><b>湖南大学数学学院</b></a>应用数学专业在读博士生。本科毕业于<b>河北科技大学理学院</b>信息与计算科学专业（2020–2024），硕士毕业于<b>湖南大学数学学院</b>应用数学专业（2024–2026）。',
      bio2Html:
        '研究聚焦于<b>强化学习</b>与<b>粒计算</b>的交叉领域：构建协同式与分层式智能体，让模型从全局乃至每个独立样本出发，自主识别<em>真正关键的特征</em>。',
      cardRoleLabel: '身份',
      cardRole: '博士在读',
      cardBornLabel: '出生',
      cardBaseLabel: '坐标',
      cardBase: '长沙',
      chipEmail: '复制邮箱',
      chipMailto: '发邮件',
      chipWechat: '微信',
      chipAdvisor: '导师 · 蔡明杰教授',
      chipSchool: '湖南大学数学学院',
    },
    marquee: [
      '多智能体强化学习',
      '特征选择',
      '粒计算',
      '分层 PPO',
      '样本级选择',
      '信息粒构建',
    ],
    research: {
      label: 'RESEARCH · 研究方向',
      heading: '研究方向',
      cards: [
        {
          title: '多智能体强化学习',
          desc: '通过协同博弈与信用分配机制，让多个智能体分工负责局部决策，共同优化全局目标。',
          tags: ['MARL', '协同决策', '信用分配'],
        },
        {
          title: '特征选择',
          desc: '从弹性智能体群体到样本级选择器，在高维复杂数据中发掘紧凑且高信息量的特征子集。',
          tags: ['弹性智能体', '样本级选择', '高维数据'],
        },
        {
          title: '粒计算',
          desc: '构建依赖感知的信息粒结构，将原始特征压缩为可复用、具可解释性的计算基元。',
          tags: ['信息粒', '条件依赖', '可解释性'],
        },
        {
          title: '分层策略学习',
          desc: '采用分层 PPO 专家策略，先选粒、再选粒内特征，在恰当的抽象层级完成高效决策。',
          tags: ['分层强化学习', 'PPO', '混合专家'],
        },
      ],
    },
    journey: {
      label: 'JOURNEY · 求学之路',
      heading: '求学之路',
      items: [
        {
          when: '2002.04.01',
          title: 'Hello, World.',
          sub: '出生 · 一个 agent 被初始化',
          desc: '随机种子固定，探索阶段正式开启。',
        },
        {
          when: '2020 – 2024 · 本科',
          title: '河北科技大学',
          sub: '理学院 · 信息与计算科学',
          desc: '打下数学分析、计算方法与编程基础，开始萌生对机器学习的浓厚兴趣。',
        },
        {
          when: '2024 – 2026 · 硕士',
          title: '湖南大学',
          sub: '数学学院 · 应用数学',
          desc: '加入蔡明杰教授领导的 ISGroup，深入开展基于多智能体强化学习的特征选择研究。',
        },
        {
          when: '2026 – 至今 · 博士',
          badge: '在读',
          title: '湖南大学',
          sub: '数学学院 · 应用数学',
          desc: '继续围绕依赖感知粒计算、分层策略优化与样本级智能决策展开前沿探索。',
        },
      ],
    },
    works: {
      label: 'SELECTED WORKS · 代表成果',
      heading: '论文与开源代码',
      journalBadge: '期刊论文',
      copyBib: '复制 BibTeX',
      grafDesc: '依赖感知粒计算与分层强化学习结合的样本级特征选择框架（GraFAgent 官方开源实现）。',
      eacfsDesc: 'KBS 2026 论文《基于多智能体强化学习的弹性协同特征选择》官方实现，含智能体、环境与模型模块。',
    },
    contact: {
      label: 'CONTACT · 联系',
      headingHtml: '期待交流与<span class="grad">灵感碰撞。</span>',
      emailTitle: '学术邮箱',
      emailSub: '点击复制',
      wechatTitle: '微信',
      wechatSub: '点击复制微信号',
      orcidTitle: 'ORCID',
      githubTitle: 'GitHub',
      advisorTitle: '导师主页',
      advisorSub: '蔡明杰教授 · 湖南大学 ↗',
      isgroupTitle: 'ISGroup 团队',
      isgroupSub: '团队主页 ↗',
      termPlaceholder: '输入命令（试试 help）后按回车...',
      termTip: '可交互终端 · 直接输入或点击下方快捷命令',
    },
    footer: {
      copy: '© 2026 周楚天 · Chutian Zhou',
      tech: '基于 WebGL2 · Canvas 手写打造 · 零前端框架',
      top: '回到顶部 ↑',
    },
    toast: {
      bib: 'BibTeX 已复制到剪贴板',
      email: `邮箱已复制：${CONTACT.email}`,
      wechat: `微信号已复制：${CONTACT.wechat}`,
      rainbowOn: '彩虹模式：已开启 · 彩蛋解锁',
      rainbowOff: '彩虹模式：已关闭',
      langSwitched: '已切换为中文',
    },
  },
};

export function getInitialLang(): Lang {
  const param = new URLSearchParams(window.location.search).get('lang');
  if (param === 'zh' || param === 'en') return param;
  try {
    const saved = localStorage.getItem('zct-lang');
    if (saved === 'zh' || saved === 'en') return saved;
  } catch {
    // ignore storage restrictions
  }
  return 'en';
}

export function saveLang(lang: Lang) {
  try {
    localStorage.setItem('zct-lang', lang);
  } catch {
    // ignore storage restrictions
  }
}
