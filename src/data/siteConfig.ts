/* Auto-generated site configuration for yau-applied-studio */
import type { MockPaper } from '../types';

export interface SiteConfig {
  appId: string;
  brandTitle: string;
  courseName: string;
  defaultExamDate: string;
  examSchedule: {
    examDate: string;
    examTime: string;
    status: 'projected' | 'official';
    statusNote: string;
    sourceLabel: string;
    sourceUrl: string;
    lastVerified: string;
  };
  examSprintTip: string;
  eyebrowBadge: string;
  heroLead: string;
  heroDetails: string;
  heroUsageTip: string;
  printHeaderTitle: string;
  printHeaderSub: string;
  kpiQuizVal: string;
  kpiQuizLabel: string;
  moduleBadges: { knowledge: string; problems: string; mockbank: string; reader: string };
  moduleDescs: { knowledge: string; problems: string; mockbank: string; reader: string };
  navTooltips: { framework: string; knowledge: string; problems: string; mockbank: string; reader: string };
  problemsPageSub: string;
  readerPageSub: string;
  readerUsageTip: string;
  problemSearchPlaceholder: string;
  readerSearchPlaceholder: string;
  paletteCorpusHint: string;
  readerTabLabels: { textbook: string; ppt: string; notesPdf: string };
  materialsSub: string;
  cheatSheetTitle: string;
  cheatSheetSub: string;
  mindMaps: Array<{ id: string; label: string; file: string; chapterId: string; caption: string }>;
  quickStartPapers: Array<{ paperId: number; badge: string; tone: string; title: string; meta: string }>;
  quickResources: Array<{ label: string; pdfUrl: string; title: string; subtitle: string; pages: number; fileName: string; docKey: string }>;
  compareTables: Array<{ title: string; headers: string[]; rows: string[][] }>;
  hotKeywords: string[];
  synonymMap: Record<string, string[]>;
  shortShorthandKeys?: string[];
  pinyinInitials: Record<string, string[]>;
  paperGroupOrder: string[];
  classifyPaperGroup: (p: MockPaper) => string;
  staticPaperShortcuts: Array<{ id: number; title: string }>;
  pptPdfMap: Record<string, { pdfUrl: string; totalSlides: number; displayName: string }>;
  chapterToDeck: Record<string, string>;
}

const RAW = {
  "appId": "yau-applied-studio",
  "brandTitle": "丘赛应用计算工作台",
  "courseName": "丘成桐大学生数学竞赛 · 应用与计算数学方向",
  "defaultExamDate": "2027-05-16",
  "examSchedule": {
    "examDate": "2027-05-16",
    "examTime": "10:00–12:00 北京时间（2h 笔试）",
    "status": "projected",
    "statusNote": "2027 第十八届官方日期尚未公布（预计 2027 年 3 月发布通知），暂按 2026 第十七届半决赛第 2 天 10:00–12:00 应用与计算数学场次推算；清华总决赛英文口试为 40+30 分钟。",
    "sourceLabel": "丘成桐大学生数学竞赛官网",
    "sourceUrl": "https://yau-contest.com/en/show-86-85.html",
    "lastVerified": "2026-12-20"
  },
  "examSprintTip": "冲刺建议：每套半决赛笔试严格限时 2 小时全英文独立演算，重点打磨矩阵分解（SVD/QR）、Krylov/CG、ODE 刚性 A/L-稳定、PDE von Neumann / FEM 能量估计与凸对偶 KKT 五大主线。",
  "eyebrowBadge": "丘成桐大学生数学竞赛 · 应用与计算数学方向（林家翘奖）备考工作台",
  "heroLead": "严格对照官方《Syllabus on Computational and Applied Mathematics》6 大模块，全本上线 162 份权威教材、10 部博士研究专著、28 份剑桥 Part III、MIT 18.335、ETH NumCSE、CU Boulder、UIowa 与 UMD 官方考卷，以及 2019–2026 全 22 套真题与引理拆解专卷。",
  "heroDetails": "汇集 162 份官方真题、名校博资考原卷与博士研究专著，总计 298.36 MB：含 28 份剑桥 Part III 2023–2024、MIT 18.335、ETH、CU Boulder 含解答与 UIowa/UMD 博资考原卷、10 部研究级专著，以及 41 套精排试卷共 264 题（含 120 道自动判分与 40 道大题引理拆解小题）和 1,486 道课后习题。",
  "heroUsageTip": "页面集成 7 张纯矢量思维导图、6 模块官方考纲蓝图、KaTeX 公式速查表与 162 份站内阅读资料；按 Ctrl/⌘ K 可检索全部 2,872 条经典教材、博士专著与名校博资考正文。",
  "printHeaderTitle": "丘成桐大学生数学竞赛 · 应用与计算数学 6 大模块核心公式速查纸（A4 双栏打印版）",
  "printHeaderSub": "Interpolation & FFT · Nonlinear · Num Linear Algebra · Stiff ODEs · FDM & FEM · Optimization & MC · 丘赛应用计算工作台",
  "kpiQuizVal": "264",
  "kpiQuizLabel": "题库总题 · 120 自动判分",
  "moduleBadges": {
    "knowledge": "18 卡 · 6 模块",
    "problems": "18 道精讲 · 含 6 博士旗舰",
    "mockbank": "41 卷 · 264 题",
    "reader": "2,872 单元"
  },
  "moduleDescs": {
    "knowledge": "官方 6 模块双语考纲提炼、经典教材真实页码锚点与批注打卡",
    "problems": "2021–2026 真题大题 12 道与博士资格考研究前沿旗舰精讲 6 道，配 6 套交互实验台",
    "mockbank": "丘赛 22 套真题 · 剑桥/MIT/ETH/CU 博资考 24 题 · 引理拆解 40 题 · 习题 1,486 题",
    "reader": "检索真题、Saad、Hairer、Brenner & Scott、Boyd、10 部博士专著与 28 份名校博资考卷"
  },
  "navTooltips": {
    "framework": "7 张矢量导图、6 模块蓝图与 162 份教材、博士专著、名校博资考和真题资料中心",
    "knowledge": "18 张 6 大模块中英考纲精读卡与批注打卡",
    "problems": "18 道 2021–2026 真题与博士研究前沿旗舰大题精讲",
    "mockbank": "41 套卷共 264 题，含 24 道名校博资考真题与 40 道核心引理拆解题",
    "reader": "跨 2,872 条专业教材、博士专著、名校博资考与历年真题全文检索"
  },
  "problemsPageSub": "精选 18 道代表性大题，含 2021–2026 丘赛应用与计算数学半决赛及清华总决赛真题 12 道，以及对标博士资格考与研究前沿的旗舰精讲 6 道，每模块各 3 道，配双语审题、KaTeX 推导、博士专著页码与 6 套交互数值实验台。",
  "readerPageSub": "跨 13 部经典教材正文 1,226 节、官方大纲与 MIT/Stanford/ETH 讲义 1,070 页、历年真题、博士专著与 28 份名校博资考原卷 576 页全文检索。",
  "readerUsageTip": "支持中英双语计算数学术语与常见缩写互搜：svd 对应奇异值与 eckart-young，cg 对应共轭梯度与 krylov，fem 对应有限元与 feec，kkt 对应凸对偶与次微分，ot 对应最优传输与 sinkhorn；按 Ctrl/⌘ K 全局直达。",
  "problemSearchPlaceholder": "搜真题（Chebyshev、P1-FEM、带位移 QR、BFGS、BDF2、Log-Sum-Exp、次微分）…",
  "readerSearchPlaceholder": "输入中英文概念或教材名（如 SVD、GMRES、Lax-Milgram、A-stability、KKT、QMC、2026）…",
  "paletteCorpusHint": "跨 2,872 条提取正文 · Golub · Trefethen · Saad · Hairer · Brenner · Boyd · 10 部博士专著 · 28 份剑桥/MIT/ETH/CU 博资考",
  "readerTabLabels": {
    "textbook": "13 部权威经典教材正文",
    "ppt": "官方考纲与 MIT/Stanford/ETH 讲义",
    "notesPdf": "历年笔试与总决赛真题全文"
  },
  "materialsSub": "收录 162 份资料共 298.36 MB，含 28 份剑桥 Part III/MIT 18.335/ETH/CU Boulder/UIowa/UMD 考卷、10 部博士与研究级前沿专著、经典教材与 2010–2026 官方真题，均支持站内高清翻页与下载。",
  "cheatSheetTitle": "丘赛应用与计算数学 6 大模块核心公式与指定教材对照表",
  "cheatSheetSub": "汇总官方考纲 6 大模块指定书目、站内开源名著、核心方程与高频考题（支持 A4 双栏打印）。",
  "mindMaps": [
    {
      "id": "overview",
      "label": "应用计算总纲",
      "file": "overview-mindmap.svg",
      "chapterId": "all",
      "caption": "丘成桐大学生数学竞赛（应用与计算数学方向 · 林家翘奖）官方 6 大模块与经典教材全景图"
    },
    {
      "id": "ch1",
      "label": "1. 插值逼近与 FFT",
      "file": "ch1-mindmap.svg",
      "chapterId": "ch1",
      "caption": "Module 1：Runge/Chebyshev、三次样条、正交多项式、Golub-Welsch 高斯求积与 FFT"
    },
    {
      "id": "ch2",
      "label": "2. 非线性与不动点",
      "file": "ch2-mindmap.svg",
      "chapterId": "ch2",
      "caption": "Module 2：Banach 压缩、牛顿法与重根退化、两点三阶法、非线性 GS 与 BFGS"
    },
    {
      "id": "ch3",
      "label": "3. 数值线性代数",
      "file": "ch3-mindmap.svg",
      "chapterId": "ch3",
      "caption": "Module 3：SVD/Eckart-Young、Sherman-Morrison、带位移 QR、Gershgorin 与 CG/GMRES"
    },
    {
      "id": "ch4",
      "label": "4. ODE 与刚性系统",
      "file": "ch4-mindmap.svg",
      "chapterId": "ch4",
      "caption": "Module 4：RK/SDIRK/SSP、Dahlquist 屏障、BDF2、Störmer 辛法与 A/L-稳定性"
    },
    {
      "id": "ch5",
      "label": "5. PDE FDM/FEM",
      "file": "ch5-mindmap.svg",
      "chapterId": "ch5",
      "caption": "Module 5：CFL/von Neumann、Lax-Richtmyer、Lax-Milgram/Céa、P1/CG(3) 有限元与对偶提阶"
    },
    {
      "id": "ch6",
      "label": "6. 优化建模与 MC",
      "file": "ch6-mindmap.svg",
      "chapterId": "ch6",
      "caption": "Module 6：凸投影/共轭/次微分/KKT、近端算子、奇异摄动/WKB 与蒙特卡洛/QMC"
    }
  ],
  "quickStartPapers": [
    {
      "paperId": 1,
      "badge": "2026 最新",
      "tone": "accent",
      "title": "2026 第 17 届半决赛笔试原卷",
      "meta": "6 题全英文 · P1-FEM / BFGS / 带位移 QR / 次微分"
    },
    {
      "paperId": 35,
      "badge": "名校博资考",
      "tone": "accent",
      "title": "剑桥 Part III 计算与应用数学真题卷 · 2024",
      "meta": "6 题原卷精解 · 逼近论 / 凸优化 / 微分方程数值解"
    },
    {
      "paperId": 39,
      "badge": "引理拆解单选",
      "tone": "success",
      "title": "大题核心引理与步骤拆解 · 客观精练 I",
      "meta": "15 题即时判分 · 一键直达所属压轴大题"
    },
    {
      "paperId": 29,
      "badge": "博士研究超纲",
      "tone": "warning",
      "title": "博士资格考与研究前沿超纲卷 I",
      "meta": "6 题多问深度推导 · 随机数值线代 / 矩阵集中 / 谱逼近"
    }
  ],
  "quickResources": [
    {
      "label": "官方考试大纲",
      "pdfUrl": "materials/syllabus/yau-acm-official-syllabus.pdf",
      "title": "丘赛应用与计算数学官方考试大纲",
      "subtitle": "3 页官方 Syllabus 原件与指定书单",
      "pages": 3,
      "fileName": "yau-acm-official-syllabus.pdf",
      "docKey": "syllabus_041"
    },
    {
      "label": "Trefethen & Bau 数值线代",
      "pdfUrl": "materials/textbooks/trefethen-bau-numerical-linear-algebra.pdf",
      "title": "Trefethen & Bau《Numerical Linear Algebra》",
      "subtitle": "371 页经典教材全本（SVD / QR / Krylov）",
      "pages": 371,
      "fileName": "trefethen-bau-numerical-linear-algebra.pdf",
      "docKey": "textbooks_056"
    },
    {
      "label": "Saad 稀疏迭代法 2e",
      "pdfUrl": "materials/textbooks/saad-iterative-methods-sparse-2e.pdf",
      "title": "Y. Saad《Iterative Methods for Sparse Linear Systems》2e",
      "subtitle": "567 页全本 · CG / GMRES / 预条件权威蓝本",
      "pages": 567,
      "fileName": "saad-iterative-methods-sparse-2e.pdf",
      "docKey": "textbooks_054"
    },
    {
      "label": "Hairer ODE Vol.1",
      "pdfUrl": "materials/textbooks/hairer-norsett-wanner-ode-vol1.pdf",
      "title": "Hairer–Nørsett–Wanner《Solving ODEs I》",
      "subtitle": "539 页官方指定教材全本 · RK 与 Dahlquist",
      "pages": 539,
      "fileName": "hairer-norsett-wanner-ode-vol1.pdf",
      "docKey": "textbooks_049"
    },
    {
      "label": "Brenner & Scott 有限元",
      "pdfUrl": "materials/textbooks/brenner-scott-fem-2008.pdf",
      "title": "Brenner & Scott《Mathematical Theory of FEM》",
      "subtitle": "404 页官方指定教材全本 · Lax-Milgram 与 Céa",
      "pages": 404,
      "fileName": "brenner-scott-fem-2008.pdf",
      "docKey": "textbooks_043"
    },
    {
      "label": "Boyd & Vandenberghe 凸优化",
      "pdfUrl": "materials/textbooks/boyd-vandenberghe-convex-optimization.pdf",
      "title": "Boyd & Vandenberghe《Convex Optimization》",
      "subtitle": "714 页经典全本 · 共轭 / KKT / 梯度与牛顿",
      "pages": 714,
      "fileName": "boyd-vandenberghe-convex-optimization.pdf",
      "docKey": "textbooks_042"
    }
  ],
  "compareTables": [
    {
      "title": "官方大纲 6 大模块与 16 部站内全本上传教材对照",
      "headers": [
        "官方模块",
        "站内已全本上传的官方指定教材",
        "站内已全本上传的权威参考与讲义",
        "2019–2026 真题高频考点"
      ],
      "rows": [
        [
          "1. 插值、逼近与 FFT",
          "Conte & de Boor《基础数值分析》(445p)",
          "ETH NumCSE (397p) · 03_notes (87p)",
          "Chebyshev 极值误差、三次样条、Golub-Welsch 高斯求积、DFT 不确定性"
        ],
        [
          "2. 非线性方程与不动点",
          "Conte & de Boor Ch.3/5",
          "MIT 10.34 Lec01/12/13/18 · ETH NumCSE Ch.8/12",
          "Banach 压缩步数、两点三阶迭代、非线性 GS、Banach 空间牛顿/BFGS"
        ],
        [
          "3. 数值线性代数与特征值",
          "Golub & Van Loan 3e (723p)",
          "Trefethen & Bau (371p) · Saad 2e (567p) · VMLS (473p)",
          "SVD 最小二乘/低秩、Sherman-Morrison、带位移 QR、$\\rho(B_{GS})=\\rho(B_J)^2$"
        ],
        [
          "4. 常微分方程与刚性系统",
          "Hairer–Nørsett–Wanner Vol.1 (539p)",
          "Hairer 完整讲义 (168p) · LeVeque FDM (125p)",
          "$b$-方法 A-稳定、刚性系统 FE/BE/TR、SSP-RK2、BDF2 与离散 Gronwall"
        ],
        [
          "5. 偏微分方程 FDM/FEM",
          "Brenner & Scott FEM (404p)",
          "ETH Hiptmair NumPDE 2025 (1018p) · LeVeque FDM (125p)",
          "P1-FEM 隐式欧拉、$\\theta$-格式 $\\ell^\\infty/\\ell^2$ 稳定、CG(3) 梁元、CFL vs VNA"
        ],
        [
          "6. 最优化、建模与 MC",
          "Bender & Orszag (605p) · Wan 变分法",
          "Boyd 凸优化 (714p) · Art Owen MC/QMC (197p) · Hunter 渐近 (91p)",
          "凸投影/共轭/次微分、近端算子、$\\ell_1$ NSP、边界层/WKB、随机游走/QMC"
        ]
      ]
    },
    {
      "title": "六大模块考场必背核心公式与判据速查（KaTeX 精排）",
      "headers": [
        "模块",
        "核心主公式 / 定理判据",
        "关键阈值 / 精确阶数",
        "考场自检口诀"
      ],
      "rows": [
        [
          "插值与 FFT",
          "$\\|f-P_n\\|_\\infty\\le\\frac{\\|f^{(n+1)}\\|_\\infty}{2^{n-1}(n+1)!},\\; x\\mathbf{q}=J_n\\mathbf{q}+\\beta_n Q_n e_n$",
          "$n$ 点高斯精确度 $2n-1$ · $\\|x\\|_0\\|\\hat{x}\\|_0\\ge N$",
          "极值点分母 $2^{n-1}$，零点 $2^n$；三次样条先查 $S''$"
        ],
        [
          "非线性求解",
          "$|e_n|\\le L^n|e_0|,\\; e_{k+1}\\approx\\frac{f''(x^*)}{2f'(x^*)}e_k^2$",
          "割线 $1.618$ · 重根牛顿 $p=1\\;(\\frac{m-1}{m})$ · 中点牛顿 $p=3$",
          "BFGS 必查曲率 $\\langle y_k,s_k\\rangle>0$；固定端点弦法仅一阶"
        ],
        [
          "数值线代",
          "$x^+=V_1\\Sigma_1^{-1}U_1^Tb,\\; \\|e_k\\|_A\\le 2\\left(\\frac{\\sqrt{\\kappa}-1}{\\sqrt{\\kappa}+1}\\right)^k\\|e_0\\|_A$",
          "三对角 LU $\\rho\\le 2$ · $\\rho(B_{GS})=\\rho(B_J)^2$",
          "非正规别把 $\\rho(A)$ 当 $\\|A\\|_2$；带位移 QR 记乘积公式"
        ],
        [
          "刚性 ODE",
          "$g(z)=\\frac{1+(1-b)z}{1-bz},\\; (3-2z)\\gamma^2-4\\gamma+1=0$",
          "A-稳定 $b\\ge\\frac{1}{2}$ · FE $h\\le 2/|\\lambda|$ · A-稳定 LMM $p\\le 2$",
          "梯形法 $g(-\\infty)=-1$ 非 L-稳定，大步长必锯齿振荡"
        ],
        [
          "PDE 与 FEM",
          "$\\|u-u_h\\|_V\\le\\frac{M}{\\alpha}\\inf_{v_h}\\|u-v_h\\|_V,\\; |g(\\xi)|\\le 1+C\\Delta t$",
          "热 FTCS $r\\le\\frac{1}{2}$ · 平流迎风 $\\nu\\le 1$ · 调和平均 $\\frac{2ab}{a+b}$",
          "对流项在 $H_0^1$ 取 $v=u$ 归零；CFL 必要不充分"
        ],
        [
          "优化与建模",
          "$\\nabla\\frac{1}{2}d_K^2(z)=z-\\Pi_K(z),\\; \\operatorname{lse}^*(y)=\\sum y_i\\log y_i$",
          "GD 步长 $\\alpha<2/L$ · MC $\\mathcal{O}(N^{-1/2})$ · QMC $\\mathcal{O}((\\log N)^d/N)$",
          "次微分别忘法锥 $-\\mathbb{R}_+^n$；边界层看一次项符号"
        ]
      ]
    }
  ],
  "hotKeywords": [
    "SVD",
    "Chebyshev",
    "Krylov",
    "GMRES",
    "Conjugate Gradient",
    "QR",
    "Gershgorin",
    "Runge-Kutta",
    "BDF2",
    "A-stable",
    "CFL",
    "von Neumann",
    "Lax-Milgram",
    "FEM",
    "KKT",
    "BFGS",
    "Proximal",
    "2026",
    "FEEC",
    "Sinkhorn",
    "Randomized SVD",
    "Matrix Bernstein",
    "Interior Point",
    "AAA",
    "Cambridge Part III",
    "MIT 18.335",
    "ETH NumCSE",
    "CU Boulder Prelim",
    "UIowa Qual",
    "Moreau",
    "Strang Splitting"
  ],
  "synonymMap": {
    "svd": [
      "singular value",
      "eckart-young",
      "pseudoinverse",
      "奇异值"
    ],
    "cg": [
      "conjugate gradient",
      "krylov",
      "precondition",
      "共轭梯度"
    ],
    "gmres": [
      "arnoldi",
      "krylov",
      "minimal residual",
      "广义极小残差"
    ],
    "qr": [
      "householder",
      "givens",
      "shifted qr",
      "正交分解"
    ],
    "fem": [
      "finite element",
      "galerkin",
      "lax-milgram",
      "cea",
      "有限元"
    ],
    "fdm": [
      "finite difference",
      "ftcs",
      "crank-nicolson",
      "upwind",
      "有限差分"
    ],
    "cfl": [
      "von neumann",
      "amplification factor",
      "stability",
      "稳定性"
    ],
    "ode": [
      "runge-kutta",
      "bdf",
      "dahlquist",
      "stiff",
      "常微分方程"
    ],
    "bdf": [
      "backward differentiation",
      "stiff",
      "l-stable",
      "刚性"
    ],
    "kkt": [
      "duality",
      "slater",
      "lagrange",
      "subdifferential",
      "凸优化"
    ],
    "bfgs": [
      "quasi-newton",
      "secant",
      "frechet",
      "拟牛顿"
    ],
    "fft": [
      "fourier",
      "dft",
      "trigonometric",
      "傅里叶"
    ],
    "qmc": [
      "monte carlo",
      "discrepancy",
      "variance reduction",
      "蒙特卡洛"
    ],
    "切比雪夫": [
      "chebyshev",
      "runge",
      "minimax"
    ],
    "高斯求积": [
      "gaussian quadrature",
      "golub-welsch",
      "orthogonal"
    ],
    "有限元": [
      "fem",
      "galerkin",
      "sobolev",
      "lax-milgram"
    ],
    "共轭梯度": [
      "conjugate gradient",
      "krylov",
      "spd"
    ],
    "刚性": [
      "stiff",
      "a-stable",
      "l-stable",
      "bdf2"
    ]
  },
  "pinyinInitials": {
    "czbj": [
      "interpolation",
      "chebyshev",
      "插值逼近"
    ],
    "fxx": [
      "nonlinear",
      "newton",
      "非线性"
    ],
    "szxd": [
      "linear algebra",
      "svd",
      "数值线性代数"
    ],
    "cwffc": [
      "ode",
      "runge-kutta",
      "常微分方程"
    ],
    "pwffc": [
      "pde",
      "fem",
      "fdm",
      "偏微分方程"
    ],
    "zyh": [
      "optimization",
      "convex",
      "kkt",
      "最优化"
    ],
    "yxy": [
      "fem",
      "galerkin",
      "有限元"
    ],
    "getd": [
      "conjugate gradient",
      "共轭梯度"
    ]
  },
  "paperGroupOrder": [
    "半决赛笔试原卷 · 2019–2026",
    "清华总决赛面试原卷 · Individual / Overall / Team",
    "名校博士资格考与 Part III 真题卷",
    "大题核心引理与关键步骤拆解 · 客观与短证",
    "博士资格考与研究前沿超纲卷",
    "博士资格考超纲客观精测 · 自动判分",
    "6 大模块概念公式速测 · 自动判分"
  ],
  "staticPaperShortcuts": [
    {
      "id": 1,
      "title": "2026 年第十七届丘赛 · 应用与计算数学半决赛笔试（全真原卷）"
    },
    {
      "id": 2,
      "title": "2025 年第十六届丘赛 · 应用与计算数学半决赛笔试（全真原卷）"
    },
    {
      "id": 3,
      "title": "2024 年第十五届丘赛 · 应用与计算数学半决赛笔试（全真原卷）"
    },
    {
      "id": 4,
      "title": "2023 年第十四届丘赛 · 应用与计算数学半决赛笔试（全真原卷）"
    },
    {
      "id": 5,
      "title": "2022 年第十三届丘赛 · 应用与计算数学半决赛笔试（含官方 7 页标准解答）"
    },
    {
      "id": 6,
      "title": "2021 年第十二届丘赛 · 应用与计算数学半决赛笔试（含官方 8 页标准解答）"
    },
    {
      "id": 7,
      "title": "2020 年第十一届丘赛 · 应用与计算数学半决赛笔试（含官方 6 页标准解答）"
    },
    {
      "id": 8,
      "title": "2019 年第十届丘赛 · 应用与计算数学个人卷（Individual）"
    },
    {
      "id": 9,
      "title": "2019 年第十届丘赛 · 应用与计算数学团体卷（Team）"
    },
    {
      "id": 10,
      "title": "2025 总决赛 · 应用与计算数学个人单项赛（Individual）"
    },
    {
      "id": 11,
      "title": "2024 总决赛 · 应用与计算数学个人单项赛（Individual）"
    },
    {
      "id": 12,
      "title": "2023 总决赛 · 应用与计算数学个人单项赛（Individual）"
    },
    {
      "id": 27,
      "title": "2021 年第十二届丘赛 · 应用计算总决赛个人与全能赛（原卷补全精解）"
    },
    {
      "id": 28,
      "title": "2019 年第十届丘赛 · 应用计算总决赛个人与团体赛（原卷补全精解）"
    },
    {
      "id": 29,
      "title": "博士资格考与研究前沿超纲卷 I · 随机数值线代、矩阵集中与谱逼近"
    },
    {
      "id": 30,
      "title": "博士资格考与研究前沿超纲卷 II · 几何辛积分、有限元外微积分与多尺度均匀化"
    },
    {
      "id": 31,
      "title": "博士资格考与研究前沿超纲卷 III · 凸优化复杂度、计算最优传输与高维学习"
    },
    {
      "id": 32,
      "title": "博士资格考超纲客观精测 I · 随机线代、伪谱与高精度逼近"
    },
    {
      "id": 33,
      "title": "博士资格考超纲客观精测 II · 辛几何积分、FEEC 混合元与多尺度渐近"
    },
    {
      "id": 34,
      "title": "博士资格考超纲客观精测 III · 一阶优化下界、内点法、Sinkhorn 与高维逼近"
    },
    {
      "id": 23,
      "title": "模块 3 专项速测 · 数值线性代数与特征值（10题自动判分）"
    },
    {
      "id": 24,
      "title": "模块 4 专项速测 · 常微分方程数值解与刚性系统（10题自动判分）"
    },
    {
      "id": 25,
      "title": "模块 5 专项速测 · 偏微分方程数值解 FDM/FEM（10题自动判分）"
    },
    {
      "id": 26,
      "title": "模块 6 专项速测 · 最优化、应用建模与蒙特卡洛（10题自动判分）"
    },
    {
      "id": 35,
      "title": "剑桥 Part III 计算与应用数学真题卷 · 2024（原卷精解）"
    },
    {
      "id": 36,
      "title": "MIT 18.335 数值方法 & ETH NumCSE 研究生真题卷（含官方解答精排）"
    },
    {
      "id": 37,
      "title": "CU Boulder 数值分析博士初试真题卷 · 2024（含官方解答精排）"
    },
    {
      "id": 38,
      "title": "UIowa 2025–2026 & UMD 数值分析博士资格考真题卷（原卷精解）"
    },
    {
      "id": 39,
      "title": "大题核心引理与关键步骤拆解 · 客观精练 I（15 题自动判分）"
    },
    {
      "id": 40,
      "title": "大题核心引理与关键步骤拆解 · 客观精练 II（15 题自动判分）"
    },
    {
      "id": 41,
      "title": "大题核心引理独立证明专练（10 题短证拆解）"
    }
  ],
  "pptPdfMap": {
    "individual_2012_Applmath_Individual_.pdf": {
      "pdfUrl": "materials/finals/individual_2012_Applmath_Individual_.pdf",
      "totalSlides": 1,
      "displayName": "2012 丘赛清华总决赛（个人赛）"
    },
    "individual_2013_Applmath_Individual_.pdf": {
      "pdfUrl": "materials/finals/individual_2013_Applmath_Individual_.pdf",
      "totalSlides": 2,
      "displayName": "2013 丘赛清华总决赛（个人赛）"
    },
    "individual_2014_Applmath_Individual_and_Overall_.pdf": {
      "pdfUrl": "materials/finals/individual_2014_Applmath_Individual_and_Overall_.pdf",
      "totalSlides": 6,
      "displayName": "2014 丘赛清华总决赛（个人赛）"
    },
    "individual_2015_Applmath_Individual_.pdf": {
      "pdfUrl": "materials/finals/individual_2015_Applmath_Individual_.pdf",
      "totalSlides": 1,
      "displayName": "2015 丘赛清华总决赛（个人赛）"
    },
    "individual_2016_Applmath_Individual_.pdf": {
      "pdfUrl": "materials/finals/individual_2016_Applmath_Individual_.pdf",
      "totalSlides": 2,
      "displayName": "2016 丘赛清华总决赛（个人赛）"
    },
    "individual_2017_Applmath_Individual_.pdf": {
      "pdfUrl": "materials/finals/individual_2017_Applmath_Individual_.pdf",
      "totalSlides": 1,
      "displayName": "2017 丘赛清华总决赛（个人赛）"
    },
    "individual_2018_Applmath_Individual_.pdf": {
      "pdfUrl": "materials/finals/individual_2018_Applmath_Individual_.pdf",
      "totalSlides": 1,
      "displayName": "2018 丘赛清华总决赛（个人赛）"
    },
    "individual_2019_Applmath_Individual_.pdf": {
      "pdfUrl": "materials/finals/individual_2019_Applmath_Individual_.pdf",
      "totalSlides": 2,
      "displayName": "2019 丘赛清华总决赛（个人赛）"
    },
    "individual_2020_Applmath_Individual_Set1_pwd_Yau-ACM20.pdf": {
      "pdfUrl": "materials/finals/individual_2020_Applmath_Individual_Set1_pwd_Yau-ACM20.pdf",
      "totalSlides": 1,
      "displayName": "2020 丘赛清华总决赛（个人赛）"
    },
    "individual_2020_Applmath_Individual_Set2_pwd_Yau-ACM20.pdf": {
      "pdfUrl": "materials/finals/individual_2020_Applmath_Individual_Set2_pwd_Yau-ACM20.pdf",
      "totalSlides": 1,
      "displayName": "2020 丘赛清华总决赛（个人赛）"
    },
    "individual_2021_Applmath_Individual_.pdf": {
      "pdfUrl": "materials/finals/individual_2021_Applmath_Individual_.pdf",
      "totalSlides": 2,
      "displayName": "2021 丘赛清华总决赛（个人赛）"
    },
    "individual_2022_Applmath_Individual_.pdf": {
      "pdfUrl": "materials/finals/individual_2022_Applmath_Individual_.pdf",
      "totalSlides": 2,
      "displayName": "2022 丘赛清华总决赛（个人赛）"
    },
    "individual_2023_Individual_ACM.pdf": {
      "pdfUrl": "materials/finals/individual_2023_Individual_ACM.pdf",
      "totalSlides": 3,
      "displayName": "2023 丘赛清华总决赛（个人赛）"
    },
    "individual_2024_ACM_Individual.pdf": {
      "pdfUrl": "materials/finals/individual_2024_ACM_Individual.pdf",
      "totalSlides": 2,
      "displayName": "2024 丘赛清华总决赛（个人赛）"
    },
    "individual_2025_ACM_Individual.pdf": {
      "pdfUrl": "materials/finals/individual_2025_ACM_Individual.pdf",
      "totalSlides": 1,
      "displayName": "2025 丘赛清华总决赛（个人赛）"
    },
    "overall_2012_Applmath_Overall_.pdf": {
      "pdfUrl": "materials/finals/overall_2012_Applmath_Overall_.pdf",
      "totalSlides": 1,
      "displayName": "2012 丘赛清华总决赛（综合赛）"
    },
    "overall_2013_Applmath_Overall_.pdf": {
      "pdfUrl": "materials/finals/overall_2013_Applmath_Overall_.pdf",
      "totalSlides": 1,
      "displayName": "2013 丘赛清华总决赛（综合赛）"
    },
    "overall_2015_Applmath_Overall_.pdf": {
      "pdfUrl": "materials/finals/overall_2015_Applmath_Overall_.pdf",
      "totalSlides": 1,
      "displayName": "2015 丘赛清华总决赛（综合赛）"
    },
    "overall_2016_Applmath_Overall_.pdf": {
      "pdfUrl": "materials/finals/overall_2016_Applmath_Overall_.pdf",
      "totalSlides": 1,
      "displayName": "2016 丘赛清华总决赛（综合赛）"
    },
    "overall_2017_Applmath_Overall_.pdf": {
      "pdfUrl": "materials/finals/overall_2017_Applmath_Overall_.pdf",
      "totalSlides": 1,
      "displayName": "2017 丘赛清华总决赛（综合赛）"
    },
    "overall_2018_Applmath_Overall_.pdf": {
      "pdfUrl": "materials/finals/overall_2018_Applmath_Overall_.pdf",
      "totalSlides": 1,
      "displayName": "2018 丘赛清华总决赛（综合赛）"
    },
    "overall_2019_Applmath_Overall_.pdf": {
      "pdfUrl": "materials/finals/overall_2019_Applmath_Overall_.pdf",
      "totalSlides": 1,
      "displayName": "2019 丘赛清华总决赛（综合赛）"
    },
    "overall_2020_Applmath_Overall_pwd_Yau-ACM20.pdf": {
      "pdfUrl": "materials/finals/overall_2020_Applmath_Overall_pwd_Yau-ACM20.pdf",
      "totalSlides": 1,
      "displayName": "2020 丘赛清华总决赛（综合赛）"
    },
    "overall_2021_Applmath_Overall_.pdf": {
      "pdfUrl": "materials/finals/overall_2021_Applmath_Overall_.pdf",
      "totalSlides": 2,
      "displayName": "2021 丘赛清华总决赛（综合赛）"
    },
    "overall_2022_Applmath_Overall_.pdf": {
      "pdfUrl": "materials/finals/overall_2022_Applmath_Overall_.pdf",
      "totalSlides": 1,
      "displayName": "2022 丘赛清华总决赛（综合赛）"
    },
    "overall_2023_ACM_Overall_.pdf": {
      "pdfUrl": "materials/finals/overall_2023_ACM_Overall_.pdf",
      "totalSlides": 1,
      "displayName": "2023 丘赛清华总决赛（综合赛）"
    },
    "overall_2024_ACM_Overall_.pdf": {
      "pdfUrl": "materials/finals/overall_2024_ACM_Overall_.pdf",
      "totalSlides": 2,
      "displayName": "2024 丘赛清华总决赛（综合赛）"
    },
    "overall_2025_ACM_Overall_.pdf": {
      "pdfUrl": "materials/finals/overall_2025_ACM_Overall_.pdf",
      "totalSlides": 1,
      "displayName": "2025 丘赛清华总决赛（综合赛）"
    },
    "team_2012_Applmath_Team_.pdf": {
      "pdfUrl": "materials/finals/team_2012_Applmath_Team_.pdf",
      "totalSlides": 1,
      "displayName": "2012 丘赛清华总决赛（团体赛）"
    },
    "team_2014_Applied_Team_.pdf": {
      "pdfUrl": "materials/finals/team_2014_Applied_Team_.pdf",
      "totalSlides": 3,
      "displayName": "2014 丘赛清华总决赛（团体赛）"
    },
    "team_2015_Applied_Team_.pdf": {
      "pdfUrl": "materials/finals/team_2015_Applied_Team_.pdf",
      "totalSlides": 2,
      "displayName": "2015 丘赛清华总决赛（团体赛）"
    },
    "team_2017_Applied_Team_.pdf": {
      "pdfUrl": "materials/finals/team_2017_Applied_Team_.pdf",
      "totalSlides": 2,
      "displayName": "2017 丘赛清华总决赛（团体赛）"
    },
    "team_2017_Applied_Team_2_.pdf": {
      "pdfUrl": "materials/finals/team_2017_Applied_Team_2_.pdf",
      "totalSlides": 2,
      "displayName": "2017 丘赛清华总决赛（团体赛）"
    },
    "team_2017_Applmath_Team_.pdf": {
      "pdfUrl": "materials/finals/team_2017_Applmath_Team_.pdf",
      "totalSlides": 1,
      "displayName": "2017 丘赛清华总决赛（团体赛）"
    },
    "team_2018_Applied_Team_.pdf": {
      "pdfUrl": "materials/finals/team_2018_Applied_Team_.pdf",
      "totalSlides": 1,
      "displayName": "2018 丘赛清华总决赛（团体赛）"
    },
    "team_2019_Applied_Team_.pdf": {
      "pdfUrl": "materials/finals/team_2019_Applied_Team_.pdf",
      "totalSlides": 2,
      "displayName": "2019 丘赛清华总决赛（团体赛）"
    },
    "team_2023_ACM_GROUP_3_choose_2_.pdf": {
      "pdfUrl": "materials/finals/team_2023_ACM_GROUP_3_choose_2_.pdf",
      "totalSlides": 2,
      "displayName": "2023 丘赛清华总决赛（团体赛）"
    },
    "team_2024_ACM_Team_.pdf": {
      "pdfUrl": "materials/finals/team_2024_ACM_Team_.pdf",
      "totalSlides": 3,
      "displayName": "2024 丘赛清华总决赛（团体赛）"
    },
    "team_2025_ACM_Team_.pdf": {
      "pdfUrl": "materials/finals/team_2025_ACM_Team_.pdf",
      "totalSlides": 2,
      "displayName": "2025 丘赛清华总决赛（团体赛）"
    },
    "yau-acm-2027-prep-plan.pdf": {
      "pdfUrl": "materials/syllabus/yau-acm-2027-prep-plan.pdf",
      "totalSlides": 20,
      "displayName": "2027 备赛逐日计划"
    },
    "yau-acm-official-syllabus.pdf": {
      "pdfUrl": "materials/syllabus/yau-acm-official-syllabus.pdf",
      "totalSlides": 3,
      "displayName": "官方考试大纲"
    },
    "boyd-vandenberghe-convex-optimization.pdf": {
      "pdfUrl": "materials/textbooks/boyd-vandenberghe-convex-optimization.pdf",
      "totalSlides": 714,
      "displayName": "Boyd & Vandenberghe《凸优化》"
    },
    "brenner-scott-fem-2008.pdf": {
      "pdfUrl": "materials/textbooks/brenner-scott-fem-2008.pdf",
      "totalSlides": 404,
      "displayName": "Brenner & Scott《有限元数学理论》"
    },
    "conte-deboor-elementary-numerical-analysis.pdf": {
      "pdfUrl": "materials/textbooks/conte-deboor-elementary-numerical-analysis.pdf",
      "totalSlides": 445,
      "displayName": "Conte & de Boor《基础数值分析》"
    },
    "eth-hiptmair-numpde-2025.pdf": {
      "pdfUrl": "materials/textbooks/eth-hiptmair-numpde-2025.pdf",
      "totalSlides": 1018,
      "displayName": "ETH Hiptmair《偏微分方程数值方法》2025"
    },
    "eth-numcse-numerical-book.pdf": {
      "pdfUrl": "materials/textbooks/eth-numcse-numerical-book.pdf",
      "totalSlides": 397,
      "displayName": "ETH Zürich《数值计算科学与工程》"
    },
    "golub-van-loan-matrix-computations-3e.pdf": {
      "pdfUrl": "materials/textbooks/golub-van-loan-matrix-computations-3e.pdf",
      "totalSlides": 723,
      "displayName": "Golub & Van Loan《矩阵计算》3e"
    },
    "hairer-complete-numerical-notes.pdf": {
      "pdfUrl": "materials/textbooks/hairer-complete-numerical-notes.pdf",
      "totalSlides": 168,
      "displayName": "Hairer《完整数值分析讲义》"
    },
    "hairer-norsett-wanner-ode-vol1.pdf": {
      "pdfUrl": "materials/textbooks/hairer-norsett-wanner-ode-vol1.pdf",
      "totalSlides": 539,
      "displayName": "Hairer–Nørsett–Wanner《常微分方程数值解》Vol.1"
    },
    "leveque-fdm-ode-pde-am585.pdf": {
      "pdfUrl": "materials/textbooks/leveque-fdm-ode-pde-am585.pdf",
      "totalSlides": 125,
      "displayName": "LeVeque《常/偏微分方程有限差分法》"
    },
    "leveque-fem-notes.pdf": {
      "pdfUrl": "materials/textbooks/leveque-fem-notes.pdf",
      "totalSlides": 5,
      "displayName": "LeVeque《有限元方法讲义》"
    },
    "mpm-computational-reference.pdf": {
      "pdfUrl": "materials/textbooks/mpm-computational-reference.pdf",
      "totalSlides": 605,
      "displayName": "MPM 连续介质数值计算参考手册"
    },
    "owen-monte-carlo-qmc.pdf": {
      "pdfUrl": "materials/textbooks/owen-monte-carlo-qmc.pdf",
      "totalSlides": 197,
      "displayName": "Art Owen《蒙特卡洛与拟蒙特卡洛方法》"
    },
    "saad-iterative-methods-sparse-2e.pdf": {
      "pdfUrl": "materials/textbooks/saad-iterative-methods-sparse-2e.pdf",
      "totalSlides": 567,
      "displayName": "Saad《大型稀疏线性系统迭代法》2e"
    },
    "stanford-vmls-boyd-vandenberghe.pdf": {
      "pdfUrl": "materials/textbooks/stanford-vmls-boyd-vandenberghe.pdf",
      "totalSlides": 473,
      "displayName": "Boyd & Vandenberghe《应用线性代数导论》"
    },
    "trefethen-bau-numerical-linear-algebra.pdf": {
      "pdfUrl": "materials/textbooks/trefethen-bau-numerical-linear-algebra.pdf",
      "totalSlides": 371,
      "displayName": "Trefethen & Bau《数值线性代数》"
    },
    "wan-intro-calculus-of-variations.pdf": {
      "pdfUrl": "materials/textbooks/wan-intro-calculus-of-variations.pdf",
      "totalSlides": 7,
      "displayName": "Wan《变分法导论及应用》"
    },
    "03_first6.pdf": {
      "pdfUrl": "materials/uni-notes/03_first6.pdf",
      "totalSlides": 55,
      "displayName": "first6"
    },
    "03_notes.pdf": {
      "pdfUrl": "materials/uni-notes/03_notes.pdf",
      "totalSlides": 87,
      "displayName": "notes"
    },
    "04_MIT10_34F15_Lec01.pdf": {
      "pdfUrl": "materials/uni-notes/04_MIT10_34F15_Lec01.pdf",
      "totalSlides": 31,
      "displayName": "MIT10 34F15 Lec01"
    },
    "04_MIT10_34F15_Lec12.pdf": {
      "pdfUrl": "materials/uni-notes/04_MIT10_34F15_Lec12.pdf",
      "totalSlides": 27,
      "displayName": "MIT10 34F15 Lec12"
    },
    "04_MIT10_34F15_Lec13.pdf": {
      "pdfUrl": "materials/uni-notes/04_MIT10_34F15_Lec13.pdf",
      "totalSlides": 22,
      "displayName": "MIT10 34F15 Lec13"
    },
    "04_MIT10_34F15_Lec18.pdf": {
      "pdfUrl": "materials/uni-notes/04_MIT10_34F15_Lec18.pdf",
      "totalSlides": 26,
      "displayName": "MIT10 34F15 Lec18"
    },
    "05_Fall_18.335_Lecture10.pdf": {
      "pdfUrl": "materials/uni-notes/05_Fall_18.335_Lecture10.pdf",
      "totalSlides": 10,
      "displayName": "Fall 18.335 Lecture10"
    },
    "05_Fall_18.335_Lecture11.pdf": {
      "pdfUrl": "materials/uni-notes/05_Fall_18.335_Lecture11.pdf",
      "totalSlides": 9,
      "displayName": "Fall 18.335 Lecture11"
    },
    "05_Fall_18.335_Lecture13.pdf": {
      "pdfUrl": "materials/uni-notes/05_Fall_18.335_Lecture13.pdf",
      "totalSlides": 11,
      "displayName": "Fall 18.335 Lecture13"
    },
    "05_Fall_18.335_Lecture24.pdf": {
      "pdfUrl": "materials/uni-notes/05_Fall_18.335_Lecture24.pdf",
      "totalSlides": 9,
      "displayName": "Fall 18.335 Lecture24"
    },
    "05_slides_ch03_ls02.pdf": {
      "pdfUrl": "materials/uni-notes/05_slides_ch03_ls02.pdf",
      "totalSlides": 38,
      "displayName": "slides ch03 ls02"
    },
    "06_chap2.pdf": {
      "pdfUrl": "materials/uni-notes/06_chap2.pdf",
      "totalSlides": 34,
      "displayName": "chap2"
    },
    "06_chap3.pdf": {
      "pdfUrl": "materials/uni-notes/06_chap3.pdf",
      "totalSlides": 30,
      "displayName": "chap3"
    },
    "06_chap6.pdf": {
      "pdfUrl": "materials/uni-notes/06_chap6.pdf",
      "totalSlides": 14,
      "displayName": "chap6"
    },
    "06_week5.pdf": {
      "pdfUrl": "materials/uni-notes/06_week5.pdf",
      "totalSlides": 18,
      "displayName": "week5"
    },
    "08_Hunter_Asymptotic_Analysis_and_Singular_Perturbation.pdf": {
      "pdfUrl": "materials/uni-notes/08_Hunter_Asymptotic_Analysis_and_Singular_Perturbation.pdf",
      "totalSlides": 91,
      "displayName": "Hunter Asymptotic Analysis and Singular Perturbation"
    },
    "08_hwI.pdf": {
      "pdfUrl": "materials/uni-notes/08_hwI.pdf",
      "totalSlides": 12,
      "displayName": "hwI"
    },
    "08_hwII.pdf": {
      "pdfUrl": "materials/uni-notes/08_hwII.pdf",
      "totalSlides": 9,
      "displayName": "hwII"
    },
    "08_hwV1.pdf": {
      "pdfUrl": "materials/uni-notes/08_hwV1.pdf",
      "totalSlides": 5,
      "displayName": "hwV1"
    },
    "08_second1.pdf": {
      "pdfUrl": "materials/uni-notes/08_second1.pdf",
      "totalSlides": 9,
      "displayName": "second1"
    },
    "09_additional_exercises.pdf": {
      "pdfUrl": "materials/uni-notes/09_additional_exercises.pdf",
      "totalSlides": 316,
      "displayName": "additional exercises"
    },
    "09_bv_cvxslides.pdf": {
      "pdfUrl": "materials/uni-notes/09_bv_cvxslides.pdf",
      "totalSlides": 402,
      "displayName": "bv cvxslides"
    },
    "09_bv_cvxslides_original.pdf": {
      "pdfUrl": "materials/uni-notes/09_bv_cvxslides_original.pdf",
      "totalSlides": 301,
      "displayName": "bv cvxslides original"
    },
    "09_l1_ext_slides.pdf": {
      "pdfUrl": "materials/uni-notes/09_l1_ext_slides.pdf",
      "totalSlides": 21,
      "displayName": "l1 ext slides"
    },
    "09_subgradients_slides.pdf": {
      "pdfUrl": "materials/uni-notes/09_subgradients_slides.pdf",
      "totalSlides": 37,
      "displayName": "subgradients slides"
    },
    "10_Ch-intro.pdf": {
      "pdfUrl": "materials/uni-notes/10_Ch-intro.pdf",
      "totalSlides": 47,
      "displayName": "Ch intro"
    },
    "10_Ch-processes.pdf": {
      "pdfUrl": "materials/uni-notes/10_Ch-processes.pdf",
      "totalSlides": 84,
      "displayName": "Ch processes"
    },
    "10_lec1.pdf": {
      "pdfUrl": "materials/uni-notes/10_lec1.pdf",
      "totalSlides": 18,
      "displayName": "lec1"
    },
    "10_MIT6_231F15_Notes.pdf": {
      "pdfUrl": "materials/uni-notes/10_MIT6_231F15_Notes.pdf",
      "totalSlides": 303,
      "displayName": "MIT6 231F15 Notes"
    },
    "11_NumericalAnalysis-August-2012.pdf": {
      "pdfUrl": "materials/uni-notes/11_NumericalAnalysis-August-2012.pdf",
      "totalSlides": 2,
      "displayName": "NumericalAnalysis August 2012"
    },
    "11_NumericalAnalysis-August-2013.pdf": {
      "pdfUrl": "materials/uni-notes/11_NumericalAnalysis-August-2013.pdf",
      "totalSlides": 2,
      "displayName": "NumericalAnalysis August 2013"
    },
    "11_NumericalAnalysis-January-2013.pdf": {
      "pdfUrl": "materials/uni-notes/11_NumericalAnalysis-January-2013.pdf",
      "totalSlides": 2,
      "displayName": "NumericalAnalysis January 2013"
    },
    "11_NumericalAnalysis-January-2014.pdf": {
      "pdfUrl": "materials/uni-notes/11_NumericalAnalysis-January-2014.pdf",
      "totalSlides": 3,
      "displayName": "NumericalAnalysis January 2014"
    },
    "11_NumericalAnalysis-OlderExams.pdf": {
      "pdfUrl": "materials/uni-notes/11_NumericalAnalysis-OlderExams.pdf",
      "totalSlides": 76,
      "displayName": "NumericalAnalysis OlderExams"
    },
    "11_ODE-OlderExams.pdf": {
      "pdfUrl": "materials/uni-notes/11_ODE-OlderExams.pdf",
      "totalSlides": 60,
      "displayName": "ODE OlderExams"
    },
    "11_PDE-January-2014.pdf": {
      "pdfUrl": "materials/uni-notes/11_PDE-January-2014.pdf",
      "totalSlides": 3,
      "displayName": "PDE January 2014"
    },
    "11_PDE-OlderExams.pdf": {
      "pdfUrl": "materials/uni-notes/11_PDE-OlderExams.pdf",
      "totalSlides": 76,
      "displayName": "PDE OlderExams"
    },
    "2010_Applied_Computational_Probability_and_Statistics-individual.pdf": {
      "pdfUrl": "materials/written/2010_Applied_Computational_Probability_and_Statistics-individual.pdf",
      "totalSlides": 2,
      "displayName": "2010 丘赛半决赛个人笔试原卷"
    },
    "2010_Applied_Computational_Probability_and_Statistics-team.pdf": {
      "pdfUrl": "materials/written/2010_Applied_Computational_Probability_and_Statistics-team.pdf",
      "totalSlides": 3,
      "displayName": "2010 丘赛半决赛团体卷"
    },
    "2011_2.AppliedMathProb-Individual-2011.pdf": {
      "pdfUrl": "materials/written/2011_2.AppliedMathProb-Individual-2011.pdf",
      "totalSlides": 3,
      "displayName": "2011 丘赛半决赛个人笔试原卷"
    },
    "2011_6.AppliedMathProb-Team-2011.pdf": {
      "pdfUrl": "materials/written/2011_6.AppliedMathProb-Team-2011.pdf",
      "totalSlides": 2,
      "displayName": "2011 丘赛半决赛团体卷"
    },
    "2012_Applied2012individual.pdf": {
      "pdfUrl": "materials/written/2012_Applied2012individual.pdf",
      "totalSlides": 3,
      "displayName": "2012 丘赛半决赛个人笔试原卷"
    },
    "2012_Applied2012team.pdf": {
      "pdfUrl": "materials/written/2012_Applied2012team.pdf",
      "totalSlides": 3,
      "displayName": "2012 丘赛半决赛团体卷"
    },
    "2013_2013-Team-Computational-and-Applied-Mathematics.pdf": {
      "pdfUrl": "materials/written/2013_2013-Team-Computational-and-Applied-Mathematics.pdf",
      "totalSlides": 4,
      "displayName": "2013 丘赛半决赛团体卷"
    },
    "2013_applied2013_individual_.pdf": {
      "pdfUrl": "materials/written/2013_applied2013_individual_.pdf",
      "totalSlides": 3,
      "displayName": "2013 丘赛半决赛个人笔试原卷"
    },
    "2014_applied2014_individual_.pdf": {
      "pdfUrl": "materials/written/2014_applied2014_individual_.pdf",
      "totalSlides": 3,
      "displayName": "2014 丘赛半决赛个人笔试原卷"
    },
    "2014_applied2014_team_.pdf": {
      "pdfUrl": "materials/written/2014_applied2014_team_.pdf",
      "totalSlides": 2,
      "displayName": "2014 丘赛半决赛团体卷"
    },
    "2015_applied2015-individual.pdf": {
      "pdfUrl": "materials/written/2015_applied2015-individual.pdf",
      "totalSlides": 2,
      "displayName": "2015 丘赛半决赛个人笔试原卷"
    },
    "2015_team-applied2015.pdf": {
      "pdfUrl": "materials/written/2015_team-applied2015.pdf",
      "totalSlides": 2,
      "displayName": "2015 丘赛半决赛团体卷"
    },
    "2016_2016-Team-Computational-and-Applied-Mathematics.pdf": {
      "pdfUrl": "materials/written/2016_2016-Team-Computational-and-Applied-Mathematics.pdf",
      "totalSlides": 2,
      "displayName": "2016 丘赛半决赛团体卷"
    },
    "2016_applied2016-individual.pdf": {
      "pdfUrl": "materials/written/2016_applied2016-individual.pdf",
      "totalSlides": 3,
      "displayName": "2016 丘赛半决赛个人笔试原卷"
    },
    "2017_2017-Team-Computational-and-Applied-Mathematics.pdf": {
      "pdfUrl": "materials/written/2017_2017-Team-Computational-and-Applied-Mathematics.pdf",
      "totalSlides": 3,
      "displayName": "2017 丘赛半决赛团体卷"
    },
    "2017_applied2017-individual.pdf": {
      "pdfUrl": "materials/written/2017_applied2017-individual.pdf",
      "totalSlides": 3,
      "displayName": "2017 丘赛半决赛个人笔试原卷"
    },
    "2018_2018-Team-Computational-and-Applied-Mathematics.pdf": {
      "pdfUrl": "materials/written/2018_2018-Team-Computational-and-Applied-Mathematics.pdf",
      "totalSlides": 3,
      "displayName": "2018 丘赛半决赛团体卷"
    },
    "2018_applied2018-individual.pdf": {
      "pdfUrl": "materials/written/2018_applied2018-individual.pdf",
      "totalSlides": 3,
      "displayName": "2018 丘赛半决赛个人笔试原卷"
    },
    "2019_AppliedMath2019-individual.pdf": {
      "pdfUrl": "materials/written/2019_AppliedMath2019-individual.pdf",
      "totalSlides": 2,
      "displayName": "2019 丘赛半决赛个人笔试原卷"
    },
    "2019_AppliedMath2019-team.pdf": {
      "pdfUrl": "materials/written/2019_AppliedMath2019-team.pdf",
      "totalSlides": 1,
      "displayName": "2019 丘赛半决赛团体卷"
    },
    "2020_computational_and_applied_20.pdf": {
      "pdfUrl": "materials/written/2020_computational_and_applied_20.pdf",
      "totalSlides": 2,
      "displayName": "2020 丘赛半决赛个人笔试原卷"
    },
    "2020_computational_and_applied_soln_20.pdf": {
      "pdfUrl": "materials/written/2020_computational_and_applied_soln_20.pdf",
      "totalSlides": 6,
      "displayName": "2020 丘赛半决赛官方解答"
    },
    "2021_computational_and_applied_21s.pdf": {
      "pdfUrl": "materials/written/2021_computational_and_applied_21s.pdf",
      "totalSlides": 2,
      "displayName": "2021 丘赛半决赛个人笔试原卷"
    },
    "2021_computational_and_applied_21s_soln.pdf": {
      "pdfUrl": "materials/written/2021_computational_and_applied_21s_soln.pdf",
      "totalSlides": 8,
      "displayName": "2021 丘赛半决赛官方解答"
    },
    "2022_computational_and_applied_22s.pdf": {
      "pdfUrl": "materials/written/2022_computational_and_applied_22s.pdf",
      "totalSlides": 3,
      "displayName": "2022 丘赛半决赛个人笔试原卷"
    },
    "2022_computational_and_applied_22s_soln.pdf": {
      "pdfUrl": "materials/written/2022_computational_and_applied_22s_soln.pdf",
      "totalSlides": 7,
      "displayName": "2022 丘赛半决赛官方解答"
    },
    "2023_Computational_Applied.pdf": {
      "pdfUrl": "materials/written/2023_Computational_Applied.pdf",
      "totalSlides": 3,
      "displayName": "2023 丘赛半决赛个人笔试原卷"
    },
    "2024_2024_Computational_Math.pdf": {
      "pdfUrl": "materials/written/2024_2024_Computational_Math.pdf",
      "totalSlides": 3,
      "displayName": "2024 丘赛半决赛个人笔试原卷"
    },
    "2025_computational_and_applied_math.pdf": {
      "pdfUrl": "materials/written/2025_computational_and_applied_math.pdf",
      "totalSlides": 3,
      "displayName": "2025 丘赛半决赛个人笔试原卷"
    },
    "2026_2026_Computation.pdf": {
      "pdfUrl": "materials/written/2026_2026_Computation.pdf",
      "totalSlides": 2,
      "displayName": "2026 丘赛半决赛个人笔试原卷"
    }
  },
  "chapterToDeck": {
    "ch1": "03_notes.pdf",
    "ch2": "04_MIT10_34F15_Lec01.pdf",
    "ch3": "05_Fall_18.335_Lecture10.pdf",
    "ch4": "06_chap2.pdf",
    "ch5": "06_chap3.pdf",
    "ch6": "09_bv_cvxslides.pdf"
  }
};

export const SITE_CONFIG: SiteConfig = {
  ...RAW,
  examSchedule: {
    ...RAW.examSchedule,
    status: RAW.examSchedule.status as 'projected' | 'official',
  },
  classifyPaperGroup(p: MockPaper) {
    if (p.title.includes('大题核心引理') || p.title.includes('引理独立证明') || p.title.includes('步骤拆解')) {
      return '大题核心引理与关键步骤拆解 · 客观与短证';
    }
    if (/(MIT|剑桥 Part III|UC 伯克利|哈佛数学系|CU Boulder|UIowa)/.test(p.title)) {
      return '名校博士资格考与 Part III 真题卷';
    }
    if (p.title.includes('超纲客观精测')) {
      return '博士资格考超纲客观精测 · 自动判分';
    }
    if (p.title.includes('博士资格考与研究前沿') || p.title.includes('研究前沿超纲')) {
      return '博士资格考与研究前沿超纲卷';
    }
    if (p.title.includes('专项速测') || p.title.includes('自动判分')) {
      return '6 大模块概念公式速测 · 自动判分';
    }
    if (p.title.includes('总决赛')) {
      return '清华总决赛面试原卷 · Individual / Overall / Team';
    }
    return '半决赛笔试原卷 · 2019–2026';
  },
};
