import { BIB, CONTACT, type Lang } from './i18n';

export type TerminalDeps = {
  container: HTMLElement;
  output: HTMLElement;
  input: HTMLInputElement;
  chips: HTMLElement;
  getLang: () => Lang;
  setLang: (lang: Lang) => void;
  copyText: (text: string) => Promise<void>;
  toast: (msg: string) => void;
  toggleRainbow: () => void;
};

const COMMANDS = ['help', 'whoami', 'edu', 'research', 'papers', 'bib', 'email', 'wechat', 'orcid', 'links', 'lang', 'zct', 'clear'] as const;

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function initInteractiveTerminal(deps: TerminalDeps) {
  const { container, output, input, chips, getLang, setLang, copyText, toast, toggleRainbow } = deps;
  const history: string[] = [];
  let histIdx = -1;
  let booted = false;

  const appendHtml = (html: string) => {
    const line = document.createElement('div');
    line.className = 'term-line';
    line.innerHTML = html;
    output.appendChild(line);
    output.scrollTop = output.scrollHeight;
  };

  const scrollBottom = () => {
    output.scrollTop = output.scrollHeight;
  };

  const runCommand = async (raw: string) => {
    const trimmed = raw.trim();
    const lang = getLang();
    const zh = lang === 'zh';

    appendHtml(`<span class="p">zct@hnu:~$</span> <span class="cmd">${esc(trimmed)}</span>`);
    if (!trimmed) return;

    if (history[history.length - 1] !== trimmed) history.push(trimmed);
    histIdx = history.length;

    const [cmdRaw, ...args] = trimmed.split(/\s+/);
    const cmd = cmdRaw.toLowerCase();

    switch (cmd) {
      case 'help':
        appendHtml(
          zh
            ? `<span class="k">可用命令：</span>
  <span class="s">whoami</span>     身份与导师归属
  <span class="s">edu</span>        本硕博完整求学经历
  <span class="s">research</span>   四个核心研究方向
  <span class="s">papers</span>     代表论文与开源代码
  <span class="s">bib</span>        查看并复制 KBS 2026 BibTeX
  <span class="s">email</span>      显示并复制学术邮箱
  <span class="s">wechat</span>     显示并复制微信号
  <span class="s">orcid</span>      显示 ORCID 学术编号
  <span class="s">links</span>      所有主页与学术链接
  <span class="s">lang</span>       切换中英文（也可输入 lang en / lang zh）
  <span class="s">zct</span>        触发彩虹彩蛋
  <span class="s">clear</span>      清空屏幕`
            : `<span class="k">Available commands:</span>
  <span class="s">whoami</span>     identity, advisor &amp; lab affiliation
  <span class="s">edu</span>        B.S. / M.S. / Ph.D. academic timeline
  <span class="s">research</span>   core research directions
  <span class="s">papers</span>     featured publications &amp; open-source code
  <span class="s">bib</span>        print &amp; copy KBS 2026 BibTeX
  <span class="s">email</span>      print &amp; copy academic email
  <span class="s">wechat</span>     print &amp; copy WeChat ID
  <span class="s">orcid</span>      print ORCID iD
  <span class="s">links</span>      all academic &amp; social links
  <span class="s">lang</span>       toggle English / Chinese (or: lang en | lang zh)
  <span class="s">zct</span>        toggle rainbow easter egg
  <span class="s">clear</span>      clear terminal output`,
        );
        break;

      case 'whoami':
        appendHtml(
          zh
            ? `<span class="k">周楚天 (Chutian Zhou)</span> · 2002.04.01
  身份：湖南大学数学学院 · 应用数学 博士在读
  团队：<a class="t-link" href="${CONTACT.isgroupUrl}" target="_blank" rel="noopener noreferrer">ISGroup</a>（导师：<a class="t-link" href="${CONTACT.advisorUrl}" target="_blank" rel="noopener noreferrer">蔡明杰教授</a>）`
            : `<span class="k">Chutian Zhou (周楚天)</span> · b. 2002.04.01
  Role:    Ph.D. Student in Applied Mathematics, School of Mathematics, Hunan University
  Group:   <a class="t-link" href="${CONTACT.isgroupUrl}" target="_blank" rel="noopener noreferrer">ISGroup</a> · Advised by <a class="t-link" href="${CONTACT.advisorUrl}" target="_blank" rel="noopener noreferrer">Prof. Mingjie Cai</a>`,
        );
        break;

      case 'edu':
        appendHtml(
          zh
            ? `<span class="s">2026 – 至今</span>   湖南大学 · 数学学院 · 应用数学（博士在读）
<span class="s">2024 – 2026</span>   湖南大学 · 数学学院 · 应用数学（硕士）
<span class="s">2020 – 2024</span>   河北科技大学 · 理学院 · 信息与计算科学（本科）`
            : `<span class="s">2026 – Present</span>  Ph.D. · Applied Mathematics, School of Mathematics, Hunan University
<span class="s">2024 – 2026</span>     M.S.  · Applied Mathematics, School of Mathematics, Hunan University
<span class="s">2020 – 2024</span>     B.S.  · Information &amp; Computing Science, Hebei Univ. of Sci. &amp; Tech.`,
        );
        break;

      case 'research':
        appendHtml(
          zh
            ? `<span class="k">[01]</span> 多智能体强化学习 (MARL · 协同决策 · 信用分配)
<span class="k">[02]</span> 特征选择 (弹性智能体 · 样本级选择 · 高维数据)
<span class="k">[03]</span> 粒计算 (依赖感知信息粒 · 可解释建模)
<span class="k">[04]</span> 分层策略学习 (分层 PPO · 混合专家)`
            : `<span class="k">[01]</span> Multi-Agent Reinforcement Learning (MARL, cooperation, credit assignment)
<span class="k">[02]</span> Feature Selection (elastic agent populations, sample-wise selectors)
<span class="k">[03]</span> Granular Computing (dependency-aware information granules)
<span class="k">[04]</span> Hierarchical Policy Learning (hierarchical PPO, mixture of experts)`,
        );
        break;

      case 'papers':
        appendHtml(
          `<span class="s">[KBS 2026]</span> Elastic agents in cooperative feature selection through multi-agent reinforcement learning
  Mingjie Cai, <b>Chutian Zhou</b>, Chaoqun Huang*, Jiaxin Zhan, Hamido Fujita
  <a class="t-link" href="${CONTACT.paperUrl}" target="_blank" rel="noopener noreferrer">DOI ↗</a>  <a class="t-link" href="${CONTACT.eacfsUrl}" target="_blank" rel="noopener noreferrer">EACFS Code ↗</a>
<span class="s">[Open-Source]</span> GraFAgent — Dependency-aware granular computing + hierarchical RL
  <a class="t-link" href="${CONTACT.grafagentUrl}" target="_blank" rel="noopener noreferrer">github.com/ChuTianZhou/GraAgent ↗</a>`,
        );
        break;

      case 'bib':
        appendHtml(`<span class="c">${esc(BIB)}</span>`);
        await copyText(BIB);
        toast(zh ? 'BibTeX 已复制到剪贴板' : 'BibTeX copied to clipboard');
        break;

      case 'email':
        appendHtml(
          `<span class="k">${esc(CONTACT.email)}</span>  <a class="t-link" href="mailto:${esc(CONTACT.email)}">${zh ? '[打开邮件客户端 ↗]' : '[open mail client ↗]'}</a>`,
        );
        await copyText(CONTACT.email);
        toast(zh ? `邮箱已复制：${CONTACT.email}` : `Email copied: ${CONTACT.email}`);
        break;

      case 'wechat':
        appendHtml(`<span class="k">WeChat ID:</span> <span class="s">${esc(CONTACT.wechat)}</span>`);
        await copyText(CONTACT.wechat);
        toast(zh ? `微信号已复制：${CONTACT.wechat}` : `WeChat ID copied: ${CONTACT.wechat}`);
        break;

      case 'orcid':
        appendHtml(
          `<span class="k">ORCID:</span> <a class="t-link" href="${CONTACT.orcidUrl}" target="_blank" rel="noopener noreferrer">${CONTACT.orcid} ↗</a>`,
        );
        break;

      case 'links':
        appendHtml(
          `<span class="s">GitHub</span>   <a class="t-link" href="${CONTACT.githubUrl}" target="_blank" rel="noopener noreferrer">${CONTACT.githubUrl} ↗</a>
<span class="s">ORCID</span>    <a class="t-link" href="${CONTACT.orcidUrl}" target="_blank" rel="noopener noreferrer">${CONTACT.orcidUrl} ↗</a>
<span class="s">ISGroup</span>  <a class="t-link" href="${CONTACT.isgroupUrl}" target="_blank" rel="noopener noreferrer">${CONTACT.isgroupUrl} ↗</a>
<span class="s">Advisor</span>  <a class="t-link" href="${CONTACT.advisorUrl}" target="_blank" rel="noopener noreferrer">${CONTACT.advisorUrl} ↗</a>
<span class="s">School</span>   <a class="t-link" href="${CONTACT.schoolUrl}" target="_blank" rel="noopener noreferrer">${CONTACT.schoolUrl} ↗</a>`,
        );
        break;

      case 'lang': {
        const target: Lang = args[0] === 'zh' || args[0] === 'cn' ? 'zh' : args[0] === 'en' ? 'en' : lang === 'en' ? 'zh' : 'en';
        setLang(target);
        appendHtml(target === 'zh' ? '<span class="c">语言已切换为中文。</span>' : '<span class="c">Language switched to English.</span>');
        break;
      }

      case 'zct':
        toggleRainbow();
        appendHtml(zh ? '<span class="k">✨ 彩虹模式已切换！</span>' : '<span class="k">✨ Rainbow mode toggled!</span>');
        break;

      case 'clear':
      case 'cls':
        output.innerHTML = '';
        break;

      default:
        appendHtml(
          zh
            ? `<span class="c">zsh: 未找到命令 "${esc(cmdRaw)}"。输入 <span class="s">help</span> 查看可用命令。</span>`
            : `<span class="c">zsh: command not found: ${esc(cmdRaw)}. Type <span class="s">help</span> for available commands.</span>`,
        );
    }
    scrollBottom();
  };

  // Auto-play intro sequence once scrolled into view
  const playIntro = async () => {
    if (booted) return;
    booted = true;
    const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));
    const intro: Array<{ text: string; html: string; typed?: boolean }> = [
      { text: '$ whoami', html: '<span class="p">$ whoami</span>', typed: true },
      {
        text: 'chutian_zhou',
        html: 'chutian_zhou  <span class="c"># 周楚天 · Ph.D. Student @ HNU</span>',
      },
      { text: '$ cat profile.json', html: '<span class="p">$ cat profile.json</span>', typed: true },
      {
        text: 'json',
        html: `{
  <span class="k">"school"</span>:    <span class="s">"School of Mathematics, Hunan University"</span>,
  <span class="k">"advisor"</span>:   <span class="s">"Prof. Mingjie Cai (ISGroup)"</span>,
  <span class="k">"education"</span>: <span class="s">["HEBUST '24", "HNU M.S. '26", "HNU Ph.D. '26–"]</span>,
  <span class="k">"orcid"</span>:     <span class="s">"${CONTACT.orcid}"</span>,
  <span class="k">"interests"</span>: <span class="s">["MARL", "feature selection", "granular computing"]</span>
}`,
      },
      {
        text: 'hint',
        html: '<span class="c"># Interactive shell ready — type "help" or click a command below ↓</span>',
      },
    ];

    for (const item of intro) {
      if (item.typed) {
        const line = document.createElement('div');
        line.className = 'term-line';
        output.appendChild(line);
        for (let i = 1; i <= item.text.length; i++) {
          line.innerHTML = `<span class="p">${esc(item.text.slice(0, i))}</span>`;
          scrollBottom();
          await sleep(22 + Math.random() * 24);
        }
        await sleep(160);
      } else {
        appendHtml(item.html);
        await sleep(80);
      }
    }
  };

  // Trigger intro when visible
  const io = new IntersectionObserver(
    entries => {
      if (entries[0].isIntersecting) {
        io.disconnect();
        playIntro();
      }
    },
    { threshold: 0.25 },
  );
  io.observe(container);

  // Clicking terminal body focuses the command input (unless user is selecting text or clicking links/chips)
  container.addEventListener('click', e => {
    const target = e.target as HTMLElement;
    if (target.closest('a, button')) return;
    if (window.getSelection()?.toString()) return;
    input.focus();
  });

  // Keyboard handling: Enter, Up/Down history, Tab autocomplete
  input.addEventListener('keydown', e => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const val = input.value;
      input.value = '';
      runCommand(val);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!history.length) return;
      histIdx = Math.max(0, histIdx - 1);
      input.value = history[histIdx] ?? '';
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!history.length) return;
      histIdx = Math.min(history.length, histIdx + 1);
      input.value = history[histIdx] ?? '';
    } else if (e.key === 'Tab') {
      e.preventDefault();
      const cur = input.value.trim().toLowerCase();
      if (!cur) return;
      const match = COMMANDS.find(c => c.startsWith(cur));
      if (match) input.value = match;
    }
  });

  // Quick-command chips
  chips.addEventListener('click', e => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-cmd]');
    if (!btn) return;
    const cmd = btn.dataset.cmd!;
    if (!booted) {
      booted = true;
      io.disconnect();
    }
    runCommand(cmd);
    input.focus();
  });

  return { runCommand };
}
