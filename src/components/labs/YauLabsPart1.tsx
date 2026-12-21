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
// LAB 1: acm-runge — Runge Phenomenon, Chebyshev Nodes & Quadrature Probe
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
      subtitle="对照 2021 半决赛 P1，实时对比等距节点与 Chebyshev 极值/零点节点的插值曲线、勒贝格常数 $\\Lambda_n$ 与一致误差"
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
      title="矩阵条件数 $\\kappa(A)$、SVD 低秩逼近与共轭梯度收敛实验台"
      subtitle="左侧展示 $A\\mathbb{S}^1$ 椭球畸变与 Eckart-Young 奇异值能量占比；右侧实算 20 维 SPD 系统的最速下降 vs 共轭梯度"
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

export const YAU_LABS_PART1: Record<string, ComponentType<LabWidgetProps>> = {
  'acm-runge': AcmRungeLab,
  'acm-newton': AcmNewtonLab,
  'acm-svd-cg': AcmSvdCgLab,
};
