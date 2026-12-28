import { useMemo, useState } from 'react';
import type { ComponentType } from 'react';
import { LabShell } from './LabShell';

export interface LabWidgetProps {
  onJumpToExam?: (problemId: string) => void;
}

const PALETTE = {
  bg: '#F8F6F1',
  panel: '#F2EEE5',
  grid: '#E2DACB',
  border: '#C8BFAF',
  ink: '#1C1B18',
  muted: '#6B655B',
  blue: '#265C8F',
  red: '#B84A27',
  green: '#2E6F40',
  amber: '#9A6B16',
} as const;

const MONO_FONT = "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace";

function fmt(val: number, digits = 3): string {
  if (!Number.isFinite(val)) return '∞';
  const rounded = Math.abs(val) < Math.pow(10, -(digits + 1)) ? 0 : val;
  return rounded.toFixed(digits);
}

function fmtSci(val: number): string {
  if (!Number.isFinite(val)) return '∞';
  if (val === 0) return '0';
  if (Math.abs(val) >= 1e-3 && Math.abs(val) < 1e4) return val.toFixed(4);
  return val.toExponential(2);
}

function clamp(val: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, val));
}

function pointsToPath(pts: ReadonlyArray<readonly [number, number]>): string {
  if (pts.length === 0) return '';
  let d = `M ${pts[0][0].toFixed(2)} ${pts[0][1].toFixed(2)}`;
  for (let i = 1; i < pts.length; i++) {
    d += ` L ${pts[i][0].toFixed(2)} ${pts[i][1].toFixed(2)}`;
  }
  return d;
}

// ============================================================================
// LAB 1: acm-runge — Runge Phenomenon, Chebyshev Nodes & Quadrature Lab
// ============================================================================

type NodeScheme = 'equispaced' | 'cheb-extrema' | 'cheb-roots';
type TargetFn = 'runge' | 'abs';

function evalTarget(x: number, fn: TargetFn): number {
  return fn === 'runge' ? 1 / (1 + 25 * x * x) : Math.abs(x);
}

function buildNodes(n: number, scheme: NodeScheme): number[] {
  const xs: number[] = [];
  if (scheme === 'equispaced') {
    for (let k = 0; k <= n; k++) xs.push(-1 + (2 * k) / n);
  } else if (scheme === 'cheb-extrema') {
    // 2021 Written P1 Chebyshev-Lobatto extrema x_k = cos(k pi / n)
    for (let k = 0; k <= n; k++) xs.push(Math.cos((k * Math.PI) / n));
  } else {
    // Chebyshev roots x_k = cos((2k+1)pi / (2n+2))
    for (let k = 0; k <= n; k++) xs.push(Math.cos(((2 * k + 1) * Math.PI) / (2 * n + 2)));
  }
  return xs;
}

function baryWeights(xs: number[]): number[] {
  const m = xs.length;
  const w = new Array<number>(m).fill(1);
  for (let j = 0; j < m; j++) {
    let prod = 1;
    for (let k = 0; k < m; k++) {
      if (k !== j) prod *= xs[j] - xs[k];
    }
    w[j] = 1 / prod;
  }
  return w;
}

function evalBaryInterp(x: number, xs: number[], ys: number[], w: number[]): { val: number; lebesgue: number } {
  const m = xs.length;
  for (let j = 0; j < m; j++) {
    if (Math.abs(x - xs[j]) < 1e-13) return { val: ys[j], lebesgue: 1 };
  }
  let num = 0;
  let den = 0;
  let absSum = 0;
  for (let j = 0; j < m; j++) {
    const term = w[j] / (x - xs[j]);
    num += term * ys[j];
    den += term;
    absSum += Math.abs(term);
  }
  return { val: num / den, lebesgue: absSum / Math.abs(den) };
}

function AcmRungeLab({ onJumpToExam }: LabWidgetProps) {
  const [deg, setDeg] = useState(10);
  const [scheme, setScheme] = useState<NodeScheme>('equispaced');
  const [target, setTarget] = useState<TargetFn>('runge');

  const data = useMemo(() => {
    const xs = buildNodes(deg, scheme);
    const ys = xs.map((x) => evalTarget(x, target));
    const w = baryWeights(xs);

    const nSamples = 200;
    const gridX: number[] = [];
    const exactY: number[] = [];
    const polyY: number[] = [];
    let maxErr = 0;
    let lebesgueConst = 0;
    for (let i = 0; i <= nSamples; i++) {
      const x = -1 + (2 * i) / nSamples;
      const fVal = evalTarget(x, target);
      const { val, lebesgue } = evalBaryInterp(x, xs, ys, w);
      gridX.push(x);
      exactY.push(fVal);
      polyY.push(val);
      maxErr = Math.max(maxErr, Math.abs(fVal - val));
      lebesgueConst = Math.max(lebesgueConst, lebesgue);
    }

    // Error vs degree n = 2..16 for equispaced vs Chebyshev extrema
    const degList = [2, 4, 6, 8, 10, 12, 14, 16];
    const eqErrs: number[] = [];
    const chErrs: number[] = [];
    for (const d of degList) {
      const xEq = buildNodes(d, 'equispaced');
      const yEq = xEq.map((x) => evalTarget(x, target));
      const wEq = baryWeights(xEq);
      const xCh = buildNodes(d, 'cheb-extrema');
      const yCh = xCh.map((x) => evalTarget(x, target));
      const wCh = baryWeights(xCh);
      let eEq = 0;
      let eCh = 0;
      for (let i = 0; i <= 160; i++) {
        const x = -1 + (2 * i) / 160;
        const fv = evalTarget(x, target);
        eEq = Math.max(eEq, Math.abs(fv - evalBaryInterp(x, xEq, yEq, wEq).val));
        eCh = Math.max(eCh, Math.abs(fv - evalBaryInterp(x, xCh, yCh, wCh).val));
      }
      eqErrs.push(Math.max(eEq, 1e-12));
      chErrs.push(Math.max(eCh, 1e-12));
    }

    // Exact integral vs Gauss-Chebyshev weighted integral diagnostic
    const exactInt = target === 'runge' ? (2 / 5) * Math.atan(5) : 1.0;
    // Composite trapezoid on current equispaced grid vs Clenshaw-Curtis proxy via current poly integral
    let polyInt = 0;
    for (let i = 0; i < nSamples; i++) {
      polyInt += 0.5 * (polyY[i] + polyY[i + 1]) * (gridX[i + 1] - gridX[i]);
    }
    const quadErr = Math.abs(polyInt - exactInt);

    return { xs, ys, gridX, exactY, polyY, maxErr, lebesgueConst, degList, eqErrs, chErrs, exactInt, polyInt, quadErr };
  }, [deg, scheme, target]);

  // Left plot box: x in [-1, 1], y in [-0.6, 1.4]
  const L = { x0: 46, x1: 320, y0: 34, y1: 274 };
  const mapX = (x: number) => L.x0 + ((x + 1) / 2) * (L.x1 - L.x0);
  const mapY = (y: number) => L.y1 - ((clamp(y, -0.65, 1.45) + 0.65) / 2.1) * (L.y1 - L.y0);

  const exactPath = pointsToPath(data.gridX.map((x, i) => [mapX(x), mapY(data.exactY[i])] as const));
  const polyPath = pointsToPath(data.gridX.map((x, i) => [mapX(x), mapY(data.polyY[i])] as const));

  // Right plot box: log10 max error vs degree n in [2, 16], log10 in [-4, 2]
  const R = { x0: 392, x1: 656, y0: 34, y1: 274 };
  const mapDeg = (d: number) => R.x0 + ((d - 2) / 14) * (R.x1 - R.x0);
  const mapLogE = (e: number) => {
    const lg = clamp(Math.log10(Math.max(e, 1e-5)), -4, 2);
    return R.y1 - ((lg + 4) / 6) * (R.y1 - R.y0);
  };
  const eqErrPath = pointsToPath(data.degList.map((d, i) => [mapDeg(d), mapLogE(data.eqErrs[i])] as const));
  const chErrPath = pointsToPath(data.degList.map((d, i) => [mapDeg(d), mapLogE(data.chErrs[i])] as const));

  const schemeLabel =
    scheme === 'equispaced'
      ? '等距节点'
      : scheme === 'cheb-extrema'
        ? 'Chebyshev 极值点 cos(kπ/n)'
        : 'Chebyshev 零点';

  return (
    <LabShell
      labId="acm-runge"
      title="Runge 现象、Chebyshev 节点与多项式插值误差实验台"
      subtitle={'对照 2021 半决赛 P1，实时对比等距节点与 Chebyshev 极值/零点节点的插值曲线、勒贝格常数 $\\Lambda_n$ 与一致误差'}
      moduleTag="模块 1 · 插值与逼近"
      examProblemId="acm-p-1"
      examLinkLabel="直达 2021 P1 精讲"
      onJumpToExam={onJumpToExam}
      onReset={() => {
        setDeg(10);
        setScheme('equispaced');
        setTarget('runge');
      }}
      prediction={{
        question: '在 $[-1,1]$ 上用等距节点对无穷光滑的 Runge 函数 $f(x)=\\frac{1}{1+25x^2}$ 作 $n$ 次多项式插值，当次数从 $n=6$ 增至 $n=14$ 时，最大误差 $\\|f-P_n\\|_\\infty$ 将如何变化？',
        options: [
          '随次数升高单调趋近于 $0$',
          '在区间中部收敛，但在两端点 $\\pm 1$ 附近剧烈振荡并呈指数发散',
          '保持为常数 $1/25$ 不变',
          '在原点 $x=0$ 处出现尖峰发散，而在两端点精确收敛',
        ],
        correctIndex: 1,
        explanation: '等距节点的勒贝格常数 $\\Lambda_n\\sim \\frac{2^n}{e n\\ln n}$ 呈指数暴涨，且 $f(z)=\\frac{1}{1+25z^2}$ 的复极点 $\\pm 0.2i$ 位于等距收敛椭圆内部，导致端点 $\\pm 1$ 附近剧烈发散；换用 Chebyshev 节点即可恢复几何收敛！',
      }}
      experimentPrompt="先把等距节点次数从 n=6 拖到 n=16 观察端点剧烈振荡，再一键切换至「Chebyshev 极值点」对比右侧对数误差曲线与勒贝格常数 Λ_n 的悬殊差距。"
      stateSummary={`当前：${schemeLabel} · 次数 n=${deg} · 勒贝格常数 Λ_n = ${fmt(data.lebesgueConst, 2)} · 一致误差 ‖f−P_n‖_∞ = ${fmtSci(data.maxErr)}`}
      equations={[
        `一致误差与勒贝格常数：$\\|f - P_{${deg}}\\|_\\infty = ${fmtSci(data.maxErr)},\\qquad \\Lambda_{${deg}} = \\max_{x\\in[-1,1]}\\sum_{k=0}^{${deg}}|\\ell_k(x)| = ${fmt(data.lebesgueConst, 2)}$`,
        `积分对比（精确值 vs 插值求积）：$I(f)=${fmt(data.exactInt, 5)},\\quad I(P_{${deg}})=${fmt(data.polyInt, 5)},\\quad |\\Delta I|=${fmtSci(data.quadErr)}$`,
      ]}
      controls={
        <>
          <label className="lab-slider">
            <div className="lab-slider__top">
              <span>插值多项式次数 n</span>
              <span className="lab-slider__val">{deg}</span>
            </div>
            <input type="range" min={2} max={16} step={2} value={deg} onChange={(e) => setDeg(Number(e.target.value))} />
          </label>
          <div className="btn-group" style={{ alignItems: 'center', flexWrap: 'wrap' }}>
            <button
              type="button"
              className={`btn btn--xs ${scheme === 'equispaced' ? 'btn--primary' : 'btn--secondary'}`}
              onClick={() => setScheme('equispaced')}
            >
              等距节点
            </button>
            <button
              type="button"
              className={`btn btn--xs ${scheme === 'cheb-extrema' ? 'btn--primary' : 'btn--secondary'}`}
              onClick={() => setScheme('cheb-extrema')}
            >
              Chebyshev 极值点
            </button>
            <button
              type="button"
              className={`btn btn--xs ${scheme === 'cheb-roots' ? 'btn--primary' : 'btn--secondary'}`}
              onClick={() => setScheme('cheb-roots')}
            >
              Chebyshev 零点
            </button>
            <button
              type="button"
              className={`btn btn--xs ${target === 'runge' ? 'btn--secondary' : 'btn--ghost'}`}
              onClick={() => setTarget((t) => (t === 'runge' ? 'abs' : 'runge'))}
            >
              切换函数：{target === 'runge' ? '1/(1+25x²)' : '|x|'}
            </button>
          </div>
        </>
      }
    >
      <svg viewBox="0 0 680 310" width="680" height="310" role="img" aria-label="Runge 现象与 Chebyshev 插值对比图">
        <rect x="0" y="0" width="680" height="310" fill={PALETTE.bg} />
        {/* Left Panel */}
        <rect x="12" y="12" width="322" height="286" fill={PALETTE.panel} stroke={PALETTE.border} strokeWidth="1" />
        <text x="24" y="27" fontSize="11.5" fontWeight="700" fill={PALETTE.ink}>
          插值曲线 f(x)（蓝）vs P_n(x)（红）
        </text>
        <line x1={L.x0} y1={mapY(0)} x2={L.x1} y2={mapY(0)} stroke={PALETTE.border} strokeDasharray="3 3" />
        <line x1={mapX(0)} y1={L.y0} x2={mapX(0)} y2={L.y1} stroke={PALETTE.border} strokeDasharray="3 3" />
        <line x1={L.x0} y1={L.y0} x2={L.x0} y2={L.y1} stroke={PALETTE.ink} strokeWidth="1.2" />
        <line x1={L.x0} y1={L.y1} x2={L.x1} y2={L.y1} stroke={PALETTE.ink} strokeWidth="1.2" />
        {[-1, -0.5, 0, 0.5, 1].map((v) => (
          <text key={v} x={mapX(v)} y={L.y1 + 13} textAnchor="middle" fontSize="9.5" fontFamily={MONO_FONT} fill={PALETTE.muted}>
            {v}
          </text>
        ))}
        {[-0.5, 0, 0.5, 1.0].map((v) => (
          <text key={v} x={L.x0 - 6} y={mapY(v) + 3} textAnchor="end" fontSize="9.5" fontFamily={MONO_FONT} fill={PALETTE.muted}>
            {v.toFixed(1)}
          </text>
        ))}
        <path d={exactPath} fill="none" stroke={PALETTE.blue} strokeWidth="2.2" />
        <path d={polyPath} fill="none" stroke={PALETTE.red} strokeWidth="2" />
        {data.xs.map((x, idx) => (
          <circle key={idx} cx={mapX(x)} cy={mapY(data.ys[idx])} r="3" fill={PALETTE.ink} stroke={PALETTE.bg} strokeWidth="1" />
        ))}

        {/* Right Panel: Log Error vs Degree */}
        <rect x="346" y="12" width="322" height="286" fill={PALETTE.panel} stroke={PALETTE.border} strokeWidth="1" />
        <text x="358" y="27" fontSize="11.5" fontWeight="700" fill={PALETTE.ink}>
          最大误差 log₁₀‖f − P_n‖_∞ 随次数 n 变化
        </text>
        {[-4, -2, 0, 2].map((lv) => {
          const y = R.y1 - ((lv + 4) / 6) * (R.y1 - R.y0);
          return (
            <g key={lv}>
              <line x1={R.x0} y1={y} x2={R.x1} y2={y} stroke={PALETTE.grid} strokeDasharray={lv === 0 ? '4 3' : undefined} />
              <text x={R.x0 - 6} y={y + 3} textAnchor="end" fontSize="9.5" fontFamily={MONO_FONT} fill={PALETTE.muted}>
                10^{lv}
              </text>
            </g>
          );
        })}
        <line x1={R.x0} y1={R.y0} x2={R.x0} y2={R.y1} stroke={PALETTE.ink} strokeWidth="1.2" />
        <line x1={R.x0} y1={R.y1} x2={R.x1} y2={R.y1} stroke={PALETTE.ink} strokeWidth="1.2" />
        {data.degList.map((d) => (
          <text key={d} x={mapDeg(d)} y={R.y1 + 13} textAnchor="middle" fontSize="9.5" fontFamily={MONO_FONT} fill={PALETTE.muted}>
            {d}
          </text>
        ))}
        <path d={eqErrPath} fill="none" stroke={PALETTE.red} strokeWidth="2.2" />
        <path d={chErrPath} fill="none" stroke={PALETTE.green} strokeWidth="2.2" />
        <line x1={mapDeg(deg)} y1={R.y0} x2={mapDeg(deg)} y2={R.y1} stroke={PALETTE.amber} strokeDasharray="3 3" strokeWidth="1.4" />
        {data.degList.map((d, i) => (
          <g key={d}>
            <circle cx={mapDeg(d)} cy={mapLogE(data.eqErrs[i])} r={d === deg ? 4.5 : 3} fill={PALETTE.red} />
            <circle cx={mapDeg(d)} cy={mapLogE(data.chErrs[i])} r={d === deg ? 4.5 : 3} fill={PALETTE.green} />
          </g>
        ))}
        <text x={R.x1 - 4} y={R.y0 + 14} textAnchor="end" fontSize="10" fontWeight="700" fill={PALETTE.red}>
          ● 等距节点（发散）
        </text>
        <text x={R.x1 - 4} y={R.y0 + 28} textAnchor="end" fontSize="10" fontWeight="700" fill={PALETTE.green}>
          ● Chebyshev 节点（几何收敛）
        </text>
      </svg>
    </LabShell>
  );
}

// ============================================================================
// LAB 2: acm-newton — Fixed-Point Contraction, Newton & Multiplicity Order Lab
// ============================================================================

type RootMethod = 'fixed' | 'newton-simple' | 'newton-mult' | 'newton-mod' | 'midpoint3';

function AcmNewtonLab({ onJumpToExam }: LabWidgetProps) {
  const [method, setMethod] = useState<RootMethod>('newton-mult');
  const [mult, setMult] = useState(2);
  const [x0, setX0] = useState(1.85);

  const sim = useMemo(() => {
    const maxIter = 12;
    const xs: number[] = [x0];
    let root = 1.0;

    if (method === 'fixed') {
      // 2021 P3: 2x - cos(x) = 0, x_{n+1} = 0.5 cos(x_n)
      root = 0.4501836112948736;
      let cur = clamp(x0, -0.5, 2.5);
      xs[0] = cur;
      for (let k = 0; k < maxIter; k++) {
        cur = 0.5 * Math.cos(cur);
        xs.push(cur);
      }
    } else if (method === 'newton-simple' || method === 'midpoint3') {
      // f(x) = x^2 - 2 + 0.15(x - sqrt(2))^3 (simple root sqrt(2) with nonzero f'''!)
      root = Math.SQRT2;
      const f = (x: number) => x * x - 2 + 0.15 * Math.pow(x - root, 3);
      const fp = (x: number) => 2 * x + 0.45 * Math.pow(x - root, 2);
      let cur = clamp(x0, 0.5, 2.6);
      xs[0] = cur;
      for (let k = 0; k < maxIter; k++) {
        const fv = f(cur);
        const fpv = fp(cur);
        if (Math.abs(fpv) < 1e-14 || Math.abs(cur - root) < 1e-15) {
          xs.push(root);
          continue;
        }
        if (method === 'newton-simple') {
          cur = cur - fv / fpv;
        } else {
          // 2025 P1 Midpoint Newton (alpha=1, beta=0.5, cubic convergence!)
          const mid = cur - 0.5 * (fv / fpv);
          const fpmid = fp(mid);
          cur = Math.abs(fpmid) < 1e-14 ? root : cur - fv / fpmid;
        }
        xs.push(cur);
      }
    } else {
      // f(x) = (x - 1)^m * exp(0.25*(x - 1)), root = 1 with multiplicity m
      root = 1.0;
      const f = (x: number) => Math.pow(x - 1, mult) * Math.exp(0.25 * (x - 1));
      const fp = (x: number) =>
        (mult * Math.pow(x - 1, mult - 1) + 0.25 * Math.pow(x - 1, mult)) * Math.exp(0.25 * (x - 1));
      let cur = clamp(x0, 1.15, 2.5);
      xs[0] = cur;
      for (let k = 0; k < maxIter; k++) {
        const fv = f(cur);
        const fpv = fp(cur);
        if (Math.abs(fpv) < 1e-15 || Math.abs(cur - root) < 1e-15) {
          xs.push(root);
          continue;
        }
        const factor = method === 'newton-mod' ? mult : 1;
        cur = cur - (factor * fv) / fpv;
        xs.push(cur);
      }
    }

    const errs = xs.map((v) => Math.max(Math.abs(v - root), 1e-16));
    // Estimate empirical convergence order from last non-saturated triple
    let estOrder = 1.0;
    for (let k = 1; k < errs.length - 1; k++) {
      if (errs[k + 1] > 1e-14 && errs[k] > 1e-13 && errs[k - 1] > 1e-12 && errs[k] !== errs[k - 1]) {
        const num = Math.log(errs[k + 1] / errs[k]);
        const den = Math.log(errs[k] / errs[k - 1]);
        if (Math.abs(den) > 1e-6 && Number.isFinite(num / den)) {
          estOrder = clamp(num / den, 0.5, 4.0);
        }
      }
    }

    const theoreticalOrder =
      method === 'fixed'
        ? '1（线性，C ≈ 0.218）'
        : method === 'newton-simple'
          ? '2（二次收敛）'
          : method === 'midpoint3'
            ? '3（三次中点牛顿）'
            : method === 'newton-mod'
              ? '2（乘重数 m 恢复二次）'
              : mult === 1
                ? '2（单根二次收敛）'
                : `1（重根退化，C = ${(mult - 1) / mult}）`;

    return { xs, errs, root, estOrder, theoreticalOrder };
  }, [method, mult, x0]);

  // Left Panel: Cobweb (fixed) or Tangent/Curve plot
  const L = { x0: 46, x1: 320, y0: 34, y1: 274 };
  const xMin = method === 'fixed' ? -0.2 : 0.4;
  const xMax = 2.6;
  const yMin = method === 'fixed' ? -0.2 : -0.6;
  const yMax = method === 'fixed' ? 1.2 : 3.2;
  const mapX = (x: number) => L.x0 + ((clamp(x, xMin, xMax) - xMin) / (xMax - xMin)) * (L.x1 - L.x0);
  const mapY = (y: number) => L.y1 - ((clamp(y, yMin, yMax) - yMin) / (yMax - yMin)) * (L.y1 - L.y0);

  const curvePts = useMemo(() => {
    const pts: Array<[number, number]> = [];
    for (let i = 0; i <= 140; i++) {
      const x = xMin + (i / 140) * (xMax - xMin);
      let y = 0;
      if (method === 'fixed') y = 0.5 * Math.cos(x);
      else if (method === 'newton-simple' || method === 'midpoint3') y = x * x - 2 + 0.15 * Math.pow(x - Math.SQRT2, 3);
      else y = Math.pow(x - 1, mult) * Math.exp(0.25 * (x - 1));
      pts.push([mapX(x), mapY(y)]);
    }
    return pointsToPath(pts);
  }, [method, mult, xMin, xMax, yMin, yMax]);

  const cobwebPath = useMemo(() => {
    const pts: Array<[number, number]> = [];
    if (method === 'fixed') {
      pts.push([mapX(sim.xs[0]), mapY(0)]);
      for (let k = 0; k < Math.min(7, sim.xs.length - 1); k++) {
        pts.push([mapX(sim.xs[k]), mapY(sim.xs[k + 1])]);
        pts.push([mapX(sim.xs[k + 1]), mapY(sim.xs[k + 1])]);
      }
    } else {
      for (let k = 0; k < Math.min(5, sim.xs.length - 1); k++) {
        const xk = sim.xs[k];
        const yk =
          method === 'newton-simple' || method === 'midpoint3'
            ? xk * xk - 2 + 0.15 * Math.pow(xk - Math.SQRT2, 3)
            : Math.pow(xk - 1, mult) * Math.exp(0.25 * (xk - 1));
        pts.push([mapX(xk), mapY(0)]);
        pts.push([mapX(xk), mapY(yk)]);
        pts.push([mapX(sim.xs[k + 1]), mapY(0)]);
      }
    }
    return pointsToPath(pts);
  }, [method, mult, sim.xs]);

  // Right Panel: log10(|e_k|) vs k = 0..12
  const R = { x0: 392, x1: 656, y0: 34, y1: 274 };
  const mapK = (k: number) => R.x0 + (k / 12) * (R.x1 - R.x0);
  const mapLogErr = (e: number) => {
    const lg = clamp(Math.log10(Math.max(e, 1e-16)), -15, 0.5);
    return R.y1 - ((lg + 15) / 15.5) * (R.y1 - R.y0);
  };
  const errPath = pointsToPath(sim.errs.map((e, k) => [mapK(k), mapLogErr(e)] as const));

  return (
    <LabShell
      labId="acm-newton"
      title="不动点压缩、牛顿法与重根退化收敛阶实验"
      subtitle="实测不动点迭代（2021 P3）、标准牛顿法、$m$ 重根退化、修正牛顿法与三阶两点中点法（2025 P1）"
      moduleTag="模块 2 · 非线性方程"
      examProblemId="acm-p-3"
      examLinkLabel="直达 2025 P1 精讲"
      onJumpToExam={onJumpToExam}
      onReset={() => {
        setMethod('newton-mult');
        setMult(2);
        setX0(1.85);
      }}
      prediction={{
        question: '若 $x^*=1$ 是方程 $(x-1)^3 e^{0.25(x-1)}=0$ 的三重根，直接执行标准牛顿法 $x_{k+1}=x_k-f(x_k)/f\'(x_k)$，其对数误差 $\\log_{10}|e_k|$ 随迭代次数 $k$ 呈现何种曲线？',
        options: [
          '向下弯曲的抛物线（每步有效数字翻倍，二阶收敛）',
          '近似直线下降，每步误差仅缩小为原来的 $\\frac{2}{3}$（一阶线性收敛）',
          '第一步直接命中精确根',
          '单调上升发散',
        ],
        correctIndex: 1,
        explanation: '在 $m$ 重根处 $g\'(x^*)=1-\\frac{1}{m}=\\frac{2}{3}\\ne 0$，标准牛顿法退化为线性收敛，对数误差图呈现平缓斜直线；改用修正步 $x_{k+1}=x_k - m f/f\'$ 即可立刻恢复下弯抛物线（二阶收敛）！',
      }}
      experimentPrompt="在「牛顿法重根」模式下把重数 m 从 1 切到 2 和 3，观察右侧 log₁₀|e_k| 曲线从下弯抛物线瞬间拉直为线性斜线，再切到「修正牛顿」与「2025 P1 三阶中点法」观察急速坠落至机器精度 10⁻¹⁶。"
      stateSummary={`理论收敛阶：${sim.theoreticalOrder} · 实测阶数 p̂ ≈ ${fmt(sim.estOrder, 2)} · 第 6 步误差 |e₆| = ${fmtSci(sim.errs[6])}`}
      equations={[
        `误差关系：$|e_0|=${fmtSci(sim.errs[0])},\\quad |e_3|=${fmtSci(sim.errs[3])},\\quad |e_6|=${fmtSci(sim.errs[6])},\\quad \\hat{p}\\approx ${fmt(sim.estOrder, 2)}$`,
        method === 'newton-mult'
          ? `重根退化公式：$g'(x^*) = 1 - \\frac{1}{m} = ${fmt((mult - 1) / mult, 3)}\\quad (m=${mult})$`
          : method === 'midpoint3'
            ? `2025 P1 三阶中点牛顿：$x_{k+1} = x_k - \\frac{f(x_k)}{f'\\!\\left(x_k - \\frac{1}{2}f(x_k)/f'(x_k)\\right)},\\quad |e_{k+1}|\\sim C|e_k|^3$`
            : `牛顿/压缩迭代：$x^* \\approx ${fmt(sim.root, 6)},\\quad x_1 = ${fmt(sim.xs[1], 5)},\\quad x_2 = ${fmt(sim.xs[2], 5)}$`,
      ]}
      controls={
        <>
          <label className="lab-slider">
            <div className="lab-slider__top">
              <span>初值 x₀</span>
              <span className="lab-slider__val">{fmt(x0, 2)}</span>
            </div>
            <input type="range" min={1.2} max={2.45} step={0.05} value={x0} onChange={(e) => setX0(Number(e.target.value))} />
          </label>
          {(method === 'newton-mult' || method === 'newton-mod') && (
            <label className="lab-slider">
              <div className="lab-slider__top">
                <span>零点重数 m</span>
                <span className="lab-slider__val">m = {mult}</span>
              </div>
              <input type="range" min={1} max={3} step={1} value={mult} onChange={(e) => setMult(Number(e.target.value))} />
            </label>
          )}
          <div className="btn-group" style={{ alignItems: 'center', flexWrap: 'wrap' }}>
            {(
              [
                ['fixed', '不动点 ½cos x'],
                ['newton-simple', '单根牛顿 p=2'],
                ['newton-mult', '重根牛顿'],
                ['newton-mod', '修正牛顿 −m·f/f′'],
                ['midpoint3', '2025 P1 三阶法'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                className={`btn btn--xs ${method === key ? 'btn--primary' : 'btn--secondary'}`}
                onClick={() => setMethod(key)}
              >
                {label}
              </button>
            ))}
          </div>
        </>
      }
    >
      <svg viewBox="0 0 680 310" width="680" height="310" role="img" aria-label="不动点与牛顿法几何及对数收敛阶对比图">
        <rect x="0" y="0" width="680" height="310" fill={PALETTE.bg} />
        {/* Left Panel */}
        <rect x="12" y="12" width="322" height="286" fill={PALETTE.panel} stroke={PALETTE.border} strokeWidth="1" />
        <text x="24" y="27" fontSize="11.5" fontWeight="700" fill={PALETTE.ink}>
          {method === 'fixed' ? '蛛网迭代图 y = ½cos(x) 与 y = x' : '函数曲线与迭代切线阶梯'}
        </text>
        <line x1={L.x0} y1={mapY(0)} x2={L.x1} y2={mapY(0)} stroke={PALETTE.ink} strokeWidth="1" strokeDasharray="3 3" />
        <line x1={L.x0} y1={L.y0} x2={L.x0} y2={L.y1} stroke={PALETTE.ink} strokeWidth="1.2" />
        <line x1={L.x0} y1={L.y1} x2={L.x1} y2={L.y1} stroke={PALETTE.ink} strokeWidth="1.2" />
        {method === 'fixed' && (
          <line x1={mapX(0)} y1={mapY(0)} x2={mapX(1.2)} y2={mapY(1.2)} stroke={PALETTE.muted} strokeDasharray="4 3" strokeWidth="1.3" />
        )}
        <path d={curvePts} fill="none" stroke={PALETTE.blue} strokeWidth="2.3" />
        <path d={cobwebPath} fill="none" stroke={PALETTE.red} strokeWidth="1.6" />
        <circle cx={mapX(sim.root)} cy={method === 'fixed' ? mapY(sim.root) : mapY(0)} r="4.5" fill={PALETTE.green} stroke={PALETTE.bg} strokeWidth="1.5" />
        <text x={mapX(sim.root)} y={L.y1 + 14} textAnchor="middle" fontSize="9.5" fontFamily={MONO_FONT} fill={PALETTE.green}>
          x*={fmt(sim.root, 3)}
        </text>

        {/* Right Panel: Log Error */}
        <rect x="346" y="12" width="322" height="286" fill={PALETTE.panel} stroke={PALETTE.border} strokeWidth="1" />
        <text x="358" y="27" fontSize="11.5" fontWeight="700" fill={PALETTE.ink}>
          误差对数衰减 log₁₀|x_k − x*|（越陡阶越高）
        </text>
        {[0, -5, -10, -15].map((lv) => {
          const y = mapLogErr(Math.pow(10, lv));
          return (
            <g key={lv}>
              <line x1={R.x0} y1={y} x2={R.x1} y2={y} stroke={PALETTE.grid} />
              <text x={R.x0 - 6} y={y + 3} textAnchor="end" fontSize="9.5" fontFamily={MONO_FONT} fill={PALETTE.muted}>
                10^{lv}
              </text>
            </g>
          );
        })}
        <line x1={R.x0} y1={R.y0} x2={R.x0} y2={R.y1} stroke={PALETTE.ink} strokeWidth="1.2" />
        <line x1={R.x0} y1={R.y1} x2={R.x1} y2={R.y1} stroke={PALETTE.ink} strokeWidth="1.2" />
        {[0, 3, 6, 9, 12].map((k) => (
          <text key={k} x={mapK(k)} y={R.y1 + 13} textAnchor="middle" fontSize="9.5" fontFamily={MONO_FONT} fill={PALETTE.muted}>
            k={k}
          </text>
        ))}
        <path d={errPath} fill="none" stroke={PALETTE.blue} strokeWidth="2.4" />
        {sim.errs.map((e, k) => (
          <circle key={k} cx={mapK(k)} cy={mapLogErr(e)} r="3.2" fill={e <= 1e-15 ? PALETTE.green : PALETTE.red} />
        ))}
        <text x={R.x1 - 6} y={R.y1 - 8} textAnchor="end" fontSize="9.5" fontFamily={MONO_FONT} fill={PALETTE.green}>
          双精度机器极限 ≈ 10⁻¹⁶
        </text>
      </svg>
    </LabShell>
  );
}

// ============================================================================
// LAB 3: acm-svd-cg — Condition Number, SVD Rank-k & Live CG vs SD Convergence
// ============================================================================

type SpecMode = 'uniform' | 'clustered';

function runSdAndCg(eigs: number[], steps: number): { sdErrs: number[]; cgErrs: number[] } {
  const n = eigs.length;
  // Diagonal SPD system A x = b with exact solution x* = 0, initial error x_0 = 1/sqrt(n) * [1,...,1]
  // Because SD & CG are orthogonally invariant, diagonal eigenbasis yields exact arithmetic equivalence!
  const x0 = new Array<number>(n).fill(1 / Math.sqrt(n));
  const aNorm = (v: number[]) => {
    let s = 0;
    for (let i = 0; i < n; i++) s += eigs[i] * v[i] * v[i];
    return Math.sqrt(Math.max(s, 0));
  };
  const e0Norm = aNorm(x0);

  // Steepest Descent
  const xSd = [...x0];
  const sdErrs: number[] = [1.0];
  for (let k = 0; k < steps; k++) {
    const r = xSd.map((v, i) => -eigs[i] * v); // r = b - Ax = -Ax
    let rr = 0;
    let rAr = 0;
    for (let i = 0; i < n; i++) {
      rr += r[i] * r[i];
      rAr += eigs[i] * r[i] * r[i];
    }
    const alpha = rAr > 1e-30 ? rr / rAr : 0;
    for (let i = 0; i < n; i++) xSd[i] += alpha * r[i];
    sdErrs.push(Math.max(aNorm(xSd) / e0Norm, 1e-12));
  }

  // Conjugate Gradient
  const xCg = [...x0];
  const rCg = xCg.map((v, i) => -eigs[i] * v);
  const pCg = [...rCg];
  let rrOld = rCg.reduce((acc, v) => acc + v * v, 0);
  const cgErrs: number[] = [1.0];
  for (let k = 0; k < steps; k++) {
    let pAp = 0;
    for (let i = 0; i < n; i++) pAp += eigs[i] * pCg[i] * pCg[i];
    if (pAp < 1e-30 || rrOld < 1e-30) {
      cgErrs.push(1e-12);
      continue;
    }
    const alpha = rrOld / pAp;
    let rrNew = 0;
    for (let i = 0; i < n; i++) {
      xCg[i] += alpha * pCg[i];
      rCg[i] -= alpha * eigs[i] * pCg[i];
      rrNew += rCg[i] * rCg[i];
    }
    const beta = rrNew / rrOld;
    for (let i = 0; i < n; i++) pCg[i] = rCg[i] + beta * pCg[i];
    rrOld = rrNew;
    cgErrs.push(Math.max(aNorm(xCg) / e0Norm, 1e-12));
  }
  return { sdErrs, cgErrs };
}

function AcmSvdCgLab({ onJumpToExam }: LabWidgetProps) {
  const [kappa, setKappa] = useState(40);
  const [specMode, setSpecMode] = useState<SpecMode>('uniform');
  const [rankK, setRankK] = useState(2);

  const sim = useMemo(() => {
    const n = 20;
    const steps = 20;
    const eigs: number[] = [];
    if (specMode === 'uniform') {
      for (let i = 0; i < n; i++) {
        eigs.push(1 + ((kappa - 1) * i) / (n - 1));
      }
    } else {
      // Clustered spectrum: 10 eigenvalues near 1, 10 eigenvalues near kappa (only 2 clusters!)
      for (let i = 0; i < 10; i++) eigs.push(1 + 0.04 * (i / 9));
      for (let i = 0; i < 10; i++) eigs.push(kappa * (0.96 + 0.04 * (i / 9)));
    }
    const { sdErrs, cgErrs } = runSdAndCg(eigs, steps);
    const chebFactor = (Math.sqrt(kappa) - 1) / (Math.sqrt(kappa) + 1);
    const sdFactor = (kappa - 1) / (kappa + 1);
    const chebBounds: number[] = [];
    for (let k = 0; k <= steps; k++) {
      chebBounds.push(Math.min(1.0, 2 * Math.pow(chebFactor, k)));
    }

    // 6-mode singular spectrum for SVD rank-k energy demo
    const sigmas = [1, 2, 3, 4, 5, 6].map((j) => Math.pow(kappa, -(j - 1) / 5));
    const totalEnergy = sigmas.reduce((s, v) => s + v * v, 0);
    const keptEnergy = sigmas.slice(0, rankK).reduce((s, v) => s + v * v, 0);
    const energyRatio = (keptEnergy / totalEnergy) * 100;
    const tailSigma = rankK < sigmas.length ? sigmas[rankK] : 0;

    return { steps, sdErrs, cgErrs, chebBounds, chebFactor, sdFactor, sigmas, energyRatio, tailSigma };
  }, [kappa, specMode, rankK]);

  // Left Panel: 2D SVD action ellipse + singular value bar chart
  const cx = 172;
  const cy = 112;
  const rx = 96;
  const ry = clamp(96 / Math.sqrt(kappa), 7, 96);

  // Right Panel: log10 relative A-error vs CG iteration k = 0..20
  const R = { x0: 392, x1: 656, y0: 34, y1: 274 };
  const mapK = (k: number) => R.x0 + (k / sim.steps) * (R.x1 - R.x0);
  const mapLog = (e: number) => {
    const lg = clamp(Math.log10(Math.max(e, 1e-8)), -8, 0.1);
    return R.y1 - ((lg + 8) / 8.1) * (R.y1 - R.y0);
  };
  const sdPath = pointsToPath(sim.sdErrs.map((e, k) => [mapK(k), mapLog(e)] as const));
  const cgPath = pointsToPath(sim.cgErrs.map((e, k) => [mapK(k), mapLog(e)] as const));
  const chebPath = pointsToPath(sim.chebBounds.map((e, k) => [mapK(k), mapLog(e)] as const));

  return (
    <LabShell
      labId="acm-svd-cg"
      title={'矩阵条件数 $\\kappa(A)$、SVD 低秩逼近与共轭梯度收敛实验台'}
      subtitle={'左侧展示 $A\\mathbb{S}^1$ 椭球畸变与 Eckart–Young 奇异值能量占比；右侧实算 20 维 SPD 系统的最速下降与共轭梯度收敛对比'}
      moduleTag="模块 3 · 数值线代与 Krylov"
      examProblemId="acm-p-5"
      examLinkLabel="直达 2026 P4 / 2025 P4"
      onJumpToExam={onJumpToExam}
      onReset={() => {
        setKappa(40);
        setSpecMode('uniform');
        setRankK(2);
      }}
      prediction={{
        question: '保持条件数 $\\kappa(A)=100$ 完全不变，把矩阵 $A$ 的特征值从「均匀分布在 $[1,100]$」改为「高度聚集在 $1$ 和 $100$ 两小簇」（双群聚类谱），共轭梯度法（CG）的收敛速度会怎样？',
        options: [
          '基本不变，因为 CG 收敛只取决于条件数 $\\kappa(A)=100$',
          '急剧加速！只需约 3–5 步残差即暴跌数个数量级，远超 $\\sqrt{\\kappa}$ 理论最坏上界',
          '变得比最速下降法更慢',
          '因特征值接近而发生除零发散',
        ],
        correctIndex: 1,
        explanation: 'CG 极小化 $\\max_{\\lambda\\in\\sigma(A)}|p_k(\\lambda)|$（$p_k(0)=1$）。当特征值集中在 2 个紧致簇附近时，只需一个 2 次多项式即可把两簇同时压至接近零，这正是现代**预条件 Krylov** 追求谱聚类的底层原理！',
      }}
      experimentPrompt="先把条件数 κ 拖高到 120 对比最速下降（红）与 CG（蓝）的巨大鸿沟，再一键切到「双群聚类谱」亲眼见证 CG 在 κ 不变的情况下 4 步内暴跌 6 个数量级。"
      stateSummary={`κ(A)=${kappa} · ${specMode === 'uniform' ? '均匀谱' : '双群聚类谱'} · CG 第 10 步误差 ${fmtSci(sim.cgErrs[10])} vs 最速下降 ${fmtSci(sim.sdErrs[10])}`}
      equations={[
        `CG vs 最速下降收缩因子：$\\frac{\\sqrt{\\kappa}-1}{\\sqrt{\\kappa}+1} = ${fmt(sim.chebFactor, 3)} \\ll \\frac{\\kappa-1}{\\kappa+1} = ${fmt(sim.sdFactor, 3)}$`,
        `Eckart–Young 秩-$${rankK}$ 逼近：保留 Frobenius 能量 $${fmt(sim.energyRatio, 1)}\\%$，2-范数截断误差 $\\|A-A_{${rankK}}\\|_2 = \\sigma_{${rankK + 1}} = ${fmt(sim.tailSigma, 3)}$`,
      ]}
      controls={
        <>
          <label className="lab-slider">
            <div className="lab-slider__top">
              <span>矩阵条件数 κ(A)</span>
              <span className="lab-slider__val">κ = {kappa}</span>
            </div>
            <input type="range" min={2} max={160} step={2} value={kappa} onChange={(e) => setKappa(Number(e.target.value))} />
          </label>
          <label className="lab-slider">
            <div className="lab-slider__top">
              <span>SVD 截断秩 k</span>
              <span className="lab-slider__val">k = {rankK} / 6</span>
            </div>
            <input type="range" min={1} max={5} step={1} value={rankK} onChange={(e) => setRankK(Number(e.target.value))} />
          </label>
          <div className="btn-group" style={{ alignItems: 'center' }}>
            <button
              type="button"
              className={`btn btn--xs ${specMode === 'uniform' ? 'btn--primary' : 'btn--secondary'}`}
              onClick={() => setSpecMode('uniform')}
            >
              均匀分布谱
            </button>
            <button
              type="button"
              className={`btn btn--xs ${specMode === 'clustered' ? 'btn--primary' : 'btn--secondary'}`}
              onClick={() => setSpecMode('clustered')}
            >
              双群聚类谱（预条件效应）
            </button>
          </div>
        </>
      }
    >
      <svg viewBox="0 0 680 310" width="680" height="310" role="img" aria-label="SVD 椭球畸变与共轭梯度收敛曲线">
        <rect x="0" y="0" width="680" height="310" fill={PALETTE.bg} />
        {/* Left Panel: SVD Ellipse + Singular Value Bars */}
        <rect x="12" y="12" width="322" height="286" fill={PALETTE.panel} stroke={PALETTE.border} strokeWidth="1" />
        <text x="24" y="27" fontSize="11.5" fontWeight="700" fill={PALETTE.ink}>
          SVD 几何拉伸（σ₁/σ₂ = √κ）与秩-k 截断谱
        </text>
        <circle cx={cx} cy={cy} r={42} fill="none" stroke={PALETTE.border} strokeDasharray="3 3" strokeWidth="1.2" />
        <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={PALETTE.blue} fillOpacity="0.12" stroke={PALETTE.blue} strokeWidth="2.2" />
        <line x1={cx} y1={cy} x2={cx + rx} y2={cy} stroke={PALETTE.red} strokeWidth="2" />
        <line x1={cx} y1={cy} x2={cx} y2={cy - ry} stroke={PALETTE.green} strokeWidth="2" />
        <text x={cx + rx - 4} y={cy - 6} textAnchor="end" fontSize="9.5" fontFamily={MONO_FONT} fill={PALETTE.red}>
          σ₁u₁
        </text>
        <text x={cx + 6} y={cy - ry - 4} fontSize="9.5" fontFamily={MONO_FONT} fill={PALETTE.green}>
          σ₂u₂
        </text>

        {/* Singular value bar chart at bottom of left panel */}
        <line x1="36" y1="270" x2="312" y2="270" stroke={PALETTE.ink} strokeWidth="1.1" />
        {sim.sigmas.map((sv, idx) => {
          const kept = idx < rankK;
          const bh = Math.max(4, sv * 68);
          const bx = 48 + idx * 42;
          return (
            <g key={idx}>
              <rect
                x={bx}
                y={270 - bh}
                width="26"
                height={bh}
                fill={kept ? PALETTE.blue : PALETTE.border}
                stroke={kept ? PALETTE.ink : PALETTE.muted}
                strokeWidth="0.9"
              />
              <text x={bx + 13} y="284" textAnchor="middle" fontSize="9.5" fontFamily={MONO_FONT} fill={PALETTE.ink}>
                σ{idx + 1}
              </text>
            </g>
          );
        })}

        {/* Right Panel: SD vs CG vs Chebyshev Bound */}
        <rect x="346" y="12" width="322" height="286" fill={PALETTE.panel} stroke={PALETTE.border} strokeWidth="1" />
        <text x="358" y="27" fontSize="11.5" fontWeight="700" fill={PALETTE.ink}>
          相对 A-误差 log₁₀(‖e_k‖_A / ‖e₀‖_A)
        </text>
        {[0, -2, -4, -6, -8].map((lv) => {
          const y = mapLog(Math.pow(10, lv));
          return (
            <g key={lv}>
              <line x1={R.x0} y1={y} x2={R.x1} y2={y} stroke={PALETTE.grid} />
              <text x={R.x0 - 6} y={y + 3} textAnchor="end" fontSize="9.5" fontFamily={MONO_FONT} fill={PALETTE.muted}>
                10^{lv}
              </text>
            </g>
          );
        })}
        <line x1={R.x0} y1={R.y0} x2={R.x0} y2={R.y1} stroke={PALETTE.ink} strokeWidth="1.2" />
        <line x1={R.x0} y1={R.y1} x2={R.x1} y2={R.y1} stroke={PALETTE.ink} strokeWidth="1.2" />
        {[0, 5, 10, 15, 20].map((k) => (
          <text key={k} x={mapK(k)} y={R.y1 + 13} textAnchor="middle" fontSize="9.5" fontFamily={MONO_FONT} fill={PALETTE.muted}>
            k={k}
          </text>
        ))}
        <path d={chebPath} fill="none" stroke={PALETTE.amber} strokeWidth="1.8" strokeDasharray="5 3" />
        <path d={sdPath} fill="none" stroke={PALETTE.red} strokeWidth="2.2" />
        <path d={cgPath} fill="none" stroke={PALETTE.blue} strokeWidth="2.5" />
        <text x={R.x1 - 4} y={R.y0 + 13} textAnchor="end" fontSize="9.5" fontWeight="700" fill={PALETTE.red}>
          — 最速下降法 SD
        </text>
        <text x={R.x1 - 4} y={R.y0 + 26} textAnchor="end" fontSize="9.5" fontWeight="700" fill={PALETTE.amber}>
          -- CG 理论 √κ 上界
        </text>
        <text x={R.x1 - 4} y={R.y0 + 39} textAnchor="end" fontSize="9.5" fontWeight="700" fill={PALETTE.blue}>
          — 实算共轭梯度 CG
        </text>
      </svg>
    </LabShell>
  );
}

// ============================================================================
// LAB 1B: acm-fft-aliasing — DFT/FFT Aliasing & Analytic vs Algebraic Decay
// ============================================================================

type FftMode = 'aliasing' | 'decay';
type DecayTarget = 'analytic' | 'piecewise';

interface ComplexVal {
  re: number;
  im: number;
}

function evalDecayFn(x: number, kind: DecayTarget): number {
  return kind === 'analytic' ? Math.exp(Math.cos(x)) : Math.abs(x);
}

function computePeriodicDft(xs: number[], ys: number[]): Map<number, ComplexVal> {
  const n = xs.length;
  const half = Math.floor(n / 2);
  const coeffs = new Map<number, ComplexVal>();
  for (let k = -half + 1; k <= half; k++) {
    let re = 0;
    let im = 0;
    for (let j = 0; j < n; j++) {
      const ang = -k * xs[j];
      re += ys[j] * Math.cos(ang);
      im += ys[j] * Math.sin(ang);
    }
    coeffs.set(k, { re: re / n, im: im / n });
  }
  return coeffs;
}

function evalTrigInterp(x: number, n: number, coeffs: Map<number, ComplexVal>): number {
  const half = Math.floor(n / 2);
  let sum = 0;
  for (let k = -half + 1; k < half; k++) {
    const c = coeffs.get(k);
    if (!c) continue;
    const ang = k * x;
    sum += c.re * Math.cos(ang) - c.im * Math.sin(ang);
  }
  const cHalf = coeffs.get(half);
  if (cHalf) {
    sum += cHalf.re * Math.cos(half * x);
  }
  return sum;
}

function AcmFftAliasingLab({ onJumpToExam }: LabWidgetProps) {
  const [mode, setMode] = useState<FftMode>('aliasing');
  const [sampleN, setSampleN] = useState(16);
  const [freqF0, setFreqF0] = useState(13);
  const [decayTarget, setDecayTarget] = useState<DecayTarget>('analytic');

  const sim = useMemo(() => {
    const half = Math.floor(sampleN / 2);
    const phase = 0.35;

    // Aliasing calculation on [0, 2pi)
    const aliasXs = Array.from({ length: sampleN }, (_, j) => (2 * Math.PI * j) / sampleN);
    const aliasYs = aliasXs.map((x) => Math.cos(freqF0 * x + phase));
    const aliasCoeffs = computePeriodicDft(aliasXs, aliasYs);

    const modF = ((freqF0 % sampleN) + sampleN) % sampleN;
    const aliasFreq = modF <= half ? modF : sampleN - modF;
    const isAliased = freqF0 > half;

    const aliasGridX: number[] = [];
    const aliasTrueY: number[] = [];
    const aliasRecY: number[] = [];
    for (let i = 0; i <= 240; i++) {
      const x = (2 * Math.PI * i) / 240;
      aliasGridX.push(x);
      aliasTrueY.push(Math.cos(freqF0 * x + phase));
      aliasRecY.push(evalTrigInterp(x, sampleN, aliasCoeffs));
    }

    const aliasAmps: number[] = [];
    for (let k = 0; k <= half; k++) {
      const c = aliasCoeffs.get(k) ?? { re: 0, im: 0 };
      const mag = Math.hypot(c.re, c.im);
      aliasAmps.push(k === 0 || k === half ? mag : 2 * mag);
    }

    // Spectrum decay calculation on [-pi, pi)
    const decayXs = Array.from({ length: sampleN }, (_, j) => -Math.PI + (2 * Math.PI * j) / sampleN);
    const analyticYs = decayXs.map((x) => evalDecayFn(x, 'analytic'));
    const pieceYs = decayXs.map((x) => evalDecayFn(x, 'piecewise'));
    const analyticCoeffs = computePeriodicDft(decayXs, analyticYs);
    const pieceCoeffs = computePeriodicDft(decayXs, pieceYs);

    const activeCoeffs = decayTarget === 'analytic' ? analyticCoeffs : pieceCoeffs;
    const activeYs = decayTarget === 'analytic' ? analyticYs : pieceYs;

    const decayGridX: number[] = [];
    const decayTrueY: number[] = [];
    const decayRecY: number[] = [];
    let maxInterpErr = 0;
    for (let i = 0; i <= 200; i++) {
      const x = -Math.PI + (2 * Math.PI * i) / 200;
      const tv = evalDecayFn(x, decayTarget);
      const rv = evalTrigInterp(x, sampleN, activeCoeffs);
      decayGridX.push(x);
      decayTrueY.push(tv);
      decayRecY.push(rv);
      maxInterpErr = Math.max(maxInterpErr, Math.abs(tv - rv));
    }

    const analyticSpec: Array<[number, number]> = [];
    const pieceSpecOdd: Array<[number, number]> = [];
    const algRef: Array<[number, number]> = [];
    for (let k = 1; k <= half; k++) {
      const ca = analyticCoeffs.get(k) ?? { re: 0, im: 0 };
      analyticSpec.push([k, Math.max(Math.hypot(ca.re, ca.im), 1e-16)]);
      algRef.push([k, 2 / (Math.PI * k * k)]);
      if (k % 2 === 1) {
        const cp = pieceCoeffs.get(k) ?? { re: 0, im: 0 };
        pieceSpecOdd.push([k, Math.max(Math.hypot(cp.re, cp.im), 1e-16)]);
      }
    }

    const tailAnalytic = analyticSpec[analyticSpec.length - 1]?.[1] ?? 1e-16;
    const tailPiece = pieceSpecOdd[pieceSpecOdd.length - 1]?.[1] ?? 1e-4;

    return {
      half,
      aliasXs,
      aliasYs,
      aliasFreq,
      isAliased,
      aliasGridX,
      aliasTrueY,
      aliasRecY,
      aliasAmps,
      decayXs,
      activeYs,
      decayGridX,
      decayTrueY,
      decayRecY,
      maxInterpErr,
      analyticSpec,
      pieceSpecOdd,
      algRef,
      tailAnalytic,
      tailPiece,
    };
  }, [sampleN, freqF0, decayTarget]);

  // Left Panel bounds
  const L = { x0: 46, x1: 320, y0: 34, y1: 274 };
  const mapAliasX = (x: number) => L.x0 + (x / (2 * Math.PI)) * (L.x1 - L.x0);
  const mapAliasY = (y: number) => L.y1 - ((clamp(y, -1.35, 1.35) + 1.35) / 2.7) * (L.y1 - L.y0);
  const mapDecayX = (x: number) => L.x0 + ((x + Math.PI) / (2 * Math.PI)) * (L.x1 - L.x0);
  const mapDecayY = (y: number) => L.y1 - ((clamp(y, -0.2, 3.35) + 0.2) / 3.55) * (L.y1 - L.y0);

  // Right Panel bounds
  const R = { x0: 392, x1: 656, y0: 34, y1: 274 };
  const mapFreqK = (k: number) => R.x0 + (k / Math.max(1, sim.half)) * (R.x1 - R.x0);
  const mapAmp = (a: number) => R.y1 - (clamp(a, 0, 1.2) / 1.2) * (R.y1 - R.y0);
  const mapLogSpec = (v: number) => {
    const lg = clamp(Math.log10(Math.max(v, 1e-16)), -16, 0.5);
    return R.y1 - ((lg + 16) / 16.5) * (R.y1 - R.y0);
  };

  const aliasTruePath = pointsToPath(sim.aliasGridX.map((x, i) => [mapAliasX(x), mapAliasY(sim.aliasTrueY[i])] as const));
  const aliasRecPath = pointsToPath(sim.aliasGridX.map((x, i) => [mapAliasX(x), mapAliasY(sim.aliasRecY[i])] as const));
  const decayTruePath = pointsToPath(sim.decayGridX.map((x, i) => [mapDecayX(x), mapDecayY(sim.decayTrueY[i])] as const));
  const decayRecPath = pointsToPath(sim.decayGridX.map((x, i) => [mapDecayX(x), mapDecayY(sim.decayRecY[i])] as const));
  const analyticSpecPath = pointsToPath(sim.analyticSpec.map(([k, v]) => [mapFreqK(k), mapLogSpec(v)] as const));
  const pieceSpecPath = pointsToPath(sim.pieceSpecOdd.map(([k, v]) => [mapFreqK(k), mapLogSpec(v)] as const));
  const algRefPath = pointsToPath(sim.algRef.map(([k, v]) => [mapFreqK(k), mapLogSpec(v)] as const));

  return (
    <LabShell
      labId="acm-fft-aliasing"
      title="DFT/FFT 采样混叠与解析/分段光滑谱衰减实验台"
      subtitle={'调节采样点数 $N$ 与信号频率 $f_0$ 观察 Nyquist 频率折叠，并对比解析函数 $e^{\\cos x}$ 与分段光滑 $|x|$ 的 Fourier 谱衰减'}
      moduleTag="模块 1 · FFT 与谱逼近"
      examProblemId="acm-phd-ch1"
      examLinkLabel="直达谱收敛精讲"
      onJumpToExam={onJumpToExam}
      onReset={() => {
        setMode('aliasing');
        setSampleN(16);
        setFreqF0(13);
        setDecayTarget('analytic');
      }}
      prediction={{
        question: '在 $[0,2\\pi)$ 上用 $N=16$ 个等距节点采样高频余弦信号 $\\cos(13x+0.35)$，离散傅里叶变换得到的重建频率 $f_{\\mathrm{alias}}$ 等于多少？',
        options: [
          '$13$，因为采样点数 $N=16$ 大于 $13$',
          '$3$，因为 $13$ 超过 Nyquist 频率 $N/2=8$，按 $N-13=3$ 折叠混叠',
          '$8$，所有超频信号均停在 Nyquist 频率处',
          '$0$，高频分量在等距采样下完全抵消',
        ],
        correctIndex: 1,
        explanation: '均匀网格 $x_j=2\\pi j/N$ 上满足 $e^{i(k+mN)x_j}=e^{ikx_j}$，因此 $f_0=13$ 与 $f_{\\mathrm{alias}}=16-13=3$ 在全部采样点上取值完全重合，重建三角多项式表现为低频伪信号。',
      }}
      experimentPrompt="在混叠模式下将信号频率 f₀ 从 4 拖过 Nyquist 阈值 N/2 观察低频折叠，再切换至「解析 vs 分段光滑谱衰减」对比 e^{cos x} 与 |x| 的系数衰减速度。"
      stateSummary={
        mode === 'aliasing'
          ? `采样点 N=${sampleN} · Nyquist 阈值 N/2=${sim.half} · 原频 f₀=${freqF0} · 重建频 f_alias=${sim.aliasFreq} · ${sim.isAliased ? '发生 Nyquist 折叠混叠' : '满足采样定理，重建一致'}`
          : `采样点 N=${sampleN} · 函数 ${decayTarget === 'analytic' ? 'e^{cos x}' : '|x|'} · 插值最大误差 ${fmtSci(sim.maxInterpErr)} · 尾部谱幅值 ${fmtSci(decayTarget === 'analytic' ? sim.tailAnalytic : sim.tailPiece)}`
      }
      equations={
        mode === 'aliasing'
          ? [
              `Nyquist 频率折叠：$f_{\\mathrm{Nyq}} = \\frac{N}{2} = ${sim.half},\\qquad f_0 = ${freqF0},\\qquad f_{\\mathrm{alias}} = \\min(f_0\\bmod N,\\; N - (f_0\\bmod N)) = ${sim.aliasFreq}$`,
              `离散混叠恒等式：$e^{i f_0 x_j} = e^{i (f_0 - m N) x_j}\\quad (x_j = \\frac{2\\pi j}{N}),\\qquad \\text{状态：}${sim.isAliased ? '\\text{超频混叠}' : '\\text{精确重建}'}$`,
            ]
          : [
              `谱衰减对比（$k=${sim.half}$ 处）：解析 $e^{\\cos x}$ 系数 $|\\hat{f}_k|=${fmtSci(sim.tailAnalytic)}$（指数衰减），分段光滑 $|x|$ 奇数模 $|\\hat{f}_k|=${fmtSci(sim.tailPiece)}\\approx \\frac{2}{\\pi k^2}$`,
              `当前三角插值一致误差：$\\|f - I_{${sampleN}} f\\|_\\infty = ${fmtSci(sim.maxInterpErr)}$（${decayTarget === 'analytic' ? '指数级逼近机器精度' : '受导数跳变限制呈代数收敛'}）`,
            ]
      }
      controls={
        <>
          <label className="lab-slider">
            <div className="lab-slider__top">
              <span>采样点数 N</span>
              <span className="lab-slider__val">N = {sampleN}</span>
            </div>
            <input type="range" min={8} max={64} step={4} value={sampleN} onChange={(e) => setSampleN(Number(e.target.value))} />
          </label>
          {mode === 'aliasing' && (
            <label className="lab-slider">
              <div className="lab-slider__top">
                <span>原信号频率 f₀</span>
                <span className="lab-slider__val">f₀ = {freqF0}</span>
              </div>
              <input type="range" min={1} max={30} step={1} value={freqF0} onChange={(e) => setFreqF0(Number(e.target.value))} />
            </label>
          )}
          <div className="btn-group" style={{ alignItems: 'center', flexWrap: 'wrap' }}>
            <button
              type="button"
              className={`btn btn--xs ${mode === 'aliasing' ? 'btn--primary' : 'btn--secondary'}`}
              onClick={() => setMode('aliasing')}
            >
              Nyquist 采样混叠
            </button>
            <button
              type="button"
              className={`btn btn--xs ${mode === 'decay' ? 'btn--primary' : 'btn--secondary'}`}
              onClick={() => setMode('decay')}
            >
              解析 vs 分段光滑谱衰减
            </button>
            {mode === 'decay' && (
              <button
                type="button"
                className="btn btn--xs btn--ghost"
                onClick={() => setDecayTarget((d) => (d === 'analytic' ? 'piecewise' : 'analytic'))}
              >
                切换左图函数：{decayTarget === 'analytic' ? 'e^{cos x}' : '|x|'}
              </button>
            )}
          </div>
        </>
      }
    >
      <svg viewBox="0 0 680 310" width="680" height="310" role="img" aria-label="DFT 采样混叠与 Fourier 系数衰减对比图">
        <rect x="0" y="0" width="680" height="310" fill={PALETTE.bg} />
        {/* Left Panel */}
        <rect x="12" y="12" width="322" height="286" fill={PALETTE.panel} stroke={PALETTE.border} strokeWidth="1" />
        <text x="24" y="27" fontSize="11.5" fontWeight="700" fill={PALETTE.ink}>
          {mode === 'aliasing' ? '原信号 cos(f₀x+0.35)（蓝）与 DFT 重建（红）' : `周期函数 ${decayTarget === 'analytic' ? 'e^{cos x}' : '|x|'}（蓝）与三角插值（红）`}
        </text>
        <line x1={L.x0} y1={L.y0} x2={L.x0} y2={L.y1} stroke={PALETTE.ink} strokeWidth="1.2" />
        <line x1={L.x0} y1={L.y1} x2={L.x1} y2={L.y1} stroke={PALETTE.ink} strokeWidth="1.2" />
        {mode === 'aliasing' ? (
          <>
            <line x1={L.x0} y1={mapAliasY(0)} x2={L.x1} y2={mapAliasY(0)} stroke={PALETTE.border} strokeDasharray="3 3" />
            {[-1, 0, 1].map((v) => (
              <text key={v} x={L.x0 - 6} y={mapAliasY(v) + 3} textAnchor="end" fontSize="9.5" fontFamily={MONO_FONT} fill={PALETTE.muted}>
                {v}
              </text>
            ))}
            {[0, Math.PI, 2 * Math.PI].map((xv, i) => (
              <text key={i} x={mapAliasX(xv)} y={L.y1 + 13} textAnchor="middle" fontSize="9.5" fontFamily={MONO_FONT} fill={PALETTE.muted}>
                {i === 0 ? '0' : i === 1 ? 'π' : '2π'}
              </text>
            ))}
            <path d={aliasTruePath} fill="none" stroke={PALETTE.blue} strokeWidth="1.7" strokeOpacity="0.65" />
            <path d={aliasRecPath} fill="none" stroke={PALETTE.red} strokeWidth="2.3" />
            {sim.aliasXs.map((x, idx) => (
              <circle key={idx} cx={mapAliasX(x)} cy={mapAliasY(sim.aliasYs[idx])} r="2.7" fill={PALETTE.ink} stroke={PALETTE.bg} strokeWidth="0.9" />
            ))}
          </>
        ) : (
          <>
            {[0, 1, 2, 3].map((v) => (
              <text key={v} x={L.x0 - 6} y={mapDecayY(v) + 3} textAnchor="end" fontSize="9.5" fontFamily={MONO_FONT} fill={PALETTE.muted}>
                {v}
              </text>
            ))}
            {[-Math.PI, 0, Math.PI].map((xv, i) => (
              <text key={i} x={mapDecayX(xv)} y={L.y1 + 13} textAnchor="middle" fontSize="9.5" fontFamily={MONO_FONT} fill={PALETTE.muted}>
                {i === 0 ? '-π' : i === 1 ? '0' : 'π'}
              </text>
            ))}
            <path d={decayTruePath} fill="none" stroke={PALETTE.blue} strokeWidth="2.2" />
            <path d={decayRecPath} fill="none" stroke={PALETTE.red} strokeWidth="2" strokeDasharray={decayTarget === 'analytic' ? '5 3' : undefined} />
            {sim.decayXs.filter((_, idx) => idx % Math.max(1, Math.floor(sampleN / 16)) === 0).map((x, i) => {
              const origIdx = i * Math.max(1, Math.floor(sampleN / 16));
              return (
                <circle key={origIdx} cx={mapDecayX(x)} cy={mapDecayY(sim.activeYs[origIdx])} r="2.6" fill={PALETTE.ink} stroke={PALETTE.bg} strokeWidth="0.8" />
              );
            })}
          </>
        )}

        {/* Right Panel */}
        <rect x="346" y="12" width="322" height="286" fill={PALETTE.panel} stroke={PALETTE.border} strokeWidth="1" />
        <text x="358" y="27" fontSize="11.5" fontWeight="700" fill={PALETTE.ink}>
          {mode === 'aliasing' ? '单边离散谱幅值 |c_k| 与 Nyquist 折叠位置' : 'Fourier 谱衰减 log₁₀|f̂_k|（半对数图）'}
        </text>
        <line x1={R.x0} y1={R.y0} x2={R.x0} y2={R.y1} stroke={PALETTE.ink} strokeWidth="1.2" />
        <line x1={R.x0} y1={R.y1} x2={R.x1} y2={R.y1} stroke={PALETTE.ink} strokeWidth="1.2" />
        {mode === 'aliasing' ? (
          <>
            {[0, 0.5, 1.0].map((v) => (
              <g key={v}>
                <line x1={R.x0} y1={mapAmp(v)} x2={R.x1} y2={mapAmp(v)} stroke={PALETTE.grid} />
                <text x={R.x0 - 6} y={mapAmp(v) + 3} textAnchor="end" fontSize="9.5" fontFamily={MONO_FONT} fill={PALETTE.muted}>
                  {v.toFixed(1)}
                </text>
              </g>
            ))}
            <line x1={mapFreqK(sim.half)} y1={R.y0} x2={mapFreqK(sim.half)} y2={R.y1} stroke={PALETTE.amber} strokeDasharray="4 3" strokeWidth="1.5" />
            <text x={mapFreqK(sim.half) - 4} y={R.y0 + 13} textAnchor="end" fontSize="9.5" fontWeight="700" fontFamily={MONO_FONT} fill={PALETTE.amber}>
              Nyquist = {sim.half}
            </text>
            {sim.aliasAmps.map((amp, k) => {
              const bx = mapFreqK(k);
              const bw = Math.max(3, Math.min(12, (R.x1 - R.x0) / (sim.half + 2) - 2));
              const bh = R.y1 - mapAmp(amp);
              const active = k === sim.aliasFreq;
              return (
                <rect
                  key={k}
                  x={bx - bw / 2}
                  y={mapAmp(amp)}
                  width={bw}
                  height={Math.max(1, bh)}
                  fill={active ? (sim.isAliased ? PALETTE.red : PALETTE.green) : PALETTE.border}
                />
              );
            })}
            {[0, Math.floor(sim.half / 2), sim.half].map((kv) => (
              <text key={kv} x={mapFreqK(kv)} y={R.y1 + 13} textAnchor="middle" fontSize="9.5" fontFamily={MONO_FONT} fill={PALETTE.muted}>
                k={kv}
              </text>
            ))}
            <text x={R.x0 + 8} y={R.y0 + 28} fontSize="9.5" fontWeight="700" fill={sim.isAliased ? PALETTE.red : PALETTE.green}>
              {sim.isAliased ? `原频 ${freqF0} 折叠至 k=${sim.aliasFreq}` : `未混叠：峰值位于 k=${sim.aliasFreq}`}
            </text>
          </>
        ) : (
          <>
            {[0, -4, -8, -12, -16].map((lv) => {
              const y = mapLogSpec(Math.pow(10, lv));
              return (
                <g key={lv}>
                  <line x1={R.x0} y1={y} x2={R.x1} y2={y} stroke={PALETTE.grid} />
                  <text x={R.x0 - 6} y={y + 3} textAnchor="end" fontSize="9.5" fontFamily={MONO_FONT} fill={PALETTE.muted}>
                    10^{lv}
                  </text>
                </g>
              );
            })}
            {[1, Math.max(2, Math.floor(sim.half / 2)), sim.half].map((kv) => (
              <text key={kv} x={mapFreqK(kv)} y={R.y1 + 13} textAnchor="middle" fontSize="9.5" fontFamily={MONO_FONT} fill={PALETTE.muted}>
                k={kv}
              </text>
            ))}
            <path d={algRefPath} fill="none" stroke={PALETTE.amber} strokeWidth="1.6" strokeDasharray="5 3" />
            <path d={pieceSpecPath} fill="none" stroke={PALETTE.red} strokeWidth="2.2" />
            <path d={analyticSpecPath} fill="none" stroke={PALETTE.green} strokeWidth="2.3" />
            <text x={R.x1 - 4} y={R.y0 + 13} textAnchor="end" fontSize="9.5" fontWeight="700" fill={PALETTE.green}>
              — e^{'{cos x}'} 指数衰减
            </text>
            <text x={R.x1 - 4} y={R.y0 + 26} textAnchor="end" fontSize="9.5" fontWeight="700" fill={PALETTE.red}>
              — |x| 奇数模 O(k⁻²)
            </text>
            <text x={R.x1 - 4} y={R.y0 + 39} textAnchor="end" fontSize="9.5" fontWeight="700" fill={PALETTE.amber}>
              -- 理论斜率 2/(πk²)
            </text>
          </>
        )}
      </svg>
    </LabShell>
  );
}

// ============================================================================
// LAB 2B: acm-bfgs-steepest — Steepest Descent vs Newton vs BFGS in Valley
// ============================================================================

type ValleyMode = 'nonquad' | 'quad';

function evalValley(x: number, y: number, kappa: number, mode: ValleyMode): {
  f: number;
  gx: number;
  gy: number;
  hxx: number;
  hyy: number;
} {
  if (mode === 'quad') {
    return {
      f: 0.5 * (x * x + kappa * y * y),
      gx: x,
      gy: kappa * y,
      hxx: 1,
      hyy: kappa,
    };
  }
  return {
    f: 0.5 * (x * x + kappa * y * y) + 0.12 * x ** 4 + 0.08 * y ** 4,
    gx: x + 0.48 * x ** 3,
    gy: kappa * y + 0.32 * y ** 3,
    hxx: 1 + 1.44 * x * x,
    hyy: kappa + 0.96 * y * y,
  };
}

function exact1DLineSearch(
  x: number,
  y: number,
  px: number,
  py: number,
  kappa: number,
  mode: ValleyMode,
): number {
  const { gx, gy, hxx, hyy } = evalValley(x, y, kappa, mode);
  const gDotP = gx * px + gy * py;
  if (gDotP >= 0) return 0;
  const pHp = hxx * px * px + hyy * py * py;
  if (mode === 'quad') {
    return pHp > 1e-24 ? -gDotP / pHp : 0;
  }
  let alpha = pHp > 1e-24 ? -gDotP / pHp : 0.1;
  for (let it = 0; it < 12; it++) {
    const ev = evalValley(x + alpha * px, y + alpha * py, kappa, mode);
    const d1 = ev.gx * px + ev.gy * py;
    const d2 = ev.hxx * px * px + ev.hyy * py * py;
    if (Math.abs(d1) < 1e-13 || d2 < 1e-18) break;
    alpha = Math.max(1e-8, alpha - d1 / d2);
  }
  return alpha;
}

function armijoLineSearch(
  x: number,
  y: number,
  px: number,
  py: number,
  kappa: number,
  mode: ValleyMode,
): number {
  const ev0 = evalValley(x, y, kappa, mode);
  const slope = ev0.gx * px + ev0.gy * py;
  if (slope >= 0) return 0;
  let alpha = 1.0;
  for (let it = 0; it < 20; it++) {
    const ev1 = evalValley(x + alpha * px, y + alpha * py, kappa, mode);
    if (ev1.f <= ev0.f + 1e-4 * alpha * slope) return alpha;
    alpha *= 0.5;
  }
  return alpha;
}

function AcmBfgsSteepestLab({ onJumpToExam }: LabWidgetProps) {
  const [kappa, setKappa] = useState(16);
  const [showSteps, setShowSteps] = useState(12);
  const [valleyMode, setValleyMode] = useState<ValleyMode>('nonquad');

  const sim = useMemo(() => {
    const totalSteps = 20;
    const xInit = 2.1;
    const yInit = 1.1;

    // 1. Steepest Descent with exact line search
    const sdPts: Array<[number, number]> = [[xInit, yInit]];
    const sdErrs: number[] = [Math.hypot(xInit, yInit)];
    let sx = xInit;
    let sy = yInit;
    for (let k = 0; k < totalSteps; k++) {
      const ev = evalValley(sx, sy, kappa, valleyMode);
      if (Math.hypot(ev.gx, ev.gy) < 1e-13) {
        sdPts.push([sx, sy]);
        sdErrs.push(Math.max(Math.hypot(sx, sy), 1e-15));
        continue;
      }
      const alpha = exact1DLineSearch(sx, sy, -ev.gx, -ev.gy, kappa, valleyMode);
      sx -= alpha * ev.gx;
      sy -= alpha * ev.gy;
      sdPts.push([sx, sy]);
      sdErrs.push(Math.max(Math.hypot(sx, sy), 1e-15));
    }

    // 2. Newton's Method
    const ntPts: Array<[number, number]> = [[xInit, yInit]];
    const ntErrs: number[] = [Math.hypot(xInit, yInit)];
    let nx = xInit;
    let ny = yInit;
    for (let k = 0; k < totalSteps; k++) {
      const ev = evalValley(nx, ny, kappa, valleyMode);
      if (Math.hypot(ev.gx, ev.gy) < 1e-13) {
        ntPts.push([nx, ny]);
        ntErrs.push(Math.max(Math.hypot(nx, ny), 1e-15));
        continue;
      }
      const px = -ev.gx / ev.hxx;
      const py = -ev.gy / ev.hyy;
      const alpha = valleyMode === 'quad' ? 1.0 : armijoLineSearch(nx, ny, px, py, kappa, valleyMode);
      nx += alpha * px;
      ny += alpha * py;
      ntPts.push([nx, ny]);
      ntErrs.push(Math.max(Math.hypot(nx, ny), 1e-15));
    }

    // 3. BFGS Quasi-Newton (inverse Hessian H0 = I)
    const bfgsPts: Array<[number, number]> = [[xInit, yInit]];
    const bfgsErrs: number[] = [Math.hypot(xInit, yInit)];
    let bx = xInit;
    let by = yInit;
    let h00 = 1;
    let h01 = 0;
    let h11 = 1;
    let lastCurv = 0;
    for (let k = 0; k < totalSteps; k++) {
      const ev = evalValley(bx, by, kappa, valleyMode);
      if (Math.hypot(ev.gx, ev.gy) < 1e-13) {
        bfgsPts.push([bx, by]);
        bfgsErrs.push(Math.max(Math.hypot(bx, by), 1e-15));
        continue;
      }
      const px = -(h00 * ev.gx + h01 * ev.gy);
      const py = -(h01 * ev.gx + h11 * ev.gy);
      const alpha =
        valleyMode === 'quad'
          ? exact1DLineSearch(bx, by, px, py, kappa, valleyMode)
          : armijoLineSearch(bx, by, px, py, kappa, valleyMode);
      const dx = alpha * px;
      const dy = alpha * py;
      const nbx = bx + dx;
      const nby = by + dy;
      const evNext = evalValley(nbx, nby, kappa, valleyMode);
      const yx = evNext.gx - ev.gx;
      const yy = evNext.gy - ev.gy;
      const syDot = dx * yx + dy * yy;
      if (syDot > 1e-22) {
        lastCurv = syDot;
        const rho = 1 / syDot;
        // H_new = (I - rho s y^T) H (I - rho y s^T) + rho s s^T
        const hyx = h00 * yx + h01 * yy;
        const hyy = h01 * yx + h11 * yy;
        const yHy = yx * hyx + yy * hyy;
        const factor = rho * (1 + rho * yHy);
        h00 = h00 - rho * (dx * hyx + hyx * dx) + factor * dx * dx;
        h01 = h01 - rho * (dx * hyy + hyx * dy) + factor * dx * dy;
        h11 = h11 - rho * (dy * hyy + hyy * dy) + factor * dy * dy;
      }
      bx = nbx;
      by = nby;
      bfgsPts.push([bx, by]);
      bfgsErrs.push(Math.max(Math.hypot(bx, by), 1e-15));
    }

    const sdRate = (kappa - 1) / (kappa + 1);
    return { totalSteps, sdPts, sdErrs, ntPts, ntErrs, bfgsPts, bfgsErrs, sdRate, lastCurv };
  }, [kappa, valleyMode]);

  // Left Panel: 2D level curves x in [-2.5, 2.5], y in [-1.5, 1.5]
  const L = { x0: 36, x1: 320, y0: 34, y1: 274 };
  const mapX = (x: number) => L.x0 + ((clamp(x, -2.5, 2.5) + 2.5) / 5.0) * (L.x1 - L.x0);
  const mapY = (y: number) => L.y1 - ((clamp(y, -1.5, 1.5) + 1.5) / 3.0) * (L.y1 - L.y0);
  const scaleX = (L.x1 - L.x0) / 5.0;
  const scaleY = (L.y1 - L.y0) / 3.0;

  const sdPath = pointsToPath(sim.sdPts.slice(0, showSteps + 1).map(([x, y]) => [mapX(x), mapY(y)] as const));
  const bfgsPath = pointsToPath(sim.bfgsPts.slice(0, showSteps + 1).map(([x, y]) => [mapX(x), mapY(y)] as const));
  const ntPath = pointsToPath(sim.ntPts.slice(0, showSteps + 1).map(([x, y]) => [mapX(x), mapY(y)] as const));

  // Right Panel: log10 ||x_k - x*||_2 vs k = 0..20
  const R = { x0: 392, x1: 656, y0: 34, y1: 274 };
  const mapK = (k: number) => R.x0 + (k / sim.totalSteps) * (R.x1 - R.x0);
  const mapLog = (e: number) => {
    const lg = clamp(Math.log10(Math.max(e, 1e-14)), -14, 0.6);
    return R.y1 - ((lg + 14) / 14.6) * (R.y1 - R.y0);
  };
  const sdErrPath = pointsToPath(sim.sdErrs.map((e, k) => [mapK(k), mapLog(e)] as const));
  const bfgsErrPath = pointsToPath(sim.bfgsErrs.map((e, k) => [mapK(k), mapLog(e)] as const));
  const ntErrPath = pointsToPath(sim.ntErrs.map((e, k) => [mapK(k), mapLog(e)] as const));

  return (
    <LabShell
      labId="acm-bfgs-steepest"
      title="病态椭圆谷最速下降、牛顿法与 BFGS 拟牛顿对比实验台"
      subtitle={'调节条件数 $\\kappa$ 与迭代步数，在二维椭圆谷等高线上对比最速下降锯齿振荡、牛顿二阶步与 BFGS 超线性轨迹'}
      moduleTag="模块 2 · 拟牛顿与优化迭代"
      examProblemId="acm-p-11"
      examLinkLabel="直达 2026 P2 精讲"
      onJumpToExam={onJumpToExam}
      onReset={() => {
        setKappa(16);
        setShowSteps(12);
        setValleyMode('nonquad');
      }}
      prediction={{
        question: '在强凸椭圆谷目标上使用 BFGS 拟牛顿法迭代，保证下一步逆 Hessian 近似 $H_{k+1}$ 维持严格正定的关键条件是什么？',
        options: [
          '每次搜索步长固定为 $\\alpha_k = 1$',
          '满足曲率条件 $y_k^T s_k > 0$，其中 $s_k=x_{k+1}-x_k,\\;y_k=\\nabla f(x_{k+1})-\\nabla f(x_k)$',
          'Hessian 条件数必须满足 $\\kappa < 4$',
          '相邻两步梯度必须互相正交 $g_{k+1}^T g_k = 0$',
        ],
        correctIndex: 1,
        explanation: 'BFGS 逆更新公式 $H_{k+1}=(I-\\rho_k s_k y_k^T)H_k(I-\\rho_k y_k s_k^T)+\\rho_k s_k s_k^T$ 中 $\\rho_k=(y_k^T s_k)^{-1}$，只要 $H_k\\succ 0$ 且曲率条件 $y_k^T s_k>0$ 成立，即可保持 $H_{k+1}\\succ 0$ 并保证下降方向。',
      }}
      experimentPrompt="将条件数 κ 从 4 拉高至 36 观察最速下降的剧烈正交锯齿，再对比 BFGS 仅用一阶梯度信息却快速弯向原点的超线性收敛曲线。"
      stateSummary={`κ=${kappa} · 第 ${showSteps} 步误差：最速下降 ${fmtSci(sim.sdErrs[showSteps])} · BFGS ${fmtSci(sim.bfgsErrs[showSteps])} · 牛顿法 ${fmtSci(sim.ntErrs[showSteps])}`}
      equations={[
        `第 $${showSteps}$ 步距离误差 $\\|x_k - x^*\\|_2$：SD $= ${fmtSci(sim.sdErrs[showSteps])},\\quad$ BFGS $= ${fmtSci(sim.bfgsErrs[showSteps])},\\quad$ Newton $= ${fmtSci(sim.ntErrs[showSteps])}$`,
        `最速下降理论渐近因子：$\\frac{\\kappa-1}{\\kappa+1} = ${fmt(sim.sdRate, 3)},\\qquad$ BFGS 曲率检查 $y_k^T s_k = ${fmtSci(sim.lastCurv)} > 0$`,
      ]}
      controls={
        <>
          <label className="lab-slider">
            <div className="lab-slider__top">
              <span>椭圆谷条件数 κ</span>
              <span className="lab-slider__val">κ = {kappa}</span>
            </div>
            <input type="range" min={2} max={40} step={2} value={kappa} onChange={(e) => setKappa(Number(e.target.value))} />
          </label>
          <label className="lab-slider">
            <div className="lab-slider__top">
              <span>轨迹显示步数 k</span>
              <span className="lab-slider__val">k = {showSteps}</span>
            </div>
            <input type="range" min={1} max={20} step={1} value={showSteps} onChange={(e) => setShowSteps(Number(e.target.value))} />
          </label>
          <div className="btn-group" style={{ alignItems: 'center' }}>
            <button
              type="button"
              className={`btn btn--xs ${valleyMode === 'nonquad' ? 'btn--primary' : 'btn--secondary'}`}
              onClick={() => setValleyMode('nonquad')}
            >
              四次扰动强凸谷
            </button>
            <button
              type="button"
              className={`btn btn--xs ${valleyMode === 'quad' ? 'btn--primary' : 'btn--secondary'}`}
              onClick={() => setValleyMode('quad')}
            >
              纯二次椭圆谷
            </button>
          </div>
        </>
      }
    >
      <svg viewBox="0 0 680 310" width="680" height="310" role="img" aria-label="最速下降、BFGS 与牛顿法二维轨迹及对数收敛图">
        <rect x="0" y="0" width="680" height="310" fill={PALETTE.bg} />
        {/* Left Panel: Level Ellipses & 2D Trajectories */}
        <rect x="12" y="12" width="322" height="286" fill={PALETTE.panel} stroke={PALETTE.border} strokeWidth="1" />
        <text x="24" y="27" fontSize="11.5" fontWeight="700" fill={PALETTE.ink}>
          椭圆谷等高线与前 {showSteps} 步二维轨迹
        </text>
        <line x1={L.x0} y1={mapY(0)} x2={L.x1} y2={mapY(0)} stroke={PALETTE.grid} />
        <line x1={mapX(0)} y1={L.y0} x2={mapX(0)} y2={L.y1} stroke={PALETTE.grid} />
        {[0.25, 0.9, 2.0, 3.8, 6.4, 10.5].map((lv) => (
          <ellipse
            key={lv}
            cx={mapX(0)}
            cy={mapY(0)}
            rx={Math.min(136, Math.sqrt(2 * lv) * scaleX)}
            ry={Math.min(116, Math.sqrt((2 * lv) / kappa) * scaleY)}
            fill="none"
            stroke={PALETTE.border}
            strokeWidth="1"
          />
        ))}
        <path d={sdPath} fill="none" stroke={PALETTE.red} strokeWidth="1.9" />
        <path d={bfgsPath} fill="none" stroke={PALETTE.green} strokeWidth="2.3" />
        <path d={ntPath} fill="none" stroke={PALETTE.blue} strokeWidth="2.1" strokeDasharray="5 2.5" />
        {sim.sdPts.slice(0, showSteps + 1).map(([x, y], idx) => (
          <circle key={`sd-${idx}`} cx={mapX(x)} cy={mapY(y)} r="2.2" fill={PALETTE.red} />
        ))}
        {sim.bfgsPts.slice(0, showSteps + 1).map(([x, y], idx) => (
          <circle key={`bf-${idx}`} cx={mapX(x)} cy={mapY(y)} r="2.7" fill={PALETTE.green} />
        ))}
        <circle cx={mapX(0)} cy={mapY(0)} r="4.5" fill={PALETTE.ink} stroke={PALETTE.bg} strokeWidth="1.4" />
        <circle cx={mapX(2.1)} cy={mapY(1.1)} r="4" fill={PALETTE.amber} stroke={PALETTE.bg} strokeWidth="1.3" />
        <text x={mapX(2.1) - 6} y={mapY(1.1) - 7} textAnchor="end" fontSize="9.5" fontWeight="700" fontFamily={MONO_FONT} fill={PALETTE.amber}>
          x₀
        </text>
        <text x={mapX(0) + 7} y={mapY(0) + 12} fontSize="9.5" fontWeight="700" fontFamily={MONO_FONT} fill={PALETTE.ink}>
          x*=(0,0)
        </text>

        {/* Right Panel: Log Error Convergence */}
        <rect x="346" y="12" width="322" height="286" fill={PALETTE.panel} stroke={PALETTE.border} strokeWidth="1" />
        <text x="358" y="27" fontSize="11.5" fontWeight="700" fill={PALETTE.ink}>
          误差对数收敛 log₁₀‖x_k − x*‖₂
        </text>
        {[0, -4, -8, -12].map((lv) => {
          const y = mapLog(Math.pow(10, lv));
          return (
            <g key={lv}>
              <line x1={R.x0} y1={y} x2={R.x1} y2={y} stroke={PALETTE.grid} />
              <text x={R.x0 - 6} y={y + 3} textAnchor="end" fontSize="9.5" fontFamily={MONO_FONT} fill={PALETTE.muted}>
                10^{lv}
              </text>
            </g>
          );
        })}
        <line x1={R.x0} y1={R.y0} x2={R.x0} y2={R.y1} stroke={PALETTE.ink} strokeWidth="1.2" />
        <line x1={R.x0} y1={R.y1} x2={R.x1} y2={R.y1} stroke={PALETTE.ink} strokeWidth="1.2" />
        {[0, 5, 10, 15, 20].map((k) => (
          <text key={k} x={mapK(k)} y={R.y1 + 13} textAnchor="middle" fontSize="9.5" fontFamily={MONO_FONT} fill={PALETTE.muted}>
            k={k}
          </text>
        ))}
        <line x1={mapK(showSteps)} y1={R.y0} x2={mapK(showSteps)} y2={R.y1} stroke={PALETTE.amber} strokeDasharray="3 3" strokeWidth="1.4" />
        <path d={sdErrPath} fill="none" stroke={PALETTE.red} strokeWidth="2.2" />
        <path d={bfgsErrPath} fill="none" stroke={PALETTE.green} strokeWidth="2.4" />
        <path d={ntErrPath} fill="none" stroke={PALETTE.blue} strokeWidth="2.2" strokeDasharray="5 2.5" />
        <text x={R.x1 - 4} y={R.y0 + 13} textAnchor="end" fontSize="9.5" fontWeight="700" fill={PALETTE.red}>
          — 最速下降 SD（线性）
        </text>
        <text x={R.x1 - 4} y={R.y0 + 26} textAnchor="end" fontSize="9.5" fontWeight="700" fill={PALETTE.green}>
          — BFGS 拟牛顿（超线性）
        </text>
        <text x={R.x1 - 4} y={R.y0 + 39} textAnchor="end" fontSize="9.5" fontWeight="700" fill={PALETTE.blue}>
          -- 牛顿法（二阶）
        </text>
      </svg>
    </LabShell>
  );
}

// ============================================================================
// LAB 3B: acm-qr-householder — CGS vs MGS vs Householder QR & Power/Inverse
// ============================================================================

type QrLabMode = 'qr' | 'eigen';

function buildLauchliCols(eps: number): number[][] {
  // 5x4 Lauchli matrix: row 0 = [1,1,1,1], row j+1 has eps at col j
  // Exact condition number: sqrt(4 + eps^2) / eps ≈ 2 / eps
  return [
    [1, eps, 0, 0, 0],
    [1, 0, eps, 0, 0],
    [1, 0, 0, eps, 0],
    [1, 0, 0, 0, eps],
  ];
}

function dotVec(a: number[], b: number[]): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s;
}

function normVec(a: number[]): number {
  return Math.sqrt(Math.max(0, dotVec(a, a)));
}

function qrCgs(cols: number[][]): number[][] {
  const n = cols.length;
  const m = cols[0].length;
  const Q: number[][] = [];
  for (let j = 0; j < n; j++) {
    const aj = cols[j];
    const r = new Array<number>(j);
    for (let i = 0; i < j; i++) r[i] = dotVec(Q[i], aj);
    const v = [...aj];
    for (let i = 0; i < j; i++) {
      for (let row = 0; row < m; row++) v[row] -= r[i] * Q[i][row];
    }
    const nv = normVec(v);
    Q.push(v.map((val) => val / (nv > 0 ? nv : 1)));
  }
  return Q;
}

function qrMgs(cols: number[][]): number[][] {
  const n = cols.length;
  const m = cols[0].length;
  const Q: number[][] = [];
  for (let j = 0; j < n; j++) {
    const v = [...cols[j]];
    for (let i = 0; i < j; i++) {
      const rij = dotVec(Q[i], v);
      for (let row = 0; row < m; row++) v[row] -= rij * Q[i][row];
    }
    const nv = normVec(v);
    Q.push(v.map((val) => val / (nv > 0 ? nv : 1)));
  }
  return Q;
}

function qrHouseholder(cols: number[][]): number[][] {
  const n = cols.length;
  const m = cols[0].length;
  // Work in row-major A (m x n)
  const A: number[][] = Array.from({ length: m }, (_, r) => Array.from({ length: n }, (_, c) => cols[c][r]));
  const vs: Array<{ start: number; vec: number[] }> = [];

  for (let k = 0; k < n; k++) {
    const x: number[] = [];
    for (let r = k; r < m; r++) x.push(A[r][k]);
    const nx = normVec(x);
    if (nx < 1e-30) continue;
    const sign = x[0] >= 0 ? 1 : -1;
    const v = [...x];
    v[0] += sign * nx;
    const nv = normVec(v);
    for (let i = 0; i < v.length; i++) v[i] /= nv;
    vs.push({ start: k, vec: v });

    // Apply H_k = I - 2 v v^T to A[k:m, k:n]
    for (let c = k; c < n; c++) {
      let s = 0;
      for (let i = 0; i < v.length; i++) s += v[i] * A[k + i][c];
      for (let i = 0; i < v.length; i++) A[k + i][c] -= 2 * s * v[i];
    }
  }

  // Explicitly form thin Q (m x n) by applying reflectors in reverse to I_{m x n}
  const Qcols: number[][] = Array.from({ length: n }, (_, c) =>
    Array.from({ length: m }, (_, r) => (r === c ? 1 : 0)),
  );
  for (let idx = vs.length - 1; idx >= 0; idx--) {
    const { start, vec } = vs[idx];
    for (let c = start; c < n; c++) {
      let s = 0;
      for (let i = 0; i < vec.length; i++) s += vec[i] * Qcols[c][start + i];
      for (let i = 0; i < vec.length; i++) Qcols[c][start + i] -= 2 * s * vec[i];
    }
  }
  return Qcols;
}

function symMatrixSpectralNorm(E: number[][]): number {
  // Cyclic Jacobi eigenvalues for small symmetric matrix E (4x4) -> max |lambda_i|
  const n = E.length;
  const M = E.map((row) => [...row]);
  for (let sweep = 0; sweep < 14; sweep++) {
    for (let p = 0; p < n; p++) {
      for (let q = p + 1; q < n; q++) {
        const apq = M[p][q];
        if (Math.abs(apq) < 1e-28) continue;
        const tau = (M[q][q] - M[p][p]) / (2 * apq);
        const t = tau >= 0 ? 1 / (tau + Math.sqrt(1 + tau * tau)) : -1 / (-tau + Math.sqrt(1 + tau * tau));
        const c = 1 / Math.sqrt(1 + t * t);
        const s = t * c;
        const app = M[p][p] - t * apq;
        const aqq = M[q][q] + t * apq;
        M[p][p] = app;
        M[q][q] = aqq;
        M[p][q] = 0;
        M[q][p] = 0;
        for (let r = 0; r < n; r++) {
          if (r === p || r === q) continue;
          const mrp = c * M[r][p] - s * M[r][q];
          const mrq = s * M[r][p] + c * M[r][q];
          M[r][p] = mrp;
          M[p][r] = mrp;
          M[r][q] = mrq;
          M[q][r] = mrq;
        }
      }
    }
  }
  let maxEig = 0;
  for (let i = 0; i < n; i++) maxEig = Math.max(maxEig, Math.abs(M[i][i]));
  return maxEig;
}

function orthLossMetrics(Q: number[][]): { norm2: number; maxOffDiag: number; gramDiff: number[][] } {
  const n = Q.length;
  const E: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  let maxOff = 0;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const val = dotVec(Q[i], Q[j]) - (i === j ? 1 : 0);
      E[i][j] = val;
      if (i !== j) maxOff = Math.max(maxOff, Math.abs(val));
    }
  }
  return { norm2: Math.max(symMatrixSpectralNorm(E), 1e-16), maxOffDiag: maxOff, gramDiff: E };
}

function AcmQrHouseholderLab({ onJumpToExam }: LabWidgetProps) {
  const [labMode, setLabMode] = useState<QrLabMode>('qr');
  const [logKappa, setLogKappa] = useState(5.0);
  const [eigRatio, setEigRatio] = useState(0.85);
  const [shiftSigma, setShiftSigma] = useState(3.85);

  const sim = useMemo(() => {
    const epsCur = 2 * Math.pow(10, -logKappa);
    const colsCur = buildLauchliCols(epsCur);
    const curCgs = orthLossMetrics(qrCgs(colsCur));
    const curMgs = orthLossMetrics(qrMgs(colsCur));
    const curHh = orthLossMetrics(qrHouseholder(colsCur));

    const logKGrid = [1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5, 6, 6.5, 7, 7.5];
    const cgsCurve: number[] = [];
    const mgsCurve: number[] = [];
    const hhCurve: number[] = [];
    for (const lk of logKGrid) {
      const cols = buildLauchliCols(2 * Math.pow(10, -lk));
      cgsCurve.push(orthLossMetrics(qrCgs(cols)).norm2);
      mgsCurve.push(orthLossMetrics(qrMgs(cols)).norm2);
      hhCurve.push(orthLossMetrics(qrHouseholder(cols)).norm2);
    }

    // Power Method, Shifted Inverse Iteration & Rayleigh Quotient Iteration on diag(4, 4r, 1, 0.5)
    const eigs = [4.0, 4.0 * eigRatio, 1.0, 0.5];
    const steps = 16;
    const initV = [0.5, 0.5, 0.5, 0.5];
    const sinTheta = (v: number[]) => Math.max(Math.sqrt(Math.max(0, 1 - v[0] * v[0])), 1e-16);

    const normalize = (v: number[]) => {
      const nv = normVec(v);
      return nv > 1e-30 ? v.map((x) => x / nv) : v;
    };

    // Power iteration
    let vp = [...initV];
    const powerSin: number[] = [sinTheta(vp)];
    for (let k = 0; k < steps; k++) {
      vp = normalize(vp.map((x, i) => eigs[i] * x));
      powerSin.push(sinTheta(vp));
    }

    // Shifted inverse iteration
    let vi = [...initV];
    const invSin: number[] = [sinTheta(vi)];
    for (let k = 0; k < steps; k++) {
      vi = normalize(
        vi.map((x, i) => {
          const d = eigs[i] - shiftSigma;
          return x / (Math.abs(d) < 1e-9 ? 1e-9 : d);
        }),
      );
      invSin.push(sinTheta(vi));
    }

    // Rayleigh quotient iteration (cubic convergence for symmetric A)
    let vr = [...initV];
    const rqiSin: number[] = [sinTheta(vr)];
    for (let k = 0; k < steps; k++) {
      const rq = vr.reduce((acc, x, i) => acc + eigs[i] * x * x, 0);
      if (sinTheta(vr) <= 1e-15) {
        rqiSin.push(1e-16);
        continue;
      }
      vr = normalize(
        vr.map((x, i) => {
          const d = eigs[i] - rq;
          return x / (Math.abs(d) < 1e-15 ? 1e-15 : d);
        }),
      );
      rqiSin.push(sinTheta(vr));
    }

    const invFactor = Math.abs(eigs[0] - shiftSigma) / Math.max(1e-6, Math.abs(eigs[1] - shiftSigma));

    return {
      kappaCur: Math.pow(10, logKappa),
      curCgs,
      curMgs,
      curHh,
      logKGrid,
      cgsCurve,
      mgsCurve,
      hhCurve,
      eigs,
      steps,
      powerSin,
      invSin,
      rqiSin,
      invFactor,
    };
  }, [logKappa, eigRatio, shiftSigma]);

  // Left Panel bounds
  const L = { x0: 46, x1: 320, y0: 34, y1: 274 };
  // Right Panel bounds
  const R = { x0: 392, x1: 656, y0: 34, y1: 274 };
  const mapLK = (lk: number) => R.x0 + ((lk - 1) / 6.5) * (R.x1 - R.x0);
  const mapLogLoss = (e: number) => {
    const lg = clamp(Math.log10(Math.max(e, 1e-16)), -16.5, 0.5);
    return R.y1 - ((lg + 16.5) / 17.0) * (R.y1 - R.y0);
  };
  const mapStepK = (k: number) => R.x0 + (k / sim.steps) * (R.x1 - R.x0);
  const mapLogSin = (s: number) => {
    const lg = clamp(Math.log10(Math.max(s, 1e-16)), -16, 0.2);
    return R.y1 - ((lg + 16) / 16.2) * (R.y1 - R.y0);
  };

  const cgsPath = pointsToPath(sim.logKGrid.map((lk, i) => [mapLK(lk), mapLogLoss(sim.cgsCurve[i])] as const));
  const mgsPath = pointsToPath(sim.logKGrid.map((lk, i) => [mapLK(lk), mapLogLoss(sim.mgsCurve[i])] as const));
  const hhPath = pointsToPath(sim.logKGrid.map((lk, i) => [mapLK(lk), mapLogLoss(sim.hhCurve[i])] as const));

  const powPath = pointsToPath(sim.powerSin.map((s, k) => [mapStepK(k), mapLogSin(s)] as const));
  const invPath = pointsToPath(sim.invSin.map((s, k) => [mapStepK(k), mapLogSin(s)] as const));
  const rqiPath = pointsToPath(sim.rqiSin.map((s, k) => [mapStepK(k), mapLogSin(s)] as const));

  const qrBars = [
    { label: 'CGS', val: sim.curCgs.norm2, color: PALETTE.red },
    { label: 'MGS', val: sim.curMgs.norm2, color: PALETTE.amber },
    { label: 'Householder', val: sim.curHh.norm2, color: PALETTE.green },
  ];

  return (
    <LabShell
      labId="acm-qr-householder"
      title="CGS、MGS 与 Householder QR 正交性损失与幂法收敛实验台"
      subtitle={'在病态 Läuchli 矩阵上实算三种 QR 的 $\\|Q^T Q - I\\|_2$ 随 $\\kappa(A)$ 增长规律，并切换观察幂法、带位移反幂法与 Rayleigh 商三次收敛'}
      moduleTag="模块 3 · QR 分解与特征值"
      examProblemId="acm-p-5"
      examLinkLabel="直达 2026 P4 精讲"
      onJumpToExam={onJumpToExam}
      onReset={() => {
        setLabMode('qr');
        setLogKappa(5.0);
        setEigRatio(0.85);
        setShiftSigma(3.85);
      }}
      prediction={{
        question: '在 IEEE-754 双精度（$u\\approx 1.1\\times 10^{-16}$）下对条件数 $\\kappa(A)=10^6$ 的病态矩阵作 QR 分解，经典 Gram–Schmidt（CGS）、修正 Gram–Schmidt（MGS）与 Householder 反射的正交性损失 $\\|Q^T Q-I\\|_2$ 分别约为哪个量级？',
        options: [
          '三者数学上等价，因此在双精度浮点下均保持在 $10^{-16}$ 量级',
          'CGS 约为 $\\kappa^2 u \\sim 10^{-4}$，MGS 约为 $\\kappa u \\sim 10^{-10}$，Householder 稳定维持在 $u \\sim 10^{-16}$',
          'CGS 与 MGS 均为 $\\kappa u$，只有 Householder 为 $\\kappa^2 u$',
          'Householder 反射随条件数线性恶化，而 CGS 保持正交',
        ],
        correctIndex: 1,
        explanation: '在浮点舍入下，CGS 丢失正交性呈 $O(\\kappa(A)^2 u)$ 暴涨，Björck 证明 MGS 将其改善为 $O(\\kappa(A) u)$，而 Householder 通过显式正交反射累积矩阵使 $\\|Q^T Q - I\\|_2 = O(u)$ 与条件数无关。',
      }}
      experimentPrompt="拖动 log₁₀κ(A) 从 1 升至 7.5 对比双对数图上 CGS（斜率 +2）、MGS（斜率 +1）与 Householder（水平 10⁻¹⁶），再切至「幂法与反幂法」调节谱比与位移 σ。"
      stateSummary={
        labMode === 'qr'
          ? `κ(A) ≈ 10^${fmt(logKappa, 1)} · ‖QᵀQ−I‖₂：CGS = ${fmtSci(sim.curCgs.norm2)} · MGS = ${fmtSci(sim.curMgs.norm2)} · Householder = ${fmtSci(sim.curHh.norm2)}`
          : `谱比 |λ₂/λ₁|=${fmt(eigRatio, 2)} · 位移 σ=${fmt(shiftSigma, 2)} · 第 8 步角误差：幂法 ${fmtSci(sim.powerSin[8])} · 反幂法 ${fmtSci(sim.invSin[8])} · RQI ${fmtSci(sim.rqiSin[8])}`
      }
      equations={
        labMode === 'qr'
          ? [
              `双精度实算正交性误差 $\\|Q^T Q - I\\|_2$：CGS $= ${fmtSci(sim.curCgs.norm2)},\\quad$ MGS $= ${fmtSci(sim.curMgs.norm2)},\\quad$ Householder $= ${fmtSci(sim.curHh.norm2)}$`,
              `渐近标度律（$u\\approx 1.11\\times 10^{-16}$）：$\\kappa^2 u \\approx ${fmtSci(sim.kappaCur * sim.kappaCur * 1.11e-16)},\\qquad \\kappa u \\approx ${fmtSci(sim.kappaCur * 1.11e-16)}$`,
            ]
          : [
              `特征谱 $\\sigma(A)=\\{4,\\; ${fmt(sim.eigs[1], 2)},\\; 1,\\; 0.5\\}$：幂法速率 $|\\lambda_2/\\lambda_1|=${fmt(eigRatio, 2)}$，反幂法速率 $\\left|\\frac{\\lambda_1-\\sigma}{\\lambda_2-\\sigma}\\right|=${fmt(sim.invFactor, 3)}$`,
              `第 4 步特征向量正弦角 $\\sin\\theta_4$：幂法 $= ${fmtSci(sim.powerSin[4])},\\quad$ 反幂法 $= ${fmtSci(sim.invSin[4])},\\quad$ RQI（三次收敛） $= ${fmtSci(sim.rqiSin[4])}$`,
            ]
      }
      controls={
        <>
          {labMode === 'qr' ? (
            <label className="lab-slider">
              <div className="lab-slider__top">
                <span>Läuchli 矩阵条件数 log₁₀κ(A)</span>
                <span className="lab-slider__val">10^{fmt(logKappa, 1)}</span>
              </div>
              <input type="range" min={1} max={7.5} step={0.5} value={logKappa} onChange={(e) => setLogKappa(Number(e.target.value))} />
            </label>
          ) : (
            <>
              <label className="lab-slider">
                <div className="lab-slider__top">
                  <span>主次特征值比 λ₂ / λ₁</span>
                  <span className="lab-slider__val">{fmt(eigRatio, 2)}</span>
                </div>
                <input type="range" min={0.25} max={0.95} step={0.05} value={eigRatio} onChange={(e) => setEigRatio(Number(e.target.value))} />
              </label>
              <label className="lab-slider">
                <div className="lab-slider__top">
                  <span>反幂法位移 σ（目标 λ₁=4.0）</span>
                  <span className="lab-slider__val">σ = {fmt(shiftSigma, 2)}</span>
                </div>
                <input type="range" min={3.1} max={4.4} step={0.05} value={shiftSigma} onChange={(e) => setShiftSigma(Number(e.target.value))} />
              </label>
            </>
          )}
          <div className="btn-group" style={{ alignItems: 'center' }}>
            <button
              type="button"
              className={`btn btn--xs ${labMode === 'qr' ? 'btn--primary' : 'btn--secondary'}`}
              onClick={() => setLabMode('qr')}
            >
              QR 正交性损失
            </button>
            <button
              type="button"
              className={`btn btn--xs ${labMode === 'eigen' ? 'btn--primary' : 'btn--secondary'}`}
              onClick={() => setLabMode('eigen')}
            >
              幂法与反幂法收敛
            </button>
          </div>
        </>
      }
    >
      <svg viewBox="0 0 680 310" width="680" height="310" role="img" aria-label="QR 正交性损失与特征值迭代收敛图">
        <rect x="0" y="0" width="680" height="310" fill={PALETTE.bg} />
        {/* Left Panel */}
        <rect x="12" y="12" width="322" height="286" fill={PALETTE.panel} stroke={PALETTE.border} strokeWidth="1" />
        {labMode === 'qr' ? (
          <>
            <text x="24" y="27" fontSize="11.5" fontWeight="700" fill={PALETTE.ink}>
              当前 κ≈10^{fmt(logKappa, 1)} 的对数正交误差柱图
            </text>
            {[0, -4, -8, -12, -16].map((lv) => {
              const y = L.y1 - ((lv + 16.5) / 17.0) * (L.y1 - L.y0);
              return (
                <g key={lv}>
                  <line x1={L.x0} y1={y} x2={L.x1} y2={y} stroke={PALETTE.grid} />
                  <text x={L.x0 - 6} y={y + 3} textAnchor="end" fontSize="9.5" fontFamily={MONO_FONT} fill={PALETTE.muted}>
                    10^{lv}
                  </text>
                </g>
              );
            })}
            <line x1={L.x0} y1={L.y0} x2={L.x0} y2={L.y1} stroke={PALETTE.ink} strokeWidth="1.2" />
            <line x1={L.x0} y1={L.y1} x2={L.x1} y2={L.y1} stroke={PALETTE.ink} strokeWidth="1.2" />
            {qrBars.map((bar, idx) => {
              const lg = clamp(Math.log10(Math.max(bar.val, 1e-16)), -16.5, 0.5);
              const yTop = L.y1 - ((lg + 16.5) / 17.0) * (L.y1 - L.y0);
              const bx = 76 + idx * 82;
              return (
                <g key={bar.label}>
                  <rect x={bx} y={yTop} width="46" height={Math.max(3, L.y1 - yTop)} fill={bar.color} fillOpacity="0.82" stroke={PALETTE.ink} strokeWidth="1" />
                  <text x={bx + 23} y={Math.max(L.y0 + 11, yTop - 5)} textAnchor="middle" fontSize="8.8" fontWeight="700" fontFamily={MONO_FONT} fill={bar.color}>
                    {fmtSci(bar.val)}
                  </text>
                  <text x={bx + 23} y={L.y1 + 14} textAnchor="middle" fontSize="10" fontWeight="700" fill={PALETTE.ink}>
                    {bar.label}
                  </text>
                </g>
              );
            })}
          </>
        ) : (
          <>
            <text x="24" y="27" fontSize="11.5" fontWeight="700" fill={PALETTE.ink}>
              实对称矩阵特征谱与位移 σ 相对位置
            </text>
            <line x1="36" y1="156" x2="312" y2="156" stroke={PALETTE.ink} strokeWidth="1.5" />
            {[0, 1, 2, 3, 4, 4.5].map((v) => {
              const px = 42 + (v / 4.5) * 260;
              return (
                <g key={v}>
                  <line x1={px} y1="151" x2={px} y2="161" stroke={PALETTE.muted} />
                  <text x={px} y="176" textAnchor="middle" fontSize="9.5" fontFamily={MONO_FONT} fill={PALETTE.muted}>
                    {v}
                  </text>
                </g>
              );
            })}
            {sim.eigs.map((ev, i) => {
              const px = 42 + (ev / 4.5) * 260;
              return (
                <g key={i}>
                  <circle cx={px} cy="156" r="5.5" fill={i === 0 ? PALETTE.blue : PALETTE.red} stroke={PALETTE.bg} strokeWidth="1.4" />
                  <text x={px} y={i % 2 === 0 ? '138' : '124'} textAnchor="middle" fontSize="9.5" fontWeight="700" fontFamily={MONO_FONT} fill={i === 0 ? PALETTE.blue : PALETTE.red}>
                    λ{i + 1}={fmt(ev, 2)}
                  </text>
                </g>
              );
            })}
            {/* Shift sigma marker */}
            <line
              x1={42 + (shiftSigma / 4.5) * 260}
              y1="96"
              x2={42 + (shiftSigma / 4.5) * 260}
              y2="210"
              stroke={PALETTE.green}
              strokeWidth="2"
              strokeDasharray="4 3"
            />
            <text x={42 + (shiftSigma / 4.5) * 260} y="226" textAnchor="middle" fontSize="10" fontWeight="700" fontFamily={MONO_FONT} fill={PALETTE.green}>
              位移 σ={fmt(shiftSigma, 2)}
            </text>
            <text x="28" y="262" fontSize="9.5" fill={PALETTE.muted}>
              反幂法将 (A−σI)⁻¹ 的主导特征值放大为 1/|λ₁−σ|
            </text>
          </>
        )}

        {/* Right Panel */}
        <rect x="346" y="12" width="322" height="286" fill={PALETTE.panel} stroke={PALETTE.border} strokeWidth="1" />
        <line x1={R.x0} y1={R.y0} x2={R.x0} y2={R.y1} stroke={PALETTE.ink} strokeWidth="1.2" />
        <line x1={R.x0} y1={R.y1} x2={R.x1} y2={R.y1} stroke={PALETTE.ink} strokeWidth="1.2" />
        {labMode === 'qr' ? (
          <>
            <text x="358" y="27" fontSize="11.5" fontWeight="700" fill={PALETTE.ink}>
              双对数标度：log₁₀‖QᵀQ−I‖₂ vs log₁₀κ(A)
            </text>
            {[0, -4, -8, -12, -16].map((lv) => {
              const y = mapLogLoss(Math.pow(10, lv));
              return (
                <g key={lv}>
                  <line x1={R.x0} y1={y} x2={R.x1} y2={y} stroke={PALETTE.grid} />
                  <text x={R.x0 - 6} y={y + 3} textAnchor="end" fontSize="9.5" fontFamily={MONO_FONT} fill={PALETTE.muted}>
                    10^{lv}
                  </text>
                </g>
              );
            })}
            {[1, 3, 5, 7].map((lk) => (
              <text key={lk} x={mapLK(lk)} y={R.y1 + 13} textAnchor="middle" fontSize="9.5" fontFamily={MONO_FONT} fill={PALETTE.muted}>
                10^{lk}
              </text>
            ))}
            <line x1={mapLK(logKappa)} y1={R.y0} x2={mapLK(logKappa)} y2={R.y1} stroke={PALETTE.blue} strokeDasharray="3 3" strokeWidth="1.4" />
            <path d={cgsPath} fill="none" stroke={PALETTE.red} strokeWidth="2.3" />
            <path d={mgsPath} fill="none" stroke={PALETTE.amber} strokeWidth="2.3" />
            <path d={hhPath} fill="none" stroke={PALETTE.green} strokeWidth="2.3" />
            <text x={R.x0 + 6} y={R.y0 + 13} fontSize="9.5" fontWeight="700" fill={PALETTE.red}>
              — CGS ~ κ²u
            </text>
            <text x={R.x0 + 6} y={R.y0 + 26} fontSize="9.5" fontWeight="700" fill={PALETTE.amber}>
              — MGS ~ κu
            </text>
            <text x={R.x0 + 6} y={R.y0 + 39} fontSize="9.5" fontWeight="700" fill={PALETTE.green}>
              — Householder ~ u
            </text>
          </>
        ) : (
          <>
            <text x="358" y="27" fontSize="11.5" fontWeight="700" fill={PALETTE.ink}>
              主特征向量角误差 log₁₀(sin θ_k)
            </text>
            {[0, -4, -8, -12, -16].map((lv) => {
              const y = mapLogSin(Math.pow(10, lv));
              return (
                <g key={lv}>
                  <line x1={R.x0} y1={y} x2={R.x1} y2={y} stroke={PALETTE.grid} />
                  <text x={R.x0 - 6} y={y + 3} textAnchor="end" fontSize="9.5" fontFamily={MONO_FONT} fill={PALETTE.muted}>
                    10^{lv}
                  </text>
                </g>
              );
            })}
            {[0, 4, 8, 12, 16].map((k) => (
              <text key={k} x={mapStepK(k)} y={R.y1 + 13} textAnchor="middle" fontSize="9.5" fontFamily={MONO_FONT} fill={PALETTE.muted}>
                k={k}
              </text>
            ))}
            <path d={powPath} fill="none" stroke={PALETTE.red} strokeWidth="2.2" />
            <path d={invPath} fill="none" stroke={PALETTE.blue} strokeWidth="2.3" />
            <path d={rqiPath} fill="none" stroke={PALETTE.green} strokeWidth="2.4" />
            <text x={R.x1 - 4} y={R.y0 + 13} textAnchor="end" fontSize="9.5" fontWeight="700" fill={PALETTE.red}>
              — 幂法（速率 λ₂/λ₁）
            </text>
            <text x={R.x1 - 4} y={R.y0 + 26} textAnchor="end" fontSize="9.5" fontWeight="700" fill={PALETTE.blue}>
              — 带位移反幂法
            </text>
            <text x={R.x1 - 4} y={R.y0 + 39} textAnchor="end" fontSize="9.5" fontWeight="700" fill={PALETTE.green}>
              — Rayleigh 商迭代（三次）
            </text>
          </>
        )}
      </svg>
    </LabShell>
  );
}

export const YAU_LABS_PART1: Record<string, ComponentType<LabWidgetProps>> = {
  'acm-runge': AcmRungeLab,
  'acm-fft-aliasing': AcmFftAliasingLab,
  'acm-newton': AcmNewtonLab,
  'acm-bfgs-steepest': AcmBfgsSteepestLab,
  'acm-svd-cg': AcmSvdCgLab,
  'acm-qr-householder': AcmQrHouseholderLab,
};
