import { useMemo, useState } from 'react';
import type { ComponentType } from 'react';
import { LabShell } from './LabShell';
import type { LabWidgetProps } from './YauLabsPart1';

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
// LAB 4: acm-stiff-ode — Stiff ODE Stability Regions & Integrator Comparison
// ============================================================================

type OdeScheme = 'fe' | 'be' | 'tr' | 'rk4' | 'bdf2';

function scalarAmp(scheme: OdeScheme, z: number): number {
  if (scheme === 'fe') return 1 + z;
  if (scheme === 'be') return 1 / (1 - z);
  if (scheme === 'tr') return (1 + 0.5 * z) / (1 - 0.5 * z);
  if (scheme === 'rk4') return 1 + z + (z * z) / 2 + (z * z * z) / 6 + (z * z * z * z) / 24;
  // BDF2 dominant root for real z < 0: (3 - 2z) r^2 - 4 r + 1 = 0
  const a = 3 - 2 * z;
  const disc = Math.max(0, 16 - 4 * a);
  const r1 = (4 + Math.sqrt(disc)) / (2 * a);
  const r2 = (4 - Math.sqrt(disc)) / (2 * a);
  return Math.abs(r1) >= Math.abs(r2) ? r1 : r2;
}

function AcmStiffOdeLab({ onJumpToExam }: LabWidgetProps) {
  const [lam, setLam] = useState(500);
  const [stepH, setStepH] = useState(0.005);
  const [scheme, setScheme] = useState<OdeScheme>('fe');

  const sim = useMemo(() => {
    const nSteps = 18;
    const zFast = -lam * stepH;
    const zSlow = -stepH;
    const rFast = scalarAmp(scheme, zFast);
    const rSlow = scalarAmp(scheme, zSlow);

    // Integrate 2025 P6 system: y1' = -lam*y1 + (lam-1)*y2, y2' = -y2, y(0)=[2,1]
    // Exact: y1(t) = exp(-lam*t) + exp(-t), y2(t) = exp(-t)
    const ts: number[] = [];
    const exactY1: number[] = [];
    const numY1: number[] = [];

    // Decoupled eigenbasis: y1 = u_fast + u_slow, u_fast(0)=1, u_slow(0)=1
    let ufPrev = 1;
    let usPrev = 1;
    let ufCur = 1;
    let usCur = 1;

    for (let n = 0; n <= nSteps; n++) {
      const t = n * stepH;
      ts.push(t);
      exactY1.push(Math.exp(-lam * t) + Math.exp(-t));
      numY1.push(clamp(ufCur + usCur, -6, 6));

      if (n === nSteps) break;
      if (scheme === 'bdf2') {
        if (n === 0) {
          // 1st step via implicit Euler
          ufPrev = ufCur;
          usPrev = usCur;
          ufCur = ufCur / (1 - zFast);
          usCur = usCur / (1 - zSlow);
        } else {
          const ufNext = (4 * ufCur - ufPrev) / (3 - 2 * zFast);
          const usNext = (4 * usCur - usPrev) / (3 - 2 * zSlow);
          ufPrev = ufCur;
          usPrev = usCur;
          ufCur = ufNext;
          usCur = usNext;
        }
      } else {
        ufCur *= rFast;
        usCur *= rSlow;
      }
    }

    const isStable = Math.abs(rFast) <= 1.0001 && Math.abs(rSlow) <= 1.0001;
    const isOscillating = isStable && rFast < -0.2;
    const feLimit = 2 / lam;
    const rk4Limit = 2.78529 / lam;

    return { ts, exactY1, numY1, zFast, rFast, rSlow, isStable, isOscillating, feLimit, rk4Limit };
  }, [lam, stepH, scheme]);

  // Left Panel: Complex z-plane (Re in [-4.5, 2.5], Im in [-3.5, 3.5])
  const L = { x0: 36, x1: 318, y0: 34, y1: 274 };
  const mapRe = (re: number) => L.x0 + ((clamp(re, -4.5, 2.5) + 4.5) / 7) * (L.x1 - L.x0);
  const mapIm = (im: number) => L.y1 - ((clamp(im, -3.5, 3.5) + 3.5) / 7) * (L.y1 - L.y0);

  const rk4Boundary = useMemo(() => {
    // Parametric boundary of |1 + z + z^2/2 + z^3/6 + z^4/24| = 1 via radial ray search from (-1.2, 0)
    const cx = -1.2;
    const pts: Array<[number, number]> = [];
    const evalRk4Mag = (re: number, im: number) => {
      // Horner complex eval
      const mul = (a: [number, number], b: [number, number]): [number, number] => [
        a[0] * b[0] - a[1] * b[1],
        a[0] * b[1] + a[1] * b[0],
      ];
      const z: [number, number] = [re, im];
      const z2 = mul(z, z);
      const z3 = mul(z2, z);
      const z4 = mul(z3, z);
      const rr = 1 + z[0] + z2[0] / 2 + z3[0] / 6 + z4[0] / 24;
      const ri = z[1] + z2[1] / 2 + z3[1] / 6 + z4[1] / 24;
      return Math.hypot(rr, ri);
    };
    const steps = 120;
    for (let i = 0; i <= steps; i++) {
      const ang = (2 * Math.PI * i) / steps;
      let lo = 0;
      let hi = 3.8;
      for (let it = 0; it < 22; it++) {
        const mid = 0.5 * (lo + hi);
        if (evalRk4Mag(cx + mid * Math.cos(ang), mid * Math.sin(ang)) <= 1) lo = mid;
        else hi = mid;
      }
      pts.push([mapRe(cx + lo * Math.cos(ang)), mapIm(lo * Math.sin(ang))]);
    }
    return pointsToPath(pts) + ' Z';
  }, []);

  const bdf2UnstableLoop = useMemo(() => {
    // Unstable interior loop of BDF2: z(theta) = 1.5 - 2e^{-i theta} + 0.5 e^{-2i theta} (lies in right half-plane!)
    const pts: Array<[number, number]> = [];
    for (let i = 0; i <= 100; i++) {
      const th = (2 * Math.PI * i) / 100;
      const re = 1.5 - 2 * Math.cos(th) + 0.5 * Math.cos(2 * th);
      const im = 2 * Math.sin(th) - 0.5 * Math.sin(2 * th);
      pts.push([mapRe(re), mapIm(im)]);
    }
    return pointsToPath(pts) + ' Z';
  }, []);

  // Right Panel: y1(t) exact vs numerical over n=0..18
  const R = { x0: 392, x1: 656, y0: 34, y1: 274 };
  const mapIdx = (n: number) => R.x0 + (n / 18) * (R.x1 - R.x0);
  const mapVal = (y: number) => R.y1 - ((clamp(y, -1.5, 3.0) + 1.5) / 4.5) * (R.y1 - R.y0);
  const exactPath = pointsToPath(sim.exactY1.map((y, n) => [mapIdx(n), mapVal(y)] as const));
  const numPath = pointsToPath(sim.numY1.map((y, n) => [mapIdx(n), mapVal(y)] as const));

  const schemeNames: Record<OdeScheme, string> = {
    fe: '显式欧拉 FE',
    be: '隐式欧拉 BE (L-稳定)',
    tr: '梯形法 TR (A-稳定非L-稳定)',
    rk4: '经典 RK4',
    bdf2: 'BDF2 (A+L稳定)',
  };

  return (
    <LabShell
      labId="acm-stiff-ode"
      title="刚性 ODE 绝对稳定域、显/隐式欧拉与 RK4/BDF 对比"
      subtitle="复现 2025 P6 与 2026 P3：在系统 $y_1'=-\\lambda y_1+(\\lambda-1)y_2,\\;y_2'=-y_2$ 中实时检验五种积分器的复平面稳定域与大步长行为"
      moduleTag="模块 4 · 刚性 ODE"
      examProblemId="acm-p-7"
      examLinkLabel="直达 2026 P3 / 2025 P6"
      onJumpToExam={onJumpToExam}
      onReset={() => {
        setLam(500);
        setStepH(0.005);
        setScheme('fe');
      }}
      prediction={{
        question: '对于刚性方程 $y_1\'=-1000y_1+999y_2,\\;y_2\'=-y_2$（初值 $(2,1)^T$），采用二阶 A-稳定的**梯形法（Crank–Nicolson）**取大步长 $h=0.05$（此时 $z_1=-50$），数值解 $y_{1,n}$ 会出现什么现象？',
        options: [
          '像显式欧拉一样指数爆破发散',
          '因为梯形法 A-稳定，数值解单调平滑紧贴精确解 $e^{-t}$',
          '有界不发散，但因 $R_{\\text{TR}}(-50)=\\frac{-24}{26}\\approx -0.923$，会在精确解上下剧烈正负锯齿振荡',
          '数值解第一步直接归零',
        ],
        correctIndex: 2,
        explanation: '梯形法虽 A-稳定（$|R(z)|<1$ 于左半平面），但 $R(-\\infty)=-1$（不具备 L-稳定性），导致极大刚性步长下快模态几乎不衰减且每步反号；改用 L-稳定的隐式欧拉或 BDF2 即可立刻抹平锯齿！',
      }}
      experimentPrompt="先在「显式欧拉」下把步长 h 从 0.002 拖过阈值观察红线爆破，再切到「梯形法」并把 h 拉到 0.02 观察锯齿振荡，最后切到「隐式欧拉」与「BDF2」对比 L-稳定性。"
      stateSummary={`${schemeNames[scheme]} · z₁ = −hλ = ${fmt(sim.zFast, 2)} · 放大因子 R(z₁) = ${fmt(sim.rFast, 3)} · 状态：${!sim.isStable ? '失稳发散！' : sim.isOscillating ? 'A-稳定但有锯齿振荡' : '稳定平滑收敛'}`}
      equations={[
        `快模态测试点：$z_1 = -h\\lambda = ${fmt(sim.zFast, 2)},\\qquad R(z_1) = ${fmt(sim.rFast, 4)},\\qquad |R(z_1)| ${Math.abs(sim.rFast) <= 1 ? '\\le 1' : '> 1\\;(\\text{发散})'}$`,
        `显式步长天花板：显式欧拉 $h_{\\max}^{\\text{FE}} = \\frac{2}{\\lambda} = ${fmt(sim.feLimit, 4)}$，经典 RK4 $h_{\\max}^{\\text{RK4}} \\approx \\frac{2.785}{\\lambda} = ${fmt(sim.rk4Limit, 4)}$`,
      ]}
      controls={
        <>
          <label className="lab-slider">
            <div className="lab-slider__top">
              <span>刚性特征值大小 λ</span>
              <span className="lab-slider__val">λ = {lam}</span>
            </div>
            <input type="range" min={50} max={1000} step={50} value={lam} onChange={(e) => setLam(Number(e.target.value))} />
          </label>
          <label className="lab-slider">
            <div className="lab-slider__top">
              <span>时间步长 h</span>
              <span className="lab-slider__val">h = {fmt(stepH, 4)}</span>
            </div>
            <input type="range" min={0.001} max={0.03} step={0.001} value={stepH} onChange={(e) => setStepH(Number(e.target.value))} />
          </label>
          <div className="btn-group" style={{ alignItems: 'center', flexWrap: 'wrap' }}>
            {(['fe', 'rk4', 'tr', 'be', 'bdf2'] as const).map((sc) => (
              <button
                key={sc}
                type="button"
                className={`btn btn--xs ${scheme === sc ? 'btn--primary' : 'btn--secondary'}`}
                onClick={() => setScheme(sc)}
              >
                {sc.toUpperCase()}
              </button>
            ))}
          </div>
        </>
      }
    >
      <svg viewBox="0 0 680 310" width="680" height="310" role="img" aria-label="ODE 复平面稳定域与刚性系统数值解对比">
        <rect x="0" y="0" width="680" height="310" fill={PALETTE.bg} />
        {/* Left Panel: Complex stability region */}
        <rect x="12" y="12" width="322" height="286" fill={PALETTE.panel} stroke={PALETTE.border} strokeWidth="1" />
        <text x="24" y="27" fontSize="11.5" fontWeight="700" fill={PALETTE.ink}>
          复平面绝对稳定域 𝒮（绿影）与落点 z₁ = −hλ
        </text>
        {/* Shaded stability region */}
        {scheme === 'fe' && (
          <circle
            cx={mapRe(-1)}
            cy={mapIm(0)}
            r={(1 / 7) * (L.x1 - L.x0)}
            fill={PALETTE.green}
            fillOpacity="0.22"
            stroke={PALETTE.green}
            strokeWidth="2"
          />
        )}
        {scheme === 'be' && (
          <>
            <rect x={L.x0} y={L.y0} width={L.x1 - L.x0} height={L.y1 - L.y0} fill={PALETTE.green} fillOpacity="0.18" />
            <circle
              cx={mapRe(1)}
              cy={mapIm(0)}
              r={(1 / 7) * (L.x1 - L.x0)}
              fill={PALETTE.panel}
              stroke={PALETTE.red}
              strokeWidth="1.8"
            />
          </>
        )}
        {scheme === 'tr' && (
          <rect x={L.x0} y={L.y0} width={mapRe(0) - L.x0} height={L.y1 - L.y0} fill={PALETTE.green} fillOpacity="0.20" stroke={PALETTE.green} strokeWidth="1.6" />
        )}
        {scheme === 'rk4' && (
          <path d={rk4Boundary} fill={PALETTE.green} fillOpacity="0.22" stroke={PALETTE.green} strokeWidth="2" />
        )}
        {scheme === 'bdf2' && (
          <>
            <rect x={L.x0} y={L.y0} width={L.x1 - L.x0} height={L.y1 - L.y0} fill={PALETTE.green} fillOpacity="0.18" />
            <path d={bdf2UnstableLoop} fill={PALETTE.panel} stroke={PALETTE.red} strokeWidth="1.8" />
          </>
        )}
        {/* Axes */}
        <line x1={L.x0} y1={mapIm(0)} x2={L.x1} y2={mapIm(0)} stroke={PALETTE.ink} strokeWidth="1.1" />
        <line x1={mapRe(0)} y1={L.y0} x2={mapRe(0)} y2={L.y1} stroke={PALETTE.ink} strokeWidth="1.1" />
        <text x={L.x1 - 4} y={mapIm(0) - 5} textAnchor="end" fontSize="9.5" fontFamily={MONO_FONT} fill={PALETTE.muted}>
          Re(z)
        </text>
        <text x={mapRe(0) + 5} y={L.y0 + 11} fontSize="9.5" fontFamily={MONO_FONT} fill={PALETTE.muted}>
          Im(z)
        </text>
        {/* z1 marker */}
        <circle
          cx={mapRe(sim.zFast)}
          cy={mapIm(0)}
          r="5.5"
          fill={sim.isStable ? PALETTE.blue : PALETTE.red}
          stroke={PALETTE.bg}
          strokeWidth="1.8"
        />
        <text
          x={clamp(mapRe(sim.zFast), L.x0 + 34, L.x1 - 34)}
          y={mapIm(0) + 18}
          textAnchor="middle"
          fontSize="9.5"
          fontWeight="700"
          fontFamily={MONO_FONT}
          fill={sim.isStable ? PALETTE.blue : PALETTE.red}
        >
          z₁={fmt(sim.zFast, 1)}
        </text>

        {/* Right Panel: Time Trajectory */}
        <rect x="346" y="12" width="322" height="286" fill={PALETTE.panel} stroke={PALETTE.border} strokeWidth="1" />
        <text x="358" y="27" fontSize="11.5" fontWeight="700" fill={PALETTE.ink}>
          快慢分量 y₁(t_n) 精确解（蓝）vs 数值解（红）
        </text>
        <line x1={R.x0} y1={mapVal(0)} x2={R.x1} y2={mapVal(0)} stroke={PALETTE.border} strokeDasharray="3 3" />
        <line x1={R.x0} y1={mapVal(1)} x2={R.x1} y2={mapVal(1)} stroke={PALETTE.grid} strokeDasharray="2 2" />
        <line x1={R.x0} y1={R.y0} x2={R.x0} y2={R.y1} stroke={PALETTE.ink} strokeWidth="1.2" />
        <line x1={R.x0} y1={R.y1} x2={R.x1} y2={R.y1} stroke={PALETTE.ink} strokeWidth="1.2" />
        {[-1, 0, 1, 2].map((v) => (
          <text key={v} x={R.x0 - 6} y={mapVal(v) + 3} textAnchor="end" fontSize="9.5" fontFamily={MONO_FONT} fill={PALETTE.muted}>
            {v}
          </text>
        ))}
        {[0, 6, 12, 18].map((n) => (
          <text key={n} x={mapIdx(n)} y={R.y1 + 13} textAnchor="middle" fontSize="9.5" fontFamily={MONO_FONT} fill={PALETTE.muted}>
            n={n}
          </text>
        ))}
        <path d={exactPath} fill="none" stroke={PALETTE.blue} strokeWidth="2.3" />
        <path d={numPath} fill="none" stroke={sim.isStable ? (sim.isOscillating ? PALETTE.amber : PALETTE.green) : PALETTE.red} strokeWidth="2.1" />
        {sim.numY1.map((y, n) => (
          <circle
            key={n}
            cx={mapIdx(n)}
            cy={mapVal(y)}
            r="2.6"
            fill={sim.isStable ? (sim.isOscillating ? PALETTE.amber : PALETTE.green) : PALETTE.red}
          />
        ))}
      </svg>
    </LabShell>
  );
}

// ============================================================================
// LAB 5: acm-cfl-pde — CFL, von Neumann Amplification & 1D Spatial Evolution
// ============================================================================

type PdeScheme = 'heat-ftcs' | 'heat-cn' | 'adv-upwind' | 'adv-ftcs';

function solvePeriodicTridiag(a: number, b: number, c: number, rhs: number[]): number[] {
  // Periodic tridiagonal solve via Sherman-Morrison + Thomas algorithm
  const n = rhs.length;
  const thomas = (diag: number[], sub: number, sup: number, d: number[]): number[] => {
    const cPrime = new Array<number>(n).fill(0);
    const dPrime = new Array<number>(n).fill(0);
    cPrime[0] = sup / diag[0];
    dPrime[0] = d[0] / diag[0];
    for (let i = 1; i < n; i++) {
      const denom = diag[i] - sub * cPrime[i - 1];
      cPrime[i] = i < n - 1 ? sup / denom : 0;
      dPrime[i] = (d[i] - sub * dPrime[i - 1]) / denom;
    }
    const x = new Array<number>(n).fill(0);
    x[n - 1] = dPrime[n - 1];
    for (let i = n - 2; i >= 0; i--) x[i] = dPrime[i] - cPrime[i] * x[i + 1];
    return x;
  };
  const gamma = -b;
  const diag = new Array<number>(n).fill(b);
  diag[0] -= gamma;
  diag[n - 1] -= (a * c) / gamma;
  const u = new Array<number>(n).fill(0);
  u[0] = gamma;
  u[n - 1] = c;
  const y = thomas(diag, a, c, rhs);
  const q = thomas(diag, a, c, u);
  const vx = y[0] + (a / gamma) * y[n - 1];
  const vq = 1 + q[0] + (a / gamma) * q[n - 1];
  const factor = vx / vq;
  return y.map((v, i) => v - factor * q[i]);
}

function AcmCflPdeLab({ onJumpToExam }: LabWidgetProps) {
  const [scheme, setScheme] = useState<PdeScheme>('heat-ftcs');
  const [param, setParam] = useState(0.55); // r for heat, nu for advection
  const [nSteps, setNSteps] = useState(12);

  const sim = useMemo(() => {
    // 1. von Neumann |g(xi)| for xi in [-pi, pi]
    const nXi = 120;
    const xis: number[] = [];
    const mags: number[] = [];
    let maxMag = 0;
    for (let i = 0; i <= nXi; i++) {
      const xi = -Math.PI + (2 * Math.PI * i) / nXi;
      const s2 = Math.sin(0.5 * xi) ** 2;
      let mag = 1;
      if (scheme === 'heat-ftcs') {
        mag = Math.abs(1 - 4 * param * s2);
      } else if (scheme === 'heat-cn') {
        mag = Math.abs((1 - 2 * param * s2) / (1 + 2 * param * s2));
      } else if (scheme === 'adv-upwind') {
        const re = 1 - param * (1 - Math.cos(xi));
        const im = -param * Math.sin(xi);
        mag = Math.hypot(re, im);
      } else {
        // adv-ftcs: g = 1 - i*nu*sin(xi)
        mag = Math.hypot(1, param * Math.sin(xi));
      }
      xis.push(xi);
      mags.push(mag);
      maxMag = Math.max(maxMag, mag);
    }

    // 2. Real 1D periodic evolution on M = 40 nodes over [0, 1)
    const M = 40;
    const dx = 1 / M;
    const u0 = Array.from({ length: M }, (_, j) => {
      const x = j * dx;
      // Gaussian bump + tiny high-freq perturbation so instability triggers cleanly!
      return Math.exp(-((x - 0.35) ** 2) / 0.012) + 0.04 * (j % 2 === 0 ? 1 : -1);
    });
    let u = [...u0];
    for (let n = 0; n < nSteps; n++) {
      if (scheme === 'heat-ftcs') {
        const next = new Array<number>(M);
        for (let j = 0; j < M; j++) {
          const jm = (j - 1 + M) % M;
          const jp = (j + 1) % M;
          next[j] = u[j] + param * (u[jp] - 2 * u[j] + u[jm]);
        }
        u = next;
      } else if (scheme === 'heat-cn') {
        const rhs = new Array<number>(M);
        for (let j = 0; j < M; j++) {
          const jm = (j - 1 + M) % M;
          const jp = (j + 1) % M;
          rhs[j] = u[j] + 0.5 * param * (u[jp] - 2 * u[j] + u[jm]);
        }
        u = solvePeriodicTridiag(-0.5 * param, 1 + param, -0.5 * param, rhs);
      } else if (scheme === 'adv-upwind') {
        const next = new Array<number>(M);
        for (let j = 0; j < M; j++) {
          const jm = (j - 1 + M) % M;
          next[j] = u[j] - param * (u[j] - u[jm]);
        }
        u = next;
      } else {
        const next = new Array<number>(M);
        for (let j = 0; j < M; j++) {
          const jm = (j - 1 + M) % M;
          const jp = (j + 1) % M;
          next[j] = u[j] - 0.5 * param * (u[jp] - u[jm]);
        }
        u = next;
      }
      // Prevent Infinity overflow in display
      if (u.some((v) => Math.abs(v) > 50)) {
        u = u.map((v) => clamp(v, -50, 50));
      }
    }

    // Exact reference (periodic shift for advection; smooth diffused bump for heat)
    const uExact = Array.from({ length: M }, (_, j) => {
      const x = j * dx;
      if (scheme === 'adv-upwind' || scheme === 'adv-ftcs') {
        const shift = (x - param * nSteps * dx + 10) % 1;
        const dist = Math.min(Math.abs(shift - 0.35), 1 - Math.abs(shift - 0.35));
        return Math.exp(-(dist * dist) / 0.012);
      }
      // Exact Gaussian diffusion width sigma^2(t) = 0.012 + 4*D*t = 0.012 + 4*param*nSteps*dx^2
      const tEff = param * nSteps * dx * dx;
      const w0 = 0.012;
      const wt = w0 + 4 * tEff;
      return Math.sqrt(w0 / wt) * Math.exp(-((x - 0.35) ** 2) / wt);
    });

    const isStable = maxMag <= 1.0005;
    return { xis, mags, maxMag, u, uExact, isStable, M };
  }, [scheme, param, nSteps]);

  // Left Panel: |g(xi)| for xi in [-pi, pi], y in [0, 2.2]
  const L = { x0: 46, x1: 320, y0: 34, y1: 274 };
  const mapXi = (xi: number) => L.x0 + ((xi + Math.PI) / (2 * Math.PI)) * (L.x1 - L.x0);
  const mapMag = (m: number) => L.y1 - (clamp(m, 0, 2.2) / 2.2) * (L.y1 - L.y0);
  const gPath = pointsToPath(sim.xis.map((xi, i) => [mapXi(xi), mapMag(sim.mags[i])] as const));

  // Right Panel: 1D spatial field u_j^n over x in [0, 1], y in [-1.2, 2.0]
  const R = { x0: 392, x1: 656, y0: 34, y1: 274 };
  const mapSpaceX = (j: number) => R.x0 + (j / (sim.M - 1)) * (R.x1 - R.x0);
  const mapU = (v: number) => R.y1 - ((clamp(v, -1.2, 2.0) + 1.2) / 3.2) * (R.y1 - R.y0);
  const exactPath = pointsToPath(sim.uExact.map((v, j) => [mapSpaceX(j), mapU(v)] as const));
  const numPath = pointsToPath(sim.u.map((v, j) => [mapSpaceX(j), mapU(v)] as const));

  const isHeat = scheme === 'heat-ftcs' || scheme === 'heat-cn';
  const paramSym = isHeat ? 'r = D\\Delta t/(\\Delta x)^2' : '\\nu = a\\Delta t/\\Delta x';

  return (
    <LabShell
      labId="acm-cfl-pde"
      title="偏微分方程 CFL 稳定性、von Neumann 放大因子与热方程/迎风格式"
      subtitle="左侧实时绘制 $|g(\\xi)|$ 与单位稳定红线；右侧在 40 节点周期网格上真算第 $n$ 步空间数值波包"
      moduleTag="模块 5 · PDE 数值稳定"
      examProblemId="acm-p-9"
      examLinkLabel="直达 2026 P1 / 2025 P5"
      onJumpToExam={onJumpToExam}
      onReset={() => {
        setScheme('heat-ftcs');
        setParam(0.55);
        setNSteps(12);
      }}
      prediction={{
        question: '对一维平流方程 $u_t + a u_x = 0$（$a>0$），采用前向时间 + 中心空间（FTCS）格式并取满足 CFL 条件的 Courant 数 $\\nu = 0.5 < 1$，数值解会如何演化？',
        options: [
          '二阶精度稳定传播，无数值耗散',
          '因为满足 CFL 条件 $\\nu\\le 1$，振幅单调衰减并收敛',
          '尽管满足 CFL，但放大因子 $|g(\\xi)| = \\sqrt{1 + \\nu^2\\sin^2\\xi} > 1$，高频振荡指数爆破！',
          '仅在 $\\nu = 1$ 处发散，在 $\\nu = 0.5$ 处完全稳定',
        ],
        correctIndex: 2,
        explanation: 'CFL 只是双曲格式稳定的**必要非充分条件**！平流 FTCS 在任意 $\\nu>0$ 下对所有 $\\xi\\ne 0,\\pi$ 均有 $|g(\\xi)|>1$，故无条件不稳定；换用迎风格式（$0\\le\\nu\\le 1$）或 Lax–Wendroff 才能实现稳定传播。',
      }}
      experimentPrompt="在「热方程 FTCS」下把网格比 r 从 0.48 轻推过临界值 0.50，观察 ξ=±π 锯齿高频瞬间越过 |g|=1 红线并击穿右侧波形；再切到「平流 FTCS」检验 ν=0.5 仍爆破！"
      stateSummary={`max|g(ξ)| = ${fmt(sim.maxMag, 3)} · ${sim.isStable ? '满足 von Neumann 稳定准则 |g(ξ)| ≤ 1' : '越界失稳！高频误差按 |g|^n 指数放大'}`}
      equations={[
        `当前无量纲步长比：$${paramSym} = ${fmt(param, 2)},\\qquad \\max_{\\xi\\in[-\\pi,\\pi]}|g(\\xi)| = ${fmt(sim.maxMag, 3)}$`,
        scheme === 'heat-ftcs'
          ? `热方程 FTCS：$g(\\xi) = 1 - 4r\\sin^2(\\xi/2)$，稳定充要条件 $r \\le \\frac{1}{2}$`
          : scheme === 'heat-cn'
            ? `Crank–Nicolson：$g(\\xi) = \\frac{1-2r\\sin^2(\\xi/2)}{1+2r\\sin^2(\\xi/2)}$，对所有 $r>0$ 无条件稳定`
            : scheme === 'adv-upwind'
              ? `平流迎风格式：$|g(\\xi)|^2 = 1 - 4\\nu(1-\\nu)\\sin^2(\\xi/2)$，稳定充要条件 $0\\le\\nu\\le 1$`
              : `平流 FTCS：$|g(\\xi)| = \\sqrt{1 + \\nu^2\\sin^2\\xi} > 1$（无条件不稳定，反证 CFL 非充分）`,
      ]}
      controls={
        <>
          <label className="lab-slider">
            <div className="lab-slider__top">
              <span>{isHeat ? '扩散网格比 r = DΔt/Δx²' : 'Courant 数 ν = aΔt/Δx'}</span>
              <span className="lab-slider__val">{fmt(param, 2)}</span>
            </div>
            <input type="range" min={0.1} max={1.4} step={0.05} value={param} onChange={(e) => setParam(Number(e.target.value))} />
          </label>
          <label className="lab-slider">
            <div className="lab-slider__top">
              <span>演化步数 n</span>
              <span className="lab-slider__val">n = {nSteps} 步</span>
            </div>
            <input type="range" min={1} max={24} step={1} value={nSteps} onChange={(e) => setNSteps(Number(e.target.value))} />
          </label>
          <div className="btn-group" style={{ alignItems: 'center', flexWrap: 'wrap' }}>
            {(
              [
                ['heat-ftcs', '热方程 FTCS'],
                ['heat-cn', '热方程 Crank-Nicolson'],
                ['adv-upwind', '平流迎风 Upwind'],
                ['adv-ftcs', '平流 FTCS (失稳)'],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                className={`btn btn--xs ${scheme === k ? 'btn--primary' : 'btn--secondary'}`}
                onClick={() => setScheme(k)}
              >
                {label}
              </button>
            ))}
          </div>
        </>
      }
    >
      <svg viewBox="0 0 680 310" width="680" height="310" role="img" aria-label="von Neumann 放大因子与一维 PDE 空间解演化">
        <rect x="0" y="0" width="680" height="310" fill={PALETTE.bg} />
        {/* Left Panel: |g(xi)| */}
        <rect x="12" y="12" width="322" height="286" fill={PALETTE.panel} stroke={PALETTE.border} strokeWidth="1" />
        <text x="24" y="27" fontSize="11.5" fontWeight="700" fill={PALETTE.ink}>
          von Neumann 放大因子模 |g(ξ)|（红虚线 = 1）
        </text>
        {/* Unstable region shading above |g|=1 */}
        <rect x={L.x0} y={L.y0} width={L.x1 - L.x0} height={mapMag(1) - L.y0} fill={PALETTE.red} fillOpacity="0.09" />
        <line x1={L.x0} y1={mapMag(1)} x2={L.x1} y2={mapMag(1)} stroke={PALETTE.red} strokeDasharray="5 3" strokeWidth="1.6" />
        <line x1={L.x0} y1={L.y0} x2={L.x0} y2={L.y1} stroke={PALETTE.ink} strokeWidth="1.2" />
        <line x1={L.x0} y1={L.y1} x2={L.x1} y2={L.y1} stroke={PALETTE.ink} strokeWidth="1.2" />
        {[0, 0.5, 1.0, 1.5, 2.0].map((v) => (
          <text key={v} x={L.x0 - 6} y={mapMag(v) + 3} textAnchor="end" fontSize="9.5" fontFamily={MONO_FONT} fill={PALETTE.muted}>
            {v.toFixed(1)}
          </text>
        ))}
        {[-Math.PI, 0, Math.PI].map((xi, idx) => (
          <text key={idx} x={mapXi(xi)} y={L.y1 + 13} textAnchor="middle" fontSize="9.5" fontFamily={MONO_FONT} fill={PALETTE.muted}>
            {idx === 0 ? '-π' : idx === 1 ? '0' : 'π'}
          </text>
        ))}
        <path d={gPath} fill="none" stroke={sim.isStable ? PALETTE.green : PALETTE.red} strokeWidth="2.4" />

        {/* Right Panel: Spatial Field */}
        <rect x="346" y="12" width="322" height="286" fill={PALETTE.panel} stroke={PALETTE.border} strokeWidth="1" />
        <text x="358" y="27" fontSize="11.5" fontWeight="700" fill={PALETTE.ink}>
          第 n={nSteps} 步空间解 u(x)（蓝:参考 · 红/绿:数值）
        </text>
        <line x1={R.x0} y1={mapU(0)} x2={R.x1} y2={mapU(0)} stroke={PALETTE.border} strokeDasharray="3 3" />
        <line x1={R.x0} y1={R.y0} x2={R.x0} y2={R.y1} stroke={PALETTE.ink} strokeWidth="1.2" />
        <line x1={R.x0} y1={R.y1} x2={R.x1} y2={R.y1} stroke={PALETTE.ink} strokeWidth="1.2" />
        {[-1, 0, 1, 2].map((v) => (
          <text key={v} x={R.x0 - 6} y={mapU(v) + 3} textAnchor="end" fontSize="9.5" fontFamily={MONO_FONT} fill={PALETTE.muted}>
            {v}
          </text>
        ))}
        <path d={exactPath} fill="none" stroke={PALETTE.blue} strokeWidth="2" strokeDasharray="5 3" />
        <path d={numPath} fill="none" stroke={sim.isStable ? PALETTE.green : PALETTE.red} strokeWidth="2.3" />
      </svg>
    </LabShell>
  );
}

// ============================================================================
// LAB 6: acm-kkt-cvx — Convex KKT Conditions, Lagrange Duality & GD Step Size
// ============================================================================

type OptMode = 'unconstrained' | 'kkt-constrained';

function AcmKktCvxLab({ onJumpToExam }: LabWidgetProps) {
  const [mode, setMode] = useState<OptMode>('kkt-constrained');
  const [LVal, setLVal] = useState(8); // f(x,y) = 0.5*(1*x^2 + L*y^2), mu=1, L=LVal
  const [alphaRatio, setAlphaRatio] = useState(0.85); // alpha = alphaRatio * (2 / L)
  const [rhsC, setRhsC] = useState(1.6); // constraint g(x,y) = c - x - y <= 0, i.e. x + y >= c

  const sim = useMemo(() => {
    const mu = 1.0;
    const alphaMax = 2 / LVal;
    const alpha = alphaRatio * alphaMax;

    // Exact primal & dual optimum
    // Unconstrained: x* = (0,0), f* = 0
    // Constrained: min 0.5*(mu x^2 + L y^2) s.t. g(x,y) = c - x - y <= 0
    // KKT: mu x = lambda, L y = lambda, lambda >= 0, lambda*(c - x - y) = 0
    let xStar = 0;
    let yStar = 0;
    let lamStar = 0;
    let fStar = 0;
    let dualVal = 0;
    if (mode === 'kkt-constrained' && rhsC > 0) {
      // x + y = lam*(1/mu + 1/L) = c => lam = c / (1/mu + 1/L)
      lamStar = rhsC / (1 / mu + 1 / LVal);
      xStar = lamStar / mu;
      yStar = lamStar / LVal;
      fStar = 0.5 * (mu * xStar * xStar + LVal * yStar * yStar);
      // Lagrange dual function g_dual(lam) = inf_x [0.5(mu x^2 + L y^2) + lam(c - x - y)] = lam*c - 0.5*lam^2*(1/mu + 1/L)
      dualVal = lamStar * rhsC - 0.5 * lamStar * lamStar * (1 / mu + 1 / LVal);
    }

    // Run 15 steps of GD (or Projected GD onto halfspace x + y >= c)
    const steps = 15;
    let cx = 2.4;
    let cy = 1.4;
    const traj: Array<[number, number]> = [[cx, cy]];
    const gaps: number[] = [];
    const evalF = (x: number, y: number) => 0.5 * (mu * x * x + LVal * y * y);
    gaps.push(Math.max(evalF(cx, cy) - fStar, 1e-12));

    for (let k = 0; k < steps; k++) {
      let nx = cx - alpha * (mu * cx);
      let ny = cy - alpha * (LVal * cy);
      if (mode === 'kkt-constrained' && nx + ny < rhsC) {
        // Euclidean projection onto halfspace x + y >= c
        const diff = (rhsC - (nx + ny)) / 2;
        nx += diff;
        ny += diff;
      }
      cx = clamp(nx, -10, 10);
      cy = clamp(ny, -10, 10);
      traj.push([cx, cy]);
      gaps.push(Math.max(evalF(cx, cy) - fStar, 1e-12));
    }

    const optAlpha = 2 / (LVal + mu);
    const rate = Math.max(Math.abs(1 - alpha * mu), Math.abs(1 - alpha * LVal));
    const converges = alpha < alphaMax;

    return { mu, alpha, alphaMax, optAlpha, rate, converges, xStar, yStar, lamStar, fStar, dualVal, traj, gaps, steps };
  }, [mode, LVal, alphaRatio, rhsC]);

  // Left Panel: 2D Contour Plot x in [-1.5, 3.0], y in [-2.2, 2.3]
  const LBox = { x0: 36, x1: 318, y0: 34, y1: 274 };
  const mapX = (x: number) => LBox.x0 + ((clamp(x, -1.5, 3.0) + 1.5) / 4.5) * (LBox.x1 - LBox.x0);
  const mapY = (y: number) => LBox.y1 - ((clamp(y, -2.2, 2.3) + 2.2) / 4.5) * (LBox.y1 - LBox.y0);
  const scaleX = (LBox.x1 - LBox.x0) / 4.5;
  const scaleY = (LBox.y1 - LBox.y0) / 4.5;

  const trajPath = pointsToPath(sim.traj.map(([x, y]) => [mapX(x), mapY(y)] as const));

  // Constraint boundary line x + y = c clipped to box
  const cPts: Array<[number, number]> = [];
  const candidates: Array<[number, number]> = [
    [-1.5, rhsC + 1.5],
    [3.0, rhsC - 3.0],
    [rhsC - 2.3, 2.3],
    [rhsC + 2.2, -2.2],
  ];
  for (const [px, py] of candidates) {
    if (px >= -1.501 && px <= 3.001 && py >= -2.201 && py <= 2.301) {
      if (!cPts.some(([ax, ay]) => Math.hypot(ax - px, ay - py) < 1e-3)) cPts.push([px, py]);
    }
  }

  // Right Panel: log10(f(x_k) - f*) vs k = 0..15
  const R = { x0: 392, x1: 656, y0: 34, y1: 274 };
  const mapK = (k: number) => R.x0 + (k / sim.steps) * (R.x1 - R.x0);
  const mapLogGap = (g: number) => {
    const lg = clamp(Math.log10(Math.max(g, 1e-8)), -8, 3);
    return R.y1 - ((lg + 8) / 11) * (R.y1 - R.y0);
  };
  const gapPath = pointsToPath(sim.gaps.map((g, k) => [mapK(k), mapLogGap(g)] as const));

  return (
    <LabShell
      labId="acm-kkt-cvx"
      title="凸优化 KKT 条件、Lagrange 对偶与梯度下降步长实验台"
      subtitle="在二次强凸目标 $f(x,y)=\\frac{1}{2}(x^2 + L y^2)$ 上实时检验强对偶 $p^*=d^*$、KKT 法锥平衡与 $\\alpha < 2/L$ 步长阈值"
      moduleTag="模块 6 · 凸优化与 KKT"
      examProblemId="acm-p-11"
      examLinkLabel="直达 2026 P2 / 2025 Team P2"
      onJumpToExam={onJumpToExam}
      onReset={() => {
        setMode('kkt-constrained');
        setLVal(8);
        setAlphaRatio(0.85);
        setRhsC(1.6);
      }}
      prediction={{
        question: '对于 $L$-光滑强凸目标 $f(x,y)=\\frac{1}{2}(x^2+L y^2)$（$L=8$），定步长梯度下降的步长安全上界 $\\alpha_{\\max}$ 为多少？若把线性约束 $x+y\\ge c$ 设为 $c \\le 0$，最优拉格朗日乘子 $\\lambda^*$ 等于多少？',
        options: [
          '$\\alpha_{\\max} = 2/\\mu = 2$；约束非活跃时 $\\lambda^* = -c$',
          '$\\alpha_{\\max} = 2/L = 0.25$；当 $c\\le 0$ 时无约束极小点 $(0,0)$ 已可行，由互补松弛必有 $\\lambda^* = 0$',
          '$\\alpha_{\\max} = 1/L = 0.125$；$\\lambda^*$ 恒严格大于 $0$',
          '任意 $\\alpha>0$ 均保证收敛',
        ],
        correctIndex: 1,
        explanation: '沿最大曲率方向 $y$，迭代因子为 $1-\\alpha L$，收敛充要条件 $|1-\\alpha L|<1\\iff \\alpha<2/L$；而当 $c\\le 0$ 时原点已是可行内点，约束不激活（$g(x^*)<0$），互补松弛 $\\lambda^* g(x^*)=0$ 强制 $\\lambda^*=0$！',
      }}
      experimentPrompt="先把步长比 α/(2/L) 拖过 1.00 观察锯齿爆破，再调回 0.85 并拖动约束紧度 c 从正值降到 0 以下，亲眼看到等高线切点离开边界、乘子 λ* 随互补松弛精确归零。"
      stateSummary={
        mode === 'kkt-constrained'
          ? `p* = d* = ${fmt(sim.fStar, 3)}（强对偶零间隙）· λ* = ${fmt(sim.lamStar, 3)} · 步长 α = ${fmt(sim.alpha, 3)} ${sim.converges ? '< 2/L (收敛)' : '> 2/L (发散!)'}`
          : `无约束 GD · 收缩率 ρ = ${fmt(sim.rate, 3)} · 步长 α = ${fmt(sim.alpha, 3)} ${sim.converges ? '< 2/L (收敛)' : '> 2/L (发散!)'}`
      }
      equations={[
        mode === 'kkt-constrained'
          ? `KKT 平稳与强对偶：$x^*=(${fmt(sim.xStar, 2)},\\,${fmt(sim.yStar, 2)}),\\quad \\lambda^*=${fmt(sim.lamStar, 3)},\\quad p^*=${fmt(sim.fStar, 4)} = d^*=${fmt(sim.dualVal, 4)}$`
          : `梯度下降步长阈值：$\\alpha = ${fmt(sim.alpha, 3)},\\quad \\alpha_{\\max} = \\frac{2}{L} = ${fmt(sim.alphaMax, 3)},\\quad \\alpha_{\\text{opt}} = \\frac{2}{L+\\mu} = ${fmt(sim.optAlpha, 3)}$`,
        `互补松弛校验：$\\lambda^* g(x^*) = ${fmt(sim.lamStar, 3)} \\times (${fmt(rhsC - sim.xStar - sim.yStar, 3)}) = 0,\\qquad \\text{迭代收敛率 } \\rho = ${fmt(sim.rate, 3)}$`,
      ]}
      controls={
        <>
          <label className="lab-slider">
            <div className="lab-slider__top">
              <span>光滑常数 / 条件数 L（μ=1）</span>
              <span className="lab-slider__val">L = {LVal}</span>
            </div>
            <input type="range" min={1} max={16} step={1} value={LVal} onChange={(e) => setLVal(Number(e.target.value))} />
          </label>
          <label className="lab-slider">
            <div className="lab-slider__top">
              <span>相对步长 α / (2/L)</span>
              <span className="lab-slider__val">{fmt(alphaRatio, 2)}×</span>
            </div>
            <input type="range" min={0.15} max={1.15} step={0.05} value={alphaRatio} onChange={(e) => setAlphaRatio(Number(e.target.value))} />
          </label>
          {mode === 'kkt-constrained' && (
            <label className="lab-slider">
              <div className="lab-slider__top">
                <span>半空间约束 x+y ≥ c</span>
                <span className="lab-slider__val">c = {fmt(rhsC, 1)}</span>
              </div>
              <input type="range" min={-0.6} max={2.4} step={0.2} value={rhsC} onChange={(e) => setRhsC(Number(e.target.value))} />
            </label>
          )}
          <div className="btn-group" style={{ alignItems: 'center' }}>
            <button
              type="button"
              className={`btn btn--xs ${mode === 'kkt-constrained' ? 'btn--primary' : 'btn--secondary'}`}
              onClick={() => setMode('kkt-constrained')}
            >
              约束 KKT + 投影梯度
            </button>
            <button
              type="button"
              className={`btn btn--xs ${mode === 'unconstrained' ? 'btn--primary' : 'btn--secondary'}`}
              onClick={() => setMode('unconstrained')}
            >
              无约束梯度下降
            </button>
          </div>
        </>
      }
    >
      <svg viewBox="0 0 680 310" width="680" height="310" role="img" aria-label="凸优化等高线、KKT 法锥与梯度下降收敛曲线">
        <defs>
          <marker id="kkt-arrow-blue" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill={PALETTE.blue} />
          </marker>
          <marker id="kkt-arrow-green" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill={PALETTE.green} />
          </marker>
        </defs>
        <rect x="0" y="0" width="680" height="310" fill={PALETTE.bg} />

        {/* Left Panel: Contours + Constraint + Trajectory */}
        <rect x="12" y="12" width="322" height="286" fill={PALETTE.panel} stroke={PALETTE.border} strokeWidth="1" />
        <text x="24" y="27" fontSize="11.5" fontWeight="700" fill={PALETTE.ink}>
          等高线 f(x,y)、约束边界与梯度轨迹
        </text>
        <line x1={LBox.x0} y1={mapY(0)} x2={LBox.x1} y2={mapY(0)} stroke={PALETTE.grid} strokeWidth="1" />
        <line x1={mapX(0)} y1={LBox.y0} x2={mapX(0)} y2={LBox.y1} stroke={PALETTE.grid} strokeWidth="1" />

        {/* Elliptical level sets */}
        {[0.3, 1.0, 2.2, 4.0, 6.5].map((lv) => (
          <ellipse
            key={lv}
            cx={mapX(0)}
            cy={mapY(0)}
            rx={Math.sqrt(2 * lv) * scaleX}
            ry={Math.sqrt((2 * lv) / LVal) * scaleY}
            fill="none"
            stroke={PALETTE.border}
            strokeWidth="1"
          />
        ))}

        {/* Constraint line x + y = c */}
        {mode === 'kkt-constrained' && cPts.length >= 2 && (
          <line
            x1={mapX(cPts[0][0])}
            y1={mapY(cPts[0][1])}
            x2={mapX(cPts[1][0])}
            y2={mapY(cPts[1][1])}
            stroke={PALETTE.green}
            strokeWidth="2.2"
            strokeDasharray="6 3"
          />
        )}

        {/* GD / PGD trajectory */}
        <path d={trajPath} fill="none" stroke={sim.converges ? PALETTE.red : PALETTE.amber} strokeWidth="1.9" />
        {sim.traj.slice(0, 9).map(([x, y], idx) => (
          <circle key={idx} cx={mapX(x)} cy={mapY(y)} r={idx === 0 ? 4 : 2.4} fill={PALETTE.red} />
        ))}

        {/* KKT gradient vs normal cone arrows at x* */}
        {mode === 'kkt-constrained' && sim.lamStar > 1e-4 && (
          <>
            {/* -grad f(x*) points toward (-lam, -lam) */}
            <line
              x1={mapX(sim.xStar)}
              y1={mapY(sim.yStar)}
              x2={mapX(sim.xStar - 0.55)}
              y2={mapY(sim.yStar - 0.55)}
              stroke={PALETTE.blue}
              strokeWidth="2.2"
              markerEnd="url(#kkt-arrow-blue)"
            />
            {/* grad g(x*) = (-1, -1) aligned! */}
            <line
              x1={mapX(sim.xStar)}
              y1={mapY(sim.yStar)}
              x2={mapX(sim.xStar - 0.35)}
              y2={mapY(sim.yStar - 0.35)}
              stroke={PALETTE.green}
              strokeWidth="2.2"
              markerEnd="url(#kkt-arrow-green)"
            />
          </>
        )}
        <circle cx={mapX(sim.xStar)} cy={mapY(sim.yStar)} r="5" fill={PALETTE.green} stroke={PALETTE.bg} strokeWidth="1.6" />
        <text x={mapX(sim.xStar) + 8} y={mapY(sim.yStar) - 6} fontSize="9.5" fontWeight="700" fontFamily={MONO_FONT} fill={PALETTE.green}>
          x*
        </text>

        {/* Right Panel: Log objective gap */}
        <rect x="346" y="12" width="322" height="286" fill={PALETTE.panel} stroke={PALETTE.border} strokeWidth="1" />
        <text x="358" y="27" fontSize="11.5" fontWeight="700" fill={PALETTE.ink}>
          目标间隙 log₁₀(f(x_k) − f*) 迭代收敛曲线
        </text>
        {[2, 0, -2, -4, -6, -8].map((lv) => {
          const y = mapLogGap(Math.pow(10, lv));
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
        {[0, 5, 10, 15].map((k) => (
          <text key={k} x={mapK(k)} y={R.y1 + 13} textAnchor="middle" fontSize="9.5" fontFamily={MONO_FONT} fill={PALETTE.muted}>
            k={k}
          </text>
        ))}
        <path d={gapPath} fill="none" stroke={sim.converges ? PALETTE.blue : PALETTE.red} strokeWidth="2.4" />
        {sim.gaps.map((g, k) => (
          <circle key={k} cx={mapK(k)} cy={mapLogGap(g)} r="2.8" fill={sim.converges ? PALETTE.blue : PALETTE.red} />
        ))}
      </svg>
    </LabShell>
  );
}

export const YAU_LABS_PART2: Record<string, ComponentType<LabWidgetProps>> = {
  'acm-stiff-ode': AcmStiffOdeLab,
  'acm-cfl-pde': AcmCflPdeLab,
  'acm-kkt-cvx': AcmKktCvxLab,
};
