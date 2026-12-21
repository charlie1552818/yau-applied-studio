export interface LabMeta {
  id: string;
  part: 1 | 2;
  moduleId: string;
  moduleLabel: string;
  title: string;
  summary: string;
  misconception: string;
  examProblemId: string;
  cardIds: string[];
}

export const LAB_CATALOG: LabMeta[] = [
  {
    id: 'acm-runge',
    part: 1,
    moduleId: 'ch1',
    moduleLabel: '模块 1 · 插值、逼近与 FFT',
    title: 'Runge 现象、Chebyshev 节点与高斯求积实验台',
    summary: '调节多项式次数 n 并切换等距节点与 Chebyshev 极值/零点节点，实时对比插值曲线、勒贝格常数 Λ_n 与几何收敛误差。',
    misconception: '误以为提高等距插值多项式次数总能令光滑函数一致逼近误差趋于零',
    examProblemId: 'acm-p-1',
    cardIds: ['kc-ch1-1', 'kc-ch1-2', 'kc-ch1-3'],
  },
  {
    id: 'acm-newton',
    part: 1,
    moduleId: 'ch2',
    moduleLabel: '模块 2 · 非线性方程与不动点',
    title: '不动点压缩、牛顿法与重根退化收敛阶实验',
    summary: '对比不动点压缩（2021 P3）、标准牛顿法、重根退化、修正牛顿法与三阶两点中点法（2025 P1）的迭代几何与对数误差曲线。',
    misconception: '把牛顿法误认为对所有零点都保持二阶收敛，忽视重根处退化为 (m−1)/m 线性速率',
    examProblemId: 'acm-p-3',
    cardIds: ['kc-ch2-1', 'kc-ch2-2', 'kc-ch2-3'],
  },
  {
    id: 'acm-svd-cg',
    part: 1,
    moduleId: 'ch3',
    moduleLabel: '模块 3 · 数值线性代数与 Krylov',
    title: '矩阵条件数 κ(A)、SVD 低秩逼近与共轭梯度收敛实验台',
    summary: '拖动条件数 κ 与切换谱分布（均匀谱 vs 双群聚类谱），实时运行最速下降法与共轭梯度法并对比 √κ 切比雪夫上界。',
    misconception: '误以为共轭梯度收敛只取决于 κ(A)，忽视特征值聚类时 Krylov 子空间可提前大幅收敛',
    examProblemId: 'acm-p-5',
    cardIds: ['kc-ch3-1', 'kc-ch3-2', 'kc-ch3-3'],
  },
  {
    id: 'acm-stiff-ode',
    part: 2,
    moduleId: 'ch4',
    moduleLabel: '模块 4 · 常微分方程与刚性系统',
    title: '刚性 ODE 绝对稳定域、显/隐式欧拉与 RK4/BDF 对比',
    summary: '以 2025 P6 刚性系统为模型，联动调节刚性特征值与步长 h，实时观察复平面稳定域落点、FE 爆破、梯形法锯齿振荡与 BE/BDF2 阻尼。',
    misconception: '混淆 A-稳定性与 L-稳定性，误以为梯形法对极大刚性步长也能平滑单调衰减',
    examProblemId: 'acm-p-7',
    cardIds: ['kc-ch4-1', 'kc-ch4-2', 'kc-ch4-3'],
  },
  {
    id: 'acm-cfl-pde',
    part: 2,
    moduleId: 'ch5',
    moduleLabel: '模块 5 · 偏微分方程 FDM/FEM',
    title: '偏微分方程 CFL 稳定性、von Neumann 放大因子与热方程/迎风格式',
    summary: '切换热方程 FTCS / Crank-Nicolson 与平流迎风 / FTCS，拖动网格比 r 或 Courant 数 ν，实时观察 |g(ξ)| 越界与一维空间解爆破。',
    misconception: '把 CFL 条件当成稳定的充分条件，忽略平流 FTCS 在 ν ≤ 1 时依然无条件发散',
    examProblemId: 'acm-p-9',
    cardIds: ['kc-ch5-1', 'kc-ch5-2', 'kc-ch5-3'],
  },
  {
    id: 'acm-kkt-cvx',
    part: 2,
    moduleId: 'ch6',
    moduleLabel: '模块 6 · 最优化与对偶 KKT',
    title: '凸优化 KKT 条件、Lagrange 对偶与梯度下降步长实验台',
    summary: '调节条件数 L/μ、梯度步长 α 与半空间约束紧度 c，在二维等高线上直观呈现 KKT 法锥对齐 −∇f(x*)=λ∇g(x*) 与 α > 2/L 发散。',
    misconception: '把无约束步长上界 2/L 误记为 1/μ，或忽略互补松弛中非活跃约束乘子必为零',
    examProblemId: 'acm-p-11',
    cardIds: ['kc-ch6-1', 'kc-ch6-2', 'kc-ch6-3'],
  },
];

export const LAB_META_BY_ID: Record<string, LabMeta> = Object.fromEntries(
  LAB_CATALOG.map((item) => [item.id, item]),
);
