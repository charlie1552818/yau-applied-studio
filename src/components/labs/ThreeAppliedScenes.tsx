import { useCallback, useMemo, useState } from 'react';
import type { ComponentType } from 'react';
import type * as ThreeNS from 'three';
import {
  ThreeViewport,
  addCoordinateAxes3D,
  buildParametricSurface,
  makeSpriteLabel,
  viridisRgb01,
} from './ThreeViewport';
import type { ThreeModule } from './ThreeViewport';

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function fmt(v: number, digits = 2): string {
  if (!Number.isFinite(v)) return '∞';
  return (Math.abs(v) < 1e-9 ? 0 : v).toFixed(digits);
}

function smoothstep01(t: number): number {
  const x = clamp(t, 0, 1);
  return x * x * (3 - 2 * x);
}

/** Filters consecutive near-duplicate points so CatmullRomCurve3 never hits degenerate tangents. */
function dedupePoints3D(pts: ThreeNS.Vector3[], minDist = 1e-3): ThreeNS.Vector3[] {
  const out: ThreeNS.Vector3[] = [];
  for (const p of pts) {
    if (out.length === 0 || out[out.length - 1].distanceTo(p) >= minDist) {
      out.push(p);
    }
  }
  return out;
}

/** Builds a smooth glowing 3D trajectory ribbon mesh along polyline points. */
function buildTrajectoryRibbon(
  THREE: ThreeModule,
  rawPts: ThreeNS.Vector3[],
  radius: number,
  colorHex: number,
  emissiveHex: number,
): ThreeNS.Object3D | null {
  const pts = dedupePoints3D(rawPts, 0.008);
  if (pts.length < 2) return null;
  if (pts.length === 2) {
    const mid = pts[0].clone().lerp(pts[1], 0.5);
    pts.splice(1, 0, mid);
  }
  const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal', 0.15);
  const segs = Math.min(260, Math.max(24, pts.length * 6));
  const tubeGeo = new THREE.TubeGeometry(curve, segs, radius, 10, false);
  const tubeMat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: emissiveHex,
    emissiveIntensity: 0.45,
    roughness: 0.28,
    metalness: 0.15,
  });
  return new THREE.Mesh(tubeGeo, tubeMat);
}

/** Evaluates a piecewise-linear polyline at continuous fractional step index s in [0, pts.length - 1]. */
function samplePolyline(pts: ThreeNS.Vector3[], s: number, target: ThreeNS.Vector3): void {
  if (pts.length === 0) return;
  if (pts.length === 1 || s <= 0) {
    target.copy(pts[0]);
    return;
  }
  const maxIdx = pts.length - 1;
  if (s >= maxIdx) {
    target.copy(pts[maxIdx]);
    return;
  }
  const i = Math.floor(s);
  const f = s - i;
  target.lerpVectors(pts[i], pts[i + 1], f);
}

/* ============================================================================
 * 1. acm-svd-cg — 3D SVD Unit-Sphere-to-Ellipsoid Transformation A = U Σ Vᵀ
 * ========================================================================== */
type SvdStagePreset = 'auto' | 'vt' | 'sigma' | 'full';

function SvdEllipsoid3DScene() {
  const [sigma1, setSigma1] = useState(2.15);
  const [sigma2, setSigma2] = useState(1.15);
  const [sigma3, setSigma3] = useState(0.32);
  const [stagePreset, setStagePreset] = useState<SvdStagePreset>('auto');

  const sMax = Math.max(sigma1, sigma2, sigma3);
  const sMin = Math.min(sigma1, sigma2, sigma3);
  const condNum = sMin > 1e-4 ? sMax / sMin : Infinity;
  const rankDeficient = sigma3 <= 0.04;
  const volScale = sigma1 * sigma2 * sigma3;

  const buildScene = useCallback(
    (THREE: ThreeModule, scene: ThreeNS.Scene) => {
      // Orthogonal frames: Vᵀ rotates right singular vectors v_i to standard axes; U rotates to u_i
      const qIdentity = new THREE.Quaternion();
      const qVt = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.46, -0.64, 0.34, 'XYZ'));
      const qV = qVt.clone().invert();
      const qU = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.36, 0.74, -0.42, 'XYZ'));

      const eAxes = [
        new THREE.Vector3(1, 0, 0),
        new THREE.Vector3(0, 1, 0),
        new THREE.Vector3(0, 0, 1),
      ];
      const vBasis = eAxes.map((e) => e.clone().applyQuaternion(qV));
      const uBasis = eAxes.map((e) => e.clone().applyQuaternion(qU));
      const sigmas = [sigma1, sigma2, sigma3];

      addCoordinateAxes3D(THREE, scene, 2.55, ['X', 'Y', 'Z'], true);

      // Static translucent wireframe unit sphere S^2
      const unitWire = new THREE.Mesh(
        new THREE.SphereGeometry(1.0, 26, 18),
        new THREE.MeshBasicMaterial({
          color: 0x6ea8fe,
          wireframe: true,
          transparent: true,
          opacity: 0.17,
        }),
      );
      scene.add(unitWire);

      // Static right singular basis arrows v_1, v_2, v_3 on S^2
      const vColors = [0xff8a7a, 0x6ee0a6, 0x7cb9ff];
      const vLabelHex = ['#FFA69A', '#8AEBC0', '#9DCBFF'];
      const vNames = ['v₁', 'v₂', 'v₃'];
      vBasis.forEach((v, idx) => {
        const arrow = new THREE.ArrowHelper(v, new THREE.Vector3(0, 0, 0), 1.08, vColors[idx], 0.14, 0.07);
        scene.add(arrow);
        const lbl = makeSpriteLabel(THREE, vNames[idx], vLabelHex[idx], 0.34);
        lbl.position.copy(v.clone().multiplyScalar(1.25));
        scene.add(lbl);
      });

      // Faint final target principal semi-axes guides σ_i u_i
      const uColors = [0xff5c5c, 0x3ce396, 0x52a8ff];
      const uLabelHex = ['#FF9A9A', '#7FF2BC', '#9CD0FF'];
      const uNames = ['σ₁u₁', 'σ₂u₂', 'σ₃u₃'];
      const dynamicArrows: ThreeNS.ArrowHelper[] = [];
      const dynamicLabels: ThreeNS.Sprite[] = [];

      uBasis.forEach((u, idx) => {
        const targetLen = Math.max(0.05, sigmas[idx]);
        if (sigmas[idx] > 0.04) {
          const guideGeo = new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(0, 0, 0),
            u.clone().multiplyScalar(targetLen),
          ]);
          const guideMat = new THREE.LineBasicMaterial({
            color: uColors[idx],
            transparent: true,
            opacity: 0.28,
          });
          scene.add(new THREE.Line(guideGeo, guideMat));
        }

        const dynArrow = new THREE.ArrowHelper(
          vBasis[idx].clone(),
          new THREE.Vector3(0, 0, 0),
          1.0,
          uColors[idx],
          0.19,
          0.095,
        );
        scene.add(dynArrow);
        dynamicArrows.push(dynArrow);

        const dynLbl = makeSpriteLabel(THREE, uNames[idx], uLabelHex[idx], 0.38);
        scene.add(dynLbl);
        dynamicLabels.push(dynLbl);
      });

      // Morphing group carrying vertex-colored ellipsoid surface + latitude rings
      const morphGroup = new THREE.Group();
      morphGroup.matrixAutoUpdate = false;
      scene.add(morphGroup);

      // Build unit sphere colored by final amplification norm ||A x||
      const sSpan = Math.max(0.15, sMax - sMin);
      const sphereGeo = buildParametricSurface(THREE, 36, 54, (u, v) => {
        const theta = 0.01 + u * (Math.PI - 0.02);
        const phi = v * Math.PI * 2;
        const px = Math.sin(theta) * Math.cos(phi);
        const py = Math.cos(theta);
        const pz = Math.sin(theta) * Math.sin(phi);
        const local = new THREE.Vector3(px, py, pz).applyQuaternion(qVt);
        const stretch = Math.sqrt(
          (sigma1 * local.x) ** 2 + (sigma2 * local.y) ** 2 + (sigma3 * local.z) ** 2,
        );
        const normT = clamp((stretch - sMin) / sSpan, 0, 1);
        const [r, g, b] = viridisRgb01(0.12 + 0.85 * normT);
        return { x: px, y: py, z: pz, r, g, b };
      });

      const ellipMat = new THREE.MeshPhongMaterial({
        vertexColors: true,
        transparent: true,
        opacity: rankDeficient ? 0.72 : 0.52,
        side: THREE.DoubleSide,
        shininess: 85,
        depthWrite: false,
      });
      morphGroup.add(new THREE.Mesh(sphereGeo, ellipMat));

      const ellipWire = new THREE.Mesh(
        sphereGeo,
        new THREE.MeshBasicMaterial({
          color: rankDeficient ? 0xffc857 : 0xd6e9ff,
          wireframe: true,
          transparent: true,
          opacity: 0.14,
        }),
      );
      morphGroup.add(ellipWire);

      // Three orthogonal great-circle rings aligned with right singular frame V
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0xf7d060,
        transparent: true,
        opacity: 0.75,
      });
      const vRingNormals = [
        new THREE.Vector3(0, 0, 1),
        new THREE.Vector3(1, 0, 0),
        new THREE.Vector3(0, 1, 0),
      ];
      vRingNormals.forEach((n) => {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(1.004, 0.011, 8, 84), ringMat);
        const qAlign = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), n);
        ring.quaternion.copy(qV).multiply(qAlign);
        morphGroup.add(ring);
      });

      // Rank-deficient 2D disk highlight ring in the span{u1, u2} plane when σ3 approaches 0
      if (rankDeficient) {
        const diskPts: ThreeNS.Vector3[] = [];
        for (let i = 0; i <= 96; i++) {
          const ang = (i / 96) * Math.PI * 2;
          const pt = uBasis[0]
            .clone()
            .multiplyScalar(sigma1 * Math.cos(ang))
            .add(uBasis[1].clone().multiplyScalar(sigma2 * Math.sin(ang)));
          diskPts.push(pt);
        }
        const diskGeo = new THREE.BufferGeometry().setFromPoints(diskPts);
        scene.add(new THREE.Line(diskGeo, new THREE.LineBasicMaterial({ color: 0xffd166 })));
        const flatLbl = makeSpriteLabel(THREE, '降秩压扁为二维椭圆盘', '#FFD166', 0.42);
        flatLbl.position.set(0, -1.75, 0);
        scene.add(flatLbl);
      }

      // Reusable transform scratch objects for 60 FPS animation
      const qStep1 = new THREE.Quaternion();
      const qStep3 = new THREE.Quaternion();
      const mRot1 = new THREE.Matrix4();
      const mScale = new THREE.Matrix4();
      const mRot3 = new THREE.Matrix4();
      const mTotal = new THREE.Matrix4();
      const tmpVec = new THREE.Vector3();

      const applyMorphPhase = (phase: number) => {
        // phase in [0, 3]: [0,1] V^T rotate, [1,2] Sigma stretch, [2,3] U rotate
        const p1 = smoothstep01(phase);
        const p2 = smoothstep01(phase - 1);
        const p3 = smoothstep01(phase - 2);

        qStep1.slerpQuaternions(qIdentity, qVt, p1);
        qStep3.slerpQuaternions(qIdentity, qU, p3);

        const sx = 1 + (sigma1 - 1) * p2;
        const sy = 1 + (sigma2 - 1) * p2;
        const szRaw = 1 + (sigma3 - 1) * p2;
        const szVisual = Math.max(0.018, szRaw);

        mRot1.makeRotationFromQuaternion(qStep1);
        mScale.makeScale(sx, sy, szVisual);
        mRot3.makeRotationFromQuaternion(qStep3);
        mTotal.copy(mRot3).multiply(mScale).multiply(mRot1);
        morphGroup.matrix.copy(mTotal);
        morphGroup.matrixWorldNeedsUpdate = true;

        for (let idx = 0; idx < 3; idx++) {
          tmpVec.copy(vBasis[idx]).applyMatrix4(mTotal);
          const trueLen =
            idx === 2
              ? Math.max(0, szRaw)
              : idx === 1
                ? sy
                : sx;
          const visualLen = tmpVec.length();
          if (trueLen < 0.035 || visualLen < 0.035) {
            dynamicArrows[idx].visible = false;
            dynamicLabels[idx].visible = false;
          } else {
            dynamicArrows[idx].visible = true;
            dynamicLabels[idx].visible = true;
            const dir = tmpVec.clone().divideScalar(visualLen);
            dynamicArrows[idx].setDirection(dir);
            dynamicArrows[idx].setLength(
              visualLen,
              Math.min(0.24, visualLen * 0.24),
              Math.min(0.11, visualLen * 0.12),
            );
            dynamicLabels[idx].position.copy(dir.multiplyScalar(visualLen + 0.24));
          }
        }
      };

      const fixedPhase =
        stagePreset === 'vt' ? 1.0 : stagePreset === 'sigma' ? 2.0 : 3.0;
      applyMorphPhase(stagePreset === 'auto' ? 0 : fixedPhase);

      return {
        onFrame: (elapsed: number) => {
          if (stagePreset !== 'auto') {
            applyMorphPhase(fixedPhase);
            return;
          }
          // 9-second smooth loop: hold 0.6s at S^2, 1.7s V^T, 1.7s Sigma, 1.7s U, hold 2.2s at A(S^2), return 1.1s
          const cycle = elapsed % 9.0;
          let phase = 0;
          if (cycle < 0.6) {
            phase = 0;
          } else if (cycle < 2.3) {
            phase = (cycle - 0.6) / 1.7;
          } else if (cycle < 4.0) {
            phase = 1 + (cycle - 2.3) / 1.7;
          } else if (cycle < 5.7) {
            phase = 2 + (cycle - 4.0) / 1.7;
          } else if (cycle < 7.9) {
            phase = 3;
          } else {
            phase = 3 * (1 - smoothstep01((cycle - 7.9) / 1.1));
          }
          applyMorphPhase(phase);
        },
      };
    },
    [sigma1, sigma2, sigma3, sMax, sMin, rankDeficient, stagePreset],
  );

  return (
    <div className="three-lab-block">
      <ThreeViewport
        buildScene={buildScene}
        rebuildKey={`svd-${sigma1.toFixed(2)}-${sigma2.toFixed(2)}-${sigma3.toFixed(2)}-${stagePreset}`}
        height={365}
        cameraPos={[4.1, 2.75, 4.35]}
        backdrop="space"
        badge={`3D SVD 球面椭球变换 A = UΣVᵀ · κ = ${fmt(condNum, 1)} · 秩 = ${rankDeficient ? 2 : 3}`}
        ariaLabel="三维奇异值分解单位球面经由旋转缩放变为椭球的实时几何模型"
      />
      <div className="three-lab-controls">
        <div className="three-pill-row">
          <button
            type="button"
            className={stagePreset === 'auto' ? 'three-pill three-pill--active' : 'three-pill'}
            onClick={() => setStagePreset('auto')}
          >
            自动三步形变
          </button>
          <button
            type="button"
            className={stagePreset === 'vt' ? 'three-pill three-pill--active' : 'three-pill'}
            onClick={() => setStagePreset('vt')}
          >
            第一步 Vᵀ 旋转
          </button>
          <button
            type="button"
            className={stagePreset === 'sigma' ? 'three-pill three-pill--active' : 'three-pill'}
            onClick={() => setStagePreset('sigma')}
          >
            第二步 Σ 轴向伸缩
          </button>
          <button
            type="button"
            className={stagePreset === 'full' ? 'three-pill three-pill--active' : 'three-pill'}
            onClick={() => setStagePreset('full')}
          >
            终态 UΣVᵀ 椭球
          </button>
          <button
            type="button"
            className="three-pill"
            onClick={() => {
              setSigma1(2.2);
              setSigma2(1.2);
              setSigma3(0.0);
              setStagePreset('full');
            }}
          >
            一键降秩 σ₃ = 0
          </button>
        </div>
        <label className="three-slider">
          <span>
            第一奇异值 σ₁ = <strong>{fmt(sigma1, 2)}</strong>
          </span>
          <input
            type="range"
            min={0.8}
            max={2.6}
            step={0.05}
            value={sigma1}
            onChange={(e) => setSigma1(parseFloat(e.target.value))}
          />
        </label>
        <label className="three-slider">
          <span>
            第二奇异值 σ₂ = <strong>{fmt(sigma2, 2)}</strong>
          </span>
          <input
            type="range"
            min={0.25}
            max={1.9}
            step={0.05}
            value={sigma2}
            onChange={(e) => setSigma2(parseFloat(e.target.value))}
          />
        </label>
        <label className="three-slider">
          <span>
            第三奇异值 σ₃ = <strong>{fmt(sigma3, 2)}</strong>
          </span>
          <input
            type="range"
            min={0}
            max={1.4}
            step={0.04}
            value={sigma3}
            onChange={(e) => setSigma3(parseFloat(e.target.value))}
          />
        </label>
        <span className="badge badge--xs num">
          κ₂ = {fmt(condNum, 2)} · |det A| = {fmt(volScale, 2)} · {rankDeficient ? '秩亏扁平化' : '满秩可逆'}
        </span>
      </div>
    </div>
  );
}

/* ============================================================================
 * 2. acm-bfgs-steepest — 3D Ill-Conditioned Elliptic / Rosenbrock Optimization
 * ========================================================================== */
type OptLandscapeMode = 'quadratic' | 'rosenbrock';

interface OptTraceResult {
  steepest: Array<[number, number, number]>;
  bfgs: Array<[number, number, number]>;
  newton: Array<[number, number, number]>;
  steepSteps: number;
  bfgsSteps: number;
  newtonSteps: number;
}

function solveOptTrajectories(mode: OptLandscapeMode, kappa: number): OptTraceResult {
  const evalF = (x: number, y: number): number =>
    mode === 'quadratic'
      ? 0.5 * (x * x + kappa * y * y)
      : (1 - x) * (1 - x) + kappa * (y - x * x) * (y - x * x);

  const evalG = (x: number, y: number): [number, number] =>
    mode === 'quadratic'
      ? [x, kappa * y]
      : [-2 * (1 - x) - 4 * kappa * x * (y - x * x), 2 * kappa * (y - x * x)];

  const evalH = (x: number, y: number): [number, number, number, number] =>
    mode === 'quadratic'
      ? [1, 0, 0, kappa]
      : [2 - 4 * kappa * y + 12 * kappa * x * x, -4 * kappa * x, -4 * kappa * x, 2 * kappa];

  const start: [number, number] = mode === 'quadratic' ? [2.05, 0.72] : [-1.22, 1.38];
  const tol = 1e-4;

  // Backtracking / golden line search helper
  const lineSearch = (
    x: number,
    y: number,
    px: number,
    py: number,
    gx: number,
    gy: number,
    exact: boolean,
  ): number => {
    const f0 = evalF(x, y);
    const dirDeriv = gx * px + gy * py;
    if (dirDeriv >= 0) return 0;

    if (mode === 'quadratic') {
      const denom = px * px + kappa * py * py;
      return denom > 1e-12 ? -dirDeriv / denom : 1;
    }

    if (exact) {
      // Bracket and golden-section minimization along p for genuine Cauchy steepest-descent zig-zag
      let a = 0;
      let step = 0.015 / Math.max(0.5, Math.hypot(px, py));
      let b = step;
      let fb = evalF(x + b * px, y + b * py);
      let prev = f0;
      for (let k = 0; k < 28 && fb < prev; k++) {
        prev = fb;
        step *= 1.65;
        b = step;
        fb = evalF(x + b * px, y + b * py);
        if (b > 2.5) break;
      }
      const phi = (Math.sqrt(5) - 1) / 2;
      let c = b - phi * (b - a);
      let d = a + phi * (b - a);
      let fc = evalF(x + c * px, y + c * py);
      let fd = evalF(x + d * px, y + d * py);
      for (let k = 0; k < 24; k++) {
        if (fc < fd) {
          b = d;
          d = c;
          fd = fc;
          c = b - phi * (b - a);
          fc = evalF(x + c * px, y + c * py);
        } else {
          a = c;
          c = d;
          fc = fd;
          d = a + phi * (b - a);
          fd = evalF(x + d * px, y + d * py);
        }
      }
      return 0.5 * (a + b);
    }

    let alpha = 1.0;
    for (let k = 0; k < 28; k++) {
      const fn = evalF(x + alpha * px, y + alpha * py);
      if (fn <= f0 + 1e-4 * alpha * dirDeriv) return alpha;
      alpha *= 0.5;
    }
    return alpha;
  };

  // 1. Steepest Descent
  const steepest: Array<[number, number, number]> = [[start[0], start[1], evalF(start[0], start[1])]];
  let [sx, sy] = start;
  let steepSteps = 0;
  for (let iter = 0; iter < 55; iter++) {
    const [gx, gy] = evalG(sx, sy);
    if (Math.hypot(gx, gy) < tol) break;
    const alpha = lineSearch(sx, sy, -gx, -gy, gx, gy, true);
    if (alpha <= 1e-12) break;
    sx -= alpha * gx;
    sy -= alpha * gy;
    steepSteps += 1;
    steepest.push([sx, sy, evalF(sx, sy)]);
  }

  // 2. BFGS Quasi-Newton (inverse Hessian H initialized to I)
  const bfgs: Array<[number, number, number]> = [[start[0], start[1], evalF(start[0], start[1])]];
  let [bx, by] = start;
  let h00 = 1;
  let h01 = 0;
  let h11 = 1;
  let bfgsSteps = 0;
  for (let iter = 0; iter < 40; iter++) {
    const [gx, gy] = evalG(bx, by);
    if (Math.hypot(gx, gy) < tol) break;
    let px = -(h00 * gx + h01 * gy);
    let py = -(h01 * gx + h11 * gy);
    if (px * gx + py * gy >= 0) {
      h00 = 1;
      h01 = 0;
      h11 = 1;
      px = -gx;
      py = -gy;
    }
    const alpha = lineSearch(bx, by, px, py, gx, gy, false);
    const dx = alpha * px;
    const dy = alpha * py;
    bx += dx;
    by += dy;
    bfgsSteps += 1;
    bfgs.push([bx, by, evalF(bx, by)]);

    const [gx2, gy2] = evalG(bx, by);
    const yx = gx2 - gx;
    const yy = gy2 - gy;
    const ys = dx * yx + dy * yy;
    if (ys > 1e-11) {
      const rho = 1 / ys;
      const hyx = h00 * yx + h01 * yy;
      const hyy = h01 * yx + h11 * yy;
      const yHy = yx * hyx + yy * hyy;
      const coeff = rho * (1 + rho * yHy);
      h00 = h00 - rho * (dx * hyx + hyx * dx) + coeff * dx * dx;
      h01 = h01 - rho * (dx * hyy + hyx * dy) + coeff * dx * dy;
      h11 = h11 - rho * (dy * hyy + hyy * dy) + coeff * dy * dy;
    }
  }

  // 3. Exact Newton (with minimal positive-definite diagonal safeguard on nonconvex Rosenbrock saddle)
  const newton: Array<[number, number, number]> = [[start[0], start[1], evalF(start[0], start[1])]];
  let [nx, ny] = start;
  let newtonSteps = 0;
  for (let iter = 0; iter < 24; iter++) {
    const [gx, gy] = evalG(nx, ny);
    if (Math.hypot(gx, gy) < tol) break;
    const [a, b, c, d] = evalH(nx, ny);
    // Ensure positive definite 2x2 Hessian via minimal shift if needed
    const tr = a + d;
    const disc = Math.sqrt(Math.max(0, (a - d) * (a - d) + 4 * b * c));
    const lamMin = 0.5 * (tr - disc);
    const shift = lamMin <= 1e-3 ? 1e-2 - lamMin : 0;
    const aa = a + shift;
    const dd = d + shift;
    const detS = aa * dd - b * c;
    const px = -(dd * gx - b * gy) / detS;
    const py = -(-c * gx + aa * gy) / detS;
    const alpha = lineSearch(nx, ny, px, py, gx, gy, false);
    nx += alpha * px;
    ny += alpha * py;
    newtonSteps += 1;
    newton.push([nx, ny, evalF(nx, ny)]);
  }

  return { steepest, bfgs, newton, steepSteps, bfgsSteps, newtonSteps };
}

function OptimizationLandscape3DScene() {
  const [mode, setMode] = useState<OptLandscapeMode>('quadratic');
  const [kappa, setKappa] = useState(14);

  const trace = useMemo(() => solveOptTrajectories(mode, kappa), [mode, kappa]);

  const buildScene = useCallback(
    (THREE: ThreeModule, scene: ThreeNS.Scene) => {
      const isQuad = mode === 'quadratic';
      const xMin = isQuad ? -2.35 : -1.65;
      const xMax = isQuad ? 2.35 : 1.75;
      const yMin = isQuad ? -1.4 : -0.45;
      const yMax = isQuad ? 1.4 : 2.35;
      const fScaleMax = isQuad ? 0.5 * (2.35 * 2.35 + kappa * 1.4 * 1.4) : 7.0 + kappa * 2.8;

      const evalF = (x: number, y: number): number =>
        isQuad
          ? 0.5 * (x * x + kappa * y * y)
          : (1 - x) * (1 - x) + kappa * (y - x * x) * (y - x * x);

      // Map math (x, y, f) to Three.js world (wx, wy, wz)
      const toWorld = (mx: number, my: number, mf: number, lift = 0): ThreeNS.Vector3 => {
        const wx = ((mx - (xMin + xMax) * 0.5) / ((xMax - xMin) * 0.5)) * 2.25;
        const wz = ((my - (yMin + yMax) * 0.5) / ((yMax - yMin) * 0.5)) * 1.95;
        const hNorm = Math.log(1 + 0.65 * Math.max(0, mf)) / Math.log(1 + 0.65 * fScaleMax);
        const wy = clamp(hNorm, 0, 1.15) * 1.95 + lift;
        return new THREE.Vector3(wx, wy, wz);
      };

      // Colored 3D objective terrain
      const surfGeo = buildParametricSurface(THREE, 68, 68, (u, v) => {
        const mx = xMin + u * (xMax - xMin);
        const my = yMin + v * (yMax - yMin);
        const mf = evalF(mx, my);
        const p = toWorld(mx, my, mf, 0);
        const colorT = clamp(p.y / 1.95, 0, 1);
        const [r, g, b] = viridisRgb01(0.06 + 0.9 * colorT);
        return { x: p.x, y: p.y, z: p.z, r, g, b };
      });
      scene.add(
        new THREE.Mesh(
          surfGeo,
          new THREE.MeshPhongMaterial({
            vertexColors: true,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.84,
            shininess: 48,
          }),
        ),
      );
      scene.add(
        new THREE.Mesh(
          surfGeo,
          new THREE.MeshBasicMaterial({
            color: 0x0f172a,
            wireframe: true,
            transparent: true,
            opacity: 0.11,
          }),
        ),
      );

      // Subtle base contour reference floor
      const basePlane = new THREE.Mesh(
        new THREE.PlaneGeometry(4.6, 4.0),
        new THREE.MeshBasicMaterial({
          color: 0x162033,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.48,
        }),
      );
      basePlane.rotation.x = -Math.PI / 2;
      basePlane.position.y = -0.22;
      scene.add(basePlane);

      addCoordinateAxes3D(THREE, scene, 2.55, ['x', 'f(x,y)', 'y'], true);

      // Minimum beacon x*
      const minMath: [number, number] = isQuad ? [0, 0] : [1, 1];
      const minWorld = toWorld(minMath[0], minMath[1], 0, 0.05);
      const minMarker = new THREE.Mesh(
        new THREE.SphereGeometry(0.095, 20, 20),
        new THREE.MeshBasicMaterial({ color: 0xffffff }),
      );
      minMarker.position.copy(minWorld);
      scene.add(minMarker);
      const minRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.18, 0.018, 10, 48),
        new THREE.MeshBasicMaterial({ color: 0x52e08e }),
      );
      minRing.rotation.x = Math.PI / 2;
      minRing.position.set(minWorld.x, minWorld.y + 0.02, minWorld.z);
      scene.add(minRing);
      const minLbl = makeSpriteLabel(THREE, isQuad ? '极小点 x*=(0,0)' : '极小点 x*=(1,1)', '#7CE6B0', 0.38);
      minLbl.position.set(minWorld.x, minWorld.y + 0.42, minWorld.z);
      scene.add(minLbl);

      // Convert trajectories to lifted 3D surface points + floor shadows
      const makeTracePts = (arr: Array<[number, number, number]>, lift: number) =>
        arr.map(([x, y, f]) => toWorld(x, y, f, lift));

      const steepPts = makeTracePts(trace.steepest, 0.05);
      const bfgsPts = makeTracePts(trace.bfgs, 0.085);
      const newtonPts = makeTracePts(trace.newton, 0.12);

      const addTraceVisual = (
        pts: ThreeNS.Vector3[],
        colorHex: number,
        emissiveHex: number,
        radius: number,
      ): ThreeNS.Mesh => {
        const ribbon = buildTrajectoryRibbon(THREE, pts, radius, colorHex, emissiveHex);
        if (ribbon) scene.add(ribbon);

        // Floor shadow projection
        const shadowPts = pts.map((p) => new THREE.Vector3(p.x, -0.2, p.z));
        if (shadowPts.length >= 2) {
          const shGeo = new THREE.BufferGeometry().setFromPoints(shadowPts);
          scene.add(
            new THREE.Line(
              shGeo,
              new THREE.LineBasicMaterial({ color: colorHex, transparent: true, opacity: 0.52 }),
            ),
          );
        }

        const dot = new THREE.Mesh(
          new THREE.SphereGeometry(0.085, 18, 18),
          new THREE.MeshBasicMaterial({ color: colorHex }),
        );
        if (pts.length > 0) dot.position.copy(pts[0]);
        scene.add(dot);
        return dot;
      };

      const steepDot = addTraceVisual(steepPts, 0xff5e5b, 0xb81f1c, 0.025);
      const bfgsDot = addTraceVisual(bfgsPts, 0xf6c445, 0xa87a08, 0.029);
      const newtonDot = addTraceVisual(newtonPts, 0x4ee69d, 0x0f8a52, 0.032);

      if (steepPts.length > 0) {
        const startLbl = makeSpriteLabel(THREE, '起点 x₀', '#E8EDF5', 0.36);
        startLbl.position.copy(steepPts[0]).add(new THREE.Vector3(0, 0.32, 0));
        scene.add(startLbl);
      }

      const maxPathLen = Math.max(steepPts.length - 1, bfgsPts.length - 1, newtonPts.length - 1, 4);
      const scratch = new THREE.Vector3();

      return {
        onFrame: (elapsed: number) => {
          const loopSteps = maxPathLen + 6;
          const cursor = (elapsed * 4.4) % loopSteps;
          samplePolyline(steepPts, cursor, scratch);
          steepDot.position.copy(scratch);
          samplePolyline(bfgsPts, cursor, scratch);
          bfgsDot.position.copy(scratch);
          samplePolyline(newtonPts, cursor, scratch);
          newtonDot.position.copy(scratch);
          const pulse = 1 + 0.16 * Math.sin(elapsed * 4.2);
          minRing.scale.set(pulse, pulse, 1);
        },
      };
    },
    [mode, kappa, trace],
  );

  return (
    <div className="three-lab-block">
      <ThreeViewport
        buildScene={buildScene}
        rebuildKey={`opt-${mode}-${kappa}`}
        height={365}
        cameraPos={[4.2, 3.15, 4.1]}
        backdrop="space"
        badge={`3D ${mode === 'quadratic' ? '病态椭圆谷' : 'Rosenbrock 香蕉谷'} · κ = ${kappa} · 红最速 / 金 BFGS / 绿牛顿`}
        ariaLabel="三维病态椭圆谷与 Rosenbrock 曲面上的最速下降、BFGS 与牛顿法实时迭代轨迹"
      />
      <div className="three-lab-controls">
        <div className="three-pill-row">
          <button
            type="button"
            className={mode === 'quadratic' ? 'three-pill three-pill--active' : 'three-pill'}
            onClick={() => setMode('quadratic')}
          >
            病态二次椭圆谷
          </button>
          <button
            type="button"
            className={mode === 'rosenbrock' ? 'three-pill three-pill--active' : 'three-pill'}
            onClick={() => setMode('rosenbrock')}
          >
            Rosenbrock 弯曲峡谷
          </button>
        </div>
        <label className="three-slider">
          <span>
            条件数 / 峡谷刚度 κ = <strong>{kappa}</strong>
          </span>
          <input
            type="range"
            min={2}
            max={35}
            step={1}
            value={kappa}
            onChange={(e) => setKappa(parseInt(e.target.value, 10))}
          />
        </label>
        <span className="badge badge--xs num">
          红最速 {trace.steepSteps} 步 · 金 BFGS {trace.bfgsSteps} 步 · 绿牛顿 {trace.newtonSteps} 步
        </span>
      </div>
    </div>
  );
}

/* ============================================================================
 * 3. acm-kkt-cvx — 3D Convex Paraboloid, Active Constraint Wall & KKT Cone
 * ========================================================================== */
type KktConstraintMode = 'linear' | 'quadratic';

interface KktSolution {
  xStar: number;
  yStar: number;
  fStar: number;
  lambda: number;
  active: boolean;
  gradF: [number, number];
  gradG: [number, number];
  radius: number;
}

function solveKkt3D(mode: KktConstraintMode, c: number): KktSolution {
  // Objective: f(x, y) = 0.5 * (0.9 * (x - 1.15)^2 + 1.5 * (y - 0.85)^2)
  const h1 = 0.9;
  const h2 = 1.5;
  const xu = 1.15;
  const yu = 0.85;

  const evalF = (x: number, y: number) => 0.5 * (h1 * (x - xu) ** 2 + h2 * (y - yu) ** 2);

  if (mode === 'linear') {
    // Constraint: g(x, y) = 0.8 x + 0.6 y <= c
    const ax = 0.8;
    const ay = 0.6;
    const gUnc = ax * xu + ay * yu;
    if (gUnc <= c + 1e-9) {
      return {
        xStar: xu,
        yStar: yu,
        fStar: 0,
        lambda: 0,
        active: false,
        gradF: [0, 0],
        gradG: [ax, ay],
        radius: 0,
      };
    }
    const denom = (ax * ax) / h1 + (ay * ay) / h2;
    const lambda = (gUnc - c) / denom;
    const xStar = xu - (lambda * ax) / h1;
    const yStar = yu - (lambda * ay) / h2;
    return {
      xStar,
      yStar,
      fStar: evalF(xStar, yStar),
      lambda,
      active: true,
      gradF: [h1 * (xStar - xu), h2 * (yStar - yu)],
      gradG: [ax, ay],
      radius: 0,
    };
  }

  // Quadratic disk constraint: 0.5*((x - cx)^2 + (y - cy)^2 - R^2) <= 0
  const cx = -0.35;
  const cy = -0.25;
  const radius = clamp(1.15 + 0.58 * c, 0.45, 2.45);
  const dxUnc = xu - cx;
  const dyUnc = yu - cy;
  const distUnc = Math.hypot(dxUnc, dyUnc);
  if (distUnc <= radius + 1e-9) {
    return {
      xStar: xu,
      yStar: yu,
      fStar: 0,
      lambda: 0,
      active: false,
      gradF: [0, 0],
      gradG: [dxUnc, dyUnc],
      radius,
    };
  }

  // Bisect strictly decreasing secular function ||(H + lam I)^{-1} H (x_unc - c)||^2 = R^2
  let lo = 0;
  let hi = 40;
  for (let i = 0; i < 56; i++) {
    const mid = 0.5 * (lo + hi);
    const rx = (h1 * dxUnc) / (h1 + mid);
    const ry = (h2 * dyUnc) / (h2 + mid);
    if (rx * rx + ry * ry > radius * radius) {
      lo = mid;
    } else {
      hi = mid;
    }
  }
  const lambda = 0.5 * (lo + hi);
  const xStar = cx + (h1 * dxUnc) / (h1 + lambda);
  const yStar = cy + (h2 * dyUnc) / (h2 + lambda);
  return {
    xStar,
    yStar,
    fStar: evalF(xStar, yStar),
    lambda,
    active: true,
    gradF: [h1 * (xStar - xu), h2 * (yStar - yu)],
    gradG: [xStar - cx, yStar - cy],
    radius,
  };
}

function KktConvex3DScene() {
  const [mode, setMode] = useState<KktConstraintMode>('linear');
  const [constraintC, setConstraintC] = useState(0.45);

  const sol = useMemo(() => solveKkt3D(mode, constraintC), [mode, constraintC]);

  const buildScene = useCallback(
    (THREE: ThreeModule, scene: ThreeNS.Scene) => {
      const h1 = 0.9;
      const h2 = 1.5;
      const xu = 1.15;
      const yu = 0.85;
      const cx = -0.35;
      const cy = -0.25;
      const ax = 0.8;
      const ay = 0.6;
      const zScale = 0.42;

      const evalF = (x: number, y: number) => 0.5 * (h1 * (x - xu) ** 2 + h2 * (y - yu) ** 2);
      const isFeasible = (x: number, y: number) =>
        mode === 'linear'
          ? ax * x + ay * y <= constraintC + 1e-6
          : (x - cx) ** 2 + (y - cy) ** 2 <= sol.radius * sol.radius + 1e-6;

      // Convex elliptic paraboloid z = f(x, y) over [-2.1, 2.2]^2
      const surfGeo = buildParametricSurface(THREE, 68, 68, (u, v) => {
        const mx = -2.0 + u * 4.2;
        const my = -2.0 + v * 4.0;
        const mf = Math.min(6.2, evalF(mx, my));
        const wy = mf * zScale;
        const tCol = clamp(mf / 5.0, 0, 1);
        const [vr, vg, vb] = viridisRgb01(0.1 + 0.85 * tCol);
        if (isFeasible(mx, my)) {
          return { x: mx, y: wy, z: my, r: vr, g: vg, b: vb };
        }
        // Dim infeasible cut-off zone into muted slate-crimson
        return {
          x: mx,
          y: wy,
          z: my,
          r: vr * 0.42 + 0.22,
          g: vg * 0.3 + 0.08,
          b: vb * 0.35 + 0.12,
        };
      });
      scene.add(
        new THREE.Mesh(
          surfGeo,
          new THREE.MeshPhongMaterial({
            vertexColors: true,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.82,
            shininess: 60,
          }),
        ),
      );
      scene.add(
        new THREE.Mesh(
          surfGeo,
          new THREE.MeshBasicMaterial({
            color: 0x0b1220,
            wireframe: true,
            transparent: true,
            opacity: 0.1,
          }),
        ),
      );

      addCoordinateAxes3D(THREE, scene, 2.55, ['x₁', 'f(x)', 'x₂'], true);

      // Constraint wall + glowing intersection curve with the paraboloid
      const wallHeight = 2.65;
      const wallMat = new THREE.MeshPhongMaterial({
        color: 0xf4b942,
        emissive: 0x4f3506,
        transparent: true,
        opacity: 0.24,
        side: THREE.DoubleSide,
        depthWrite: false,
      });

      const slicePts: ThreeNS.Vector3[] = [];
      if (mode === 'linear') {
        // Line ax*x + ay*y = c; base point p0 = c*(ax, ay), tangent t = (-ay, ax)
        const p0x = constraintC * ax;
        const p0y = constraintC * ay;
        const wall = new THREE.Mesh(new THREE.PlaneGeometry(4.8, wallHeight), wallMat);
        wall.position.set(p0x, wallHeight * 0.5, p0y);
        // Plane normal starts along +Z; rotate so normal aligns with (ax, 0, ay)
        const angle = Math.atan2(ax, ay);
        wall.rotation.y = angle;
        scene.add(wall);

        for (let i = 0; i <= 80; i++) {
          const s = -2.35 + (i / 80) * 4.7;
          const mx = p0x - ay * s;
          const my = p0y + ax * s;
          if (mx >= -2.02 && mx <= 2.22 && my >= -2.02 && my <= 2.02) {
            const mf = Math.min(6.2, evalF(mx, my));
            slicePts.push(new THREE.Vector3(mx, mf * zScale + 0.03, my));
          }
        }
      } else {
        const cyl = new THREE.Mesh(
          new THREE.CylinderGeometry(sol.radius, sol.radius, wallHeight, 64, 1, true),
          wallMat,
        );
        cyl.position.set(cx, wallHeight * 0.5, cy);
        scene.add(cyl);

        const baseCircle = new THREE.Mesh(
          new THREE.TorusGeometry(sol.radius, 0.015, 8, 96),
          new THREE.MeshBasicMaterial({ color: 0xf4b942 }),
        );
        baseCircle.rotation.x = Math.PI / 2;
        baseCircle.position.set(cx, 0.02, cy);
        scene.add(baseCircle);

        for (let i = 0; i <= 96; i++) {
          const th = (i / 96) * Math.PI * 2;
          const mx = cx + sol.radius * Math.cos(th);
          const my = cy + sol.radius * Math.sin(th);
          if (mx >= -2.02 && mx <= 2.22 && my >= -2.02 && my <= 2.02) {
            const mf = Math.min(6.2, evalF(mx, my));
            slicePts.push(new THREE.Vector3(mx, mf * zScale + 0.03, my));
          }
        }
      }

      const sliceRibbon = buildTrajectoryRibbon(THREE, slicePts, 0.026, 0xffd166, 0xa87408);
      if (sliceRibbon) scene.add(sliceRibbon);

      // Unconstrained minimum marker
      const uncMarker = new THREE.Mesh(
        new THREE.SphereGeometry(0.085, 18, 18),
        new THREE.MeshBasicMaterial({ color: 0x6ec5ff, transparent: true, opacity: 0.78 }),
      );
      uncMarker.position.set(xu, 0.05, yu);
      scene.add(uncMarker);
      const uncLbl = makeSpriteLabel(THREE, '无约束极小点', '#9AD0FF', 0.34);
      uncLbl.position.set(xu + 0.15, 0.44, yu);
      scene.add(uncLbl);

      // Constrained KKT optimum marker x*
      const starY = sol.fStar * zScale + 0.05;
      const starPos = new THREE.Vector3(sol.xStar, starY, sol.yStar);
      const starMesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 22, 22),
        new THREE.MeshBasicMaterial({ color: 0x52e08e }),
      );
      starMesh.position.copy(starPos);
      scene.add(starMesh);

      const starHalo = new THREE.Mesh(
        new THREE.TorusGeometry(0.2, 0.02, 10, 48),
        new THREE.MeshBasicMaterial({ color: 0x52e08e }),
      );
      starHalo.rotation.x = Math.PI / 2;
      starHalo.position.copy(starPos);
      scene.add(starHalo);

      const starLbl = makeSpriteLabel(THREE, '最优解 x*', '#7CE6B0', 0.4);
      starLbl.position.set(sol.xStar, starY + 0.45, sol.yStar);
      scene.add(starLbl);

      // KKT vectors: -grad f(x*) and lambda * grad g(x*) aligning collinearly in the normal cone
      if (sol.active) {
        const negGradF = new THREE.Vector3(-sol.gradF[0], 0, -sol.gradF[1]);
        const lamGradG = new THREE.Vector3(sol.lambda * sol.gradG[0], 0, sol.lambda * sol.gradG[1]);
        const vecLen = clamp(negGradF.length() * 0.78, 0.42, 1.85);
        const dir = negGradF.clone().normalize();

        // Emerald arrow for -grad f(x*)
        const arrowNegF = new THREE.ArrowHelper(dir, starPos.clone(), vecLen, 0x52e08e, 0.2, 0.1);
        scene.add(arrowNegF);

        // Gold arrow for lambda * grad g(x*) offset slightly above to show exact collinear match
        const gStart = starPos.clone().add(new THREE.Vector3(0, 0.07, 0));
        const gDir = lamGradG.clone().normalize();
        const arrowLamG = new THREE.ArrowHelper(gDir, gStart, vecLen, 0xffc857, 0.2, 0.1);
        scene.add(arrowLamG);

        // Faint normal-cone half-ray extending outward along grad g(x*)
        const coneEnd = starPos.clone().add(gDir.clone().multiplyScalar(vecLen + 0.75));
        const coneGeo = new THREE.BufferGeometry().setFromPoints([starPos.clone(), coneEnd]);
        scene.add(
          new THREE.Line(
            coneGeo,
            new THREE.LineBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.45 }),
          ),
        );

        const kktLbl = makeSpriteLabel(THREE, '-∇f(x*) = λ∇g(x*)', '#FFD166', 0.4);
        kktLbl.position.copy(starPos).add(dir.clone().multiplyScalar(vecLen + 0.35)).add(new THREE.Vector3(0, 0.24, 0));
        scene.add(kktLbl);
      }

      return {
        onFrame: (elapsed: number) => {
          const s = 1 + 0.18 * Math.sin(elapsed * 3.8);
          starHalo.scale.set(s, s, 1);
        },
      };
    },
    [mode, constraintC, sol],
  );

  return (
    <div className="three-lab-block">
      <ThreeViewport
        buildScene={buildScene}
        rebuildKey={`kkt-${mode}-${constraintC.toFixed(2)}`}
        height={365}
        cameraPos={[4.3, 3.1, 4.1]}
        backdrop="space"
        badge={`3D 凸优化 KKT 法锥 · λ* = ${fmt(sol.lambda, 2)} · ${sol.active ? '活跃约束共线' : '内部松弛最优'}`}
        ariaLabel="三维凸抛物面被约束壁面切割并展示 KKT 梯度共线与互补松弛的实时模型"
      />
      <div className="three-lab-controls">
        <div className="three-pill-row">
          <button
            type="button"
            className={mode === 'linear' ? 'three-pill three-pill--active' : 'three-pill'}
            onClick={() => setMode('linear')}
          >
            线性半空间约束壁
          </button>
          <button
            type="button"
            className={mode === 'quadratic' ? 'three-pill three-pill--active' : 'three-pill'}
            onClick={() => setMode('quadratic')}
          >
            二次圆盘柱面约束
          </button>
          <button
            type="button"
            className="three-pill"
            onClick={() => setConstraintC(1.75)}
          >
            松弛内部解 λ = 0
          </button>
          <button
            type="button"
            className="three-pill"
            onClick={() => setConstraintC(0.25)}
          >
            收紧激活 λ &gt; 0
          </button>
        </div>
        <label className="three-slider">
          <span>
            约束松紧参数 c = <strong>{fmt(constraintC, 2)}</strong>
          </span>
          <input
            type="range"
            min={-1.1}
            max={2.1}
            step={0.05}
            value={constraintC}
            onChange={(e) => setConstraintC(parseFloat(e.target.value))}
          />
        </label>
        <span className="badge badge--xs num">
          x* = ({fmt(sol.xStar, 2)}, {fmt(sol.yStar, 2)}) · f* = {fmt(sol.fStar, 2)} · λ* = {fmt(sol.lambda, 2)}
        </span>
      </div>
    </div>
  );
}

/* ============================================================================
 * 4. acm-cfl-pde — 3D PDE Space-Time Evolution Sheet u(x, t): Stable vs Blowup
 * ========================================================================== */
type PdeScheme = 'heat-ftcs' | 'adv-upwind' | 'adv-ftcs';

interface PdeGridResult {
  nx: number;
  nt: number;
  grid: Float32Array; // [n * (nx + 1) + j]
  maxAbs: number;
  ampFactor: number;
  isStable: boolean;
}

function solvePdeSpaceTime(scheme: PdeScheme, param: number): PdeGridResult {
  const nx = 44;
  const nt = 34;
  const stride = nx + 1;
  const grid = new Float32Array((nt + 1) * stride);

  // Initial profile + subtle Nyquist (-1)^j rounding seed to reveal real sawtooth amplification
  for (let j = 0; j <= nx; j++) {
    const x = j / nx;
    const seed = 0.004 * (j % 2 === 0 ? 1 : -1);
    if (scheme === 'heat-ftcs') {
      const dHeat = (x - 0.5) / 0.11;
      const base = Math.sin(Math.PI * x) + 0.35 * Math.exp(-(dHeat * dHeat));
      grid[j] = j === 0 || j === nx ? 0 : base + seed;
    } else {
      const dAdv = (x - 0.28) / 0.095;
      grid[j] = Math.exp(-(dAdv * dAdv)) + seed;
    }
  }

  let maxAbs = 0;
  for (let j = 0; j <= nx; j++) {
    maxAbs = Math.max(maxAbs, Math.abs(grid[j]));
  }

  for (let n = 0; n < nt; n++) {
    const prevOff = n * stride;
    const nextOff = (n + 1) * stride;
    if (scheme === 'heat-ftcs') {
      grid[nextOff] = 0;
      grid[nextOff + nx] = 0;
      for (let j = 1; j < nx; j++) {
        const uVal =
          grid[prevOff + j] +
          param * (grid[prevOff + j + 1] - 2 * grid[prevOff + j] + grid[prevOff + j - 1]);
        // Cap numerical float overflow while recording true surge magnitude
        grid[nextOff + j] = clamp(uVal, -80, 80);
        maxAbs = Math.max(maxAbs, Math.abs(uVal));
      }
    } else if (scheme === 'adv-upwind') {
      for (let j = 0; j < nx; j++) {
        const jm = (j - 1 + nx) % nx;
        const uVal = grid[prevOff + j] - param * (grid[prevOff + j] - grid[prevOff + jm]);
        grid[nextOff + j] = clamp(uVal, -80, 80);
        maxAbs = Math.max(maxAbs, Math.abs(uVal));
      }
      grid[nextOff + nx] = grid[nextOff];
    } else {
      // Advection FTCS: unconditionally unstable
      for (let j = 0; j < nx; j++) {
        const jm = (j - 1 + nx) % nx;
        const jp = (j + 1) % nx;
        const uVal = grid[prevOff + j] - 0.5 * param * (grid[prevOff + jp] - grid[prevOff + jm]);
        grid[nextOff + j] = clamp(uVal, -80, 80);
        maxAbs = Math.max(maxAbs, Math.abs(uVal));
      }
      grid[nextOff + nx] = grid[nextOff];
    }
  }

  const ampFactor =
    scheme === 'heat-ftcs'
      ? Math.max(1, Math.abs(1 - 4 * param))
      : scheme === 'adv-upwind'
        ? Math.max(1, Math.abs(1 - 2 * param))
        : Math.sqrt(1 + param * param);

  const isStable =
    scheme === 'heat-ftcs'
      ? param <= 0.5 + 1e-9
      : scheme === 'adv-upwind'
        ? param <= 1.0 + 1e-9
        : false;

  return { nx, nt, grid, maxAbs, ampFactor, isStable };
}

function PdeSpaceTime3DScene() {
  const [scheme, setScheme] = useState<PdeScheme>('heat-ftcs');
  const [param, setParam] = useState(0.54);

  const pde = useMemo(() => solvePdeSpaceTime(scheme, param), [scheme, param]);

  const handleSchemeChange = (next: PdeScheme) => {
    setScheme(next);
    if (next === 'heat-ftcs') setParam(0.54);
    else if (next === 'adv-upwind') setParam(0.8);
    else setParam(0.55);
  };

  const buildScene = useCallback(
    (THREE: ThreeModule, scene: ThreeNS.Scene) => {
      const { nx, nt, grid } = pde;
      const stride = nx + 1;
      const xSpan = 4.4;
      const tSpan = 4.0;
      const uScale = 1.25;
      const clampRender = (val: number) => clamp(val, -2.2, 2.2) * uScale;

      // Exact vertex-colored (x, t, u_j^n) finite-difference solution sheet
      const surfGeo = buildParametricSurface(THREE, nt, nx, (u, v) => {
        const nIdx = Math.round(u * nt);
        const jIdx = Math.round(v * nx);
        const val = grid[nIdx * stride + jIdx];
        const wx = (jIdx / nx - 0.5) * xSpan;
        const wz = (nIdx / nt - 0.5) * tSpan;
        const wy = clampRender(val);

        let r: number;
        let g: number;
        let b: number;
        if (val > 1.45 || val < -0.18) {
          // Highlight sawtooth instability eruptions in luminous crimson-coral
          const intensity = clamp(Math.abs(val) / 2.2, 0.35, 1);
          r = 0.96;
          g = 0.24 + 0.22 * (1 - intensity);
          b = 0.28 + 0.14 * (1 - intensity);
        } else {
          [r, g, b] = viridisRgb01(clamp(val / 1.35, 0, 1));
        }
        return { x: wx, y: wy, z: wz, r, g, b };
      });

      scene.add(
        new THREE.Mesh(
          surfGeo,
          new THREE.MeshPhongMaterial({
            vertexColors: true,
            side: THREE.DoubleSide,
            shininess: 45,
          }),
        ),
      );
      scene.add(
        new THREE.Mesh(
          surfGeo,
          new THREE.MeshBasicMaterial({
            color: 0x0b1220,
            wireframe: true,
            transparent: true,
            opacity: 0.19,
          }),
        ),
      );

      // Reference zero plane
      const zeroPlane = new THREE.Mesh(
        new THREE.PlaneGeometry(xSpan, tSpan),
        new THREE.MeshBasicMaterial({
          color: 0x1b273d,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.36,
        }),
      );
      zeroPlane.rotation.x = -Math.PI / 2;
      zeroPlane.position.y = -0.02;
      scene.add(zeroPlane);

      addCoordinateAxes3D(THREE, scene, 2.55, ['空间 x', '解 u(x,t)', '时间 t'], true);

      // Live animated time-slice profile gliding along the space-time sheet
      const slicePositions = new Float32Array((nx + 1) * 3);
      const sliceGeo = new THREE.BufferGeometry();
      sliceGeo.setAttribute('position', new THREE.BufferAttribute(slicePositions, 3));
      const sliceLine = new THREE.Line(
        sliceGeo,
        new THREE.LineBasicMaterial({ color: 0xfff3b0 }),
      );
      scene.add(sliceLine);

      const updateSlice = (tFrac: number) => {
        const fIdx = clamp(tFrac, 0, 1) * nt;
        const n0 = Math.min(nt - 1, Math.floor(fIdx));
        const n1 = n0 + 1;
        const alpha = fIdx - n0;
        const wz = (fIdx / nt - 0.5) * tSpan;
        const posAttr = sliceGeo.getAttribute('position') as ThreeNS.BufferAttribute;
        for (let j = 0; j <= nx; j++) {
          const val = grid[n0 * stride + j] * (1 - alpha) + grid[n1 * stride + j] * alpha;
          const wx = (j / nx - 0.5) * xSpan;
          posAttr.setXYZ(j, wx, clampRender(val) + 0.04, wz);
        }
        posAttr.needsUpdate = true;
      };
      updateSlice(0.5);

      return {
        onFrame: (elapsed: number) => {
          updateSlice((elapsed * 0.22) % 1);
        },
      };
    },
    [pde],
  );

  const paramLabel =
    scheme === 'heat-ftcs'
      ? `网格比 r = αΔt/Δx²`
      : `Courant 数 ν = aΔt/Δx`;
  const minSlider = scheme === 'heat-ftcs' ? 0.15 : 0.2;
  const maxSlider = scheme === 'heat-ftcs' ? 0.68 : 1.32;
  const stepSlider = scheme === 'heat-ftcs' ? 0.01 : 0.02;

  return (
    <div className="three-lab-block">
      <ThreeViewport
        buildScene={buildScene}
        rebuildKey={`pde-${scheme}-${param.toFixed(3)}`}
        height={365}
        cameraPos={[4.3, 3.1, 4.35]}
        backdrop="space"
        badge={`3D 时空演化曲面 u(x,t) · |g|ₘₐₓ = ${fmt(pde.ampFactor, 2)} · ${pde.isStable ? '数值稳定' : '高频锯齿发散'}`}
        ariaLabel="三维偏微分方程有限差分时空演化曲面与 CFL 锯齿发散模型"
      />
      <div className="three-lab-controls">
        <div className="three-pill-row">
          <button
            type="button"
            className={scheme === 'heat-ftcs' ? 'three-pill three-pill--active' : 'three-pill'}
            onClick={() => handleSchemeChange('heat-ftcs')}
          >
            热方程 FTCS
          </button>
          <button
            type="button"
            className={scheme === 'adv-upwind' ? 'three-pill three-pill--active' : 'three-pill'}
            onClick={() => handleSchemeChange('adv-upwind')}
          >
            平流迎风格式
          </button>
          <button
            type="button"
            className={scheme === 'adv-ftcs' ? 'three-pill three-pill--active' : 'three-pill'}
            onClick={() => handleSchemeChange('adv-ftcs')}
          >
            平流中心 FTCS
          </button>
          <button
            type="button"
            className="three-pill"
            onClick={() => setParam(scheme === 'heat-ftcs' ? 0.36 : 0.72)}
          >
            设为典型值
          </button>
          <button
            type="button"
            className="three-pill"
            onClick={() => setParam(scheme === 'heat-ftcs' ? 0.56 : 1.16)}
          >
            设为越界爆破
          </button>
        </div>
        <label className="three-slider">
          <span>
            {paramLabel} = <strong>{fmt(param, 2)}</strong>
          </span>
          <input
            type="range"
            min={minSlider}
            max={maxSlider}
            step={stepSlider}
            value={param}
            onChange={(e) => setParam(parseFloat(e.target.value))}
          />
        </label>
        <span className="badge badge--xs num">
          max |u| = {pde.maxAbs > 50 ? '>50 爆破' : fmt(pde.maxAbs, 2)} · |g|ₘₐₓ = {fmt(pde.ampFactor, 2)}
        </span>
      </div>
    </div>
  );
}

/* ============================================================================
 * 5. acm-fem-galerkin — 3D 2D-Domain P1 Finite Element Hat Mesh & Membrane
 * ========================================================================== */
type FemDisplayMode = 'solution' | 'basis' | 'both';
type FemLoadMode = 'uniform' | 'double';

interface Fem2DResult {
  n: number;
  u: Float64Array; // (n+1)*(n+1) nodal solution values
  maxAbsU: number;
  l2Error: number | null;
  centerNode: number;
}

function solveFem2D(n: number, loadMode: FemLoadMode): Fem2DResult {
  const m = n + 1;
  const numNodes = m * m;
  const h = 1 / n;

  const evalLoad = (x: number, y: number): number =>
    loadMode === 'uniform'
      ? 18.0
      : 26.0 * Math.sin(2 * Math.PI * x) * Math.sin(Math.PI * y);

  const evalExact = (x: number, y: number): number =>
    (26.0 / (5 * Math.PI * Math.PI)) * Math.sin(2 * Math.PI * x) * Math.sin(Math.PI * y);

  // Assemble exact P1 stiffness matrix on uniform 2N^2 right-triangle triangulation of [0,1]^2
  const rows: Array<Map<number, number>> = Array.from({ length: numNodes }, () => new Map<number, number>());
  const rhs = new Float64Array(numNodes);

  const addK = (r: number, c: number, val: number) => {
    rows[r].set(c, (rows[r].get(c) ?? 0) + val);
  };

  // Exact element stiffness for right isosceles triangle with right angle at local vertex 1
  const ke: ReadonlyArray<ReadonlyArray<number>> = [
    [0.5, -0.5, 0],
    [-0.5, 1.0, -0.5],
    [0, -0.5, 0.5],
  ];

  const assembleTri = (n0: number, n1: number, n2: number) => {
    const ids = [n0, n1, n2];
    const xs = ids.map((id) => (id % m) * h);
    const ys = ids.map((id) => Math.floor(id / m) * h);
    const xc = (xs[0] + xs[1] + xs[2]) / 3;
    const yc = (ys[0] + ys[1] + ys[2]) / 3;
    const fc = evalLoad(xc, yc);
    const triArea = 0.5 * h * h;

    for (let a = 0; a < 3; a++) {
      rhs[ids[a]] += (triArea / 3) * fc;
      for (let b = 0; b < 3; b++) {
        if (ke[a][b] !== 0) addK(ids[a], ids[b], ke[a][b]);
      }
    }
  };

  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const bl = j * m + i;
      const br = j * m + (i + 1);
      const tl = (j + 1) * m + i;
      const tr = (j + 1) * m + (i + 1);
      // Lower-right triangle: right angle at br
      assembleTri(bl, br, tr);
      // Upper-left triangle: right angle at tl
      assembleTri(bl, tl, tr);
    }
  }

  const isInterior = (id: number): boolean => {
    const i = id % m;
    const j = Math.floor(id / m);
    return i > 0 && i < n && j > 0 && j < n;
  };

  // Real Conjugate Gradient solve on interior degrees of freedom
  const u = new Float64Array(numNodes);
  const r = new Float64Array(numNodes);
  const p = new Float64Array(numNodes);
  const ap = new Float64Array(numNodes);

  let rr = 0;
  for (let id = 0; id < numNodes; id++) {
    if (isInterior(id)) {
      r[id] = rhs[id];
      p[id] = rhs[id];
      rr += r[id] * r[id];
    }
  }

  const maxIter = Math.max(80, numNodes * 2);
  for (let iter = 0; iter < maxIter && rr > 1e-18; iter++) {
    let pAp = 0;
    for (let id = 0; id < numNodes; id++) {
      if (!isInterior(id)) {
        ap[id] = 0;
        continue;
      }
      let sum = 0;
      rows[id].forEach((val, col) => {
        if (isInterior(col)) sum += val * p[col];
      });
      ap[id] = sum;
      pAp += p[id] * sum;
    }
    if (pAp <= 1e-20) break;
    const alpha = rr / pAp;
    let rrNew = 0;
    for (let id = 0; id < numNodes; id++) {
      if (!isInterior(id)) continue;
      u[id] += alpha * p[id];
      r[id] -= alpha * ap[id];
      rrNew += r[id] * r[id];
    }
    const beta = rrNew / rr;
    for (let id = 0; id < numNodes; id++) {
      if (!isInterior(id)) continue;
      p[id] = r[id] + beta * p[id];
    }
    rr = rrNew;
  }

  let maxAbsU = 0;
  let errSq = 0;
  for (let id = 0; id < numNodes; id++) {
    maxAbsU = Math.max(maxAbsU, Math.abs(u[id]));
    if (loadMode === 'double') {
      const x = (id % m) * h;
      const y = Math.floor(id / m) * h;
      const diff = u[id] - evalExact(x, y);
      errSq += diff * diff * h * h;
    }
  }

  const ci = Math.max(1, Math.min(n - 1, Math.floor(n / 2)));
  const cj = Math.max(1, Math.min(n - 1, Math.floor(n / 2)));
  return {
    n,
    u,
    maxAbsU: Math.max(1e-4, maxAbsU),
    l2Error: loadMode === 'double' ? Math.sqrt(errSq) : null,
    centerNode: cj * m + ci,
  };
}

function FemHatMesh3DScene() {
  const [meshN, setMeshN] = useState(7);
  const [displayMode, setDisplayMode] = useState<FemDisplayMode>('solution');
  const [loadMode, setLoadMode] = useState<FemLoadMode>('uniform');

  const fem = useMemo(() => solveFem2D(meshN, loadMode), [meshN, loadMode]);

  const buildScene = useCallback(
    (THREE: ThreeModule, scene: ThreeNS.Scene) => {
      const { n, u, maxAbsU, centerNode } = fem;
      const m = n + 1;
      const h = 1 / n;
      const span = 3.8;
      const toXZ = (coord: number) => (coord - 0.5) * span;

      const buildTriMesh = (
        getZ: (id: number) => number,
        getColor: (id: number, inPatch: boolean) => [number, number, number],
        opacity: number,
        edgeColor: number,
        edgeOpacity: number,
      ) => {
        const triCount = 2 * n * n;
        const pos = new Float32Array(triCount * 9);
        const col = new Float32Array(triCount * 9);
        const edgePts: number[] = [];

        let ptr = 0;
        const pushTri = (a: number, b: number, c: number) => {
          const ids = [a, b, c];
          const inPatch = ids.includes(centerNode);
          const coords = ids.map((id) => {
            const x = toXZ((id % m) * h);
            const z = toXZ(Math.floor(id / m) * h);
            const y = getZ(id);
            return [x, y, z] as const;
          });
          for (let k = 0; k < 3; k++) {
            pos[ptr] = coords[k][0];
            pos[ptr + 1] = coords[k][1];
            pos[ptr + 2] = coords[k][2];
            const [cr, cg, cb] = getColor(ids[k], inPatch);
            col[ptr] = cr;
            col[ptr + 1] = cg;
            col[ptr + 2] = cb;
            ptr += 3;
          }
          // 3 edges of this P1 triangle
          for (const [p1, p2] of [
            [0, 1],
            [1, 2],
            [2, 0],
          ]) {
            edgePts.push(
              coords[p1][0],
              coords[p1][1] + 0.005,
              coords[p1][2],
              coords[p2][0],
              coords[p2][1] + 0.005,
              coords[p2][2],
            );
          }
        };

        for (let j = 0; j < n; j++) {
          for (let i = 0; i < n; i++) {
            const bl = j * m + i;
            const br = j * m + (i + 1);
            const tl = (j + 1) * m + i;
            const tr = (j + 1) * m + (i + 1);
            pushTri(bl, br, tr);
            pushTri(bl, tr, tl);
          }
        }

        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
        geo.computeVertexNormals();

        const mesh = new THREE.Mesh(
          geo,
          new THREE.MeshPhongMaterial({
            vertexColors: true,
            side: THREE.DoubleSide,
            transparent: opacity < 0.99,
            opacity,
            shininess: 52,
            flatShading: true,
          }),
        );
        scene.add(mesh);

        const edgeGeo = new THREE.BufferGeometry();
        edgeGeo.setAttribute('position', new THREE.Float32BufferAttribute(edgePts, 3));
        scene.add(
          new THREE.LineSegments(
            edgeGeo,
            new THREE.LineBasicMaterial({
              color: edgeColor,
              transparent: true,
              opacity: edgeOpacity,
            }),
          ),
        );
      };

      // Flat reference triangulation floor on [0,1]^2
      buildTriMesh(
        () => -0.02,
        (_id, inPatch) =>
          displayMode !== 'solution' && inPatch ? [0.88, 0.66, 0.2] : [0.16, 0.22, 0.34],
        0.52,
        0x4c6891,
        0.38,
      );

      const heightScale = 1.55 / maxAbsU;
      if (displayMode === 'solution') {
        buildTriMesh(
          (id) => u[id] * heightScale,
          (id) => {
            const t =
              loadMode === 'uniform'
                ? clamp(u[id] / maxAbsU, 0, 1)
                : clamp((u[id] / maxAbsU + 1) * 0.5, 0, 1);
            return viridisRgb01(0.08 + 0.88 * t);
          },
          0.92,
          0xd8ebff,
          0.46,
        );
      } else if (displayMode === 'basis') {
        buildTriMesh(
          (id) => (id === centerNode ? 1.55 : 0),
          (id, inPatch) => {
            if (id === centerNode) return [0.98, 0.82, 0.24];
            if (inPatch) return [0.22, 0.72, 0.56];
            return [0.16, 0.23, 0.36];
          },
          0.9,
          0x9fd0ff,
          0.48,
        );
      } else {
        // Both: translucent full membrane + highlighted weighted hat component U_k * varphi_k
        buildTriMesh(
          (id) => u[id] * heightScale,
          (id) => viridisRgb01(0.1 + 0.85 * clamp((u[id] / maxAbsU + 1) * 0.5, 0, 1)),
          0.34,
          0x8cc8ff,
          0.32,
        );
        const peakH = Math.abs(u[centerNode]) < 0.05 * maxAbsU ? 1.25 : u[centerNode] * heightScale;
        buildTriMesh(
          (id) => (id === centerNode ? peakH : 0),
          (id, inPatch) => {
            if (id === centerNode) return [1.0, 0.8, 0.22];
            if (inPatch) return [0.95, 0.45, 0.28];
            return [0.12, 0.16, 0.24];
          },
          0.88,
          0xffd166,
          0.6,
        );
      }

      addCoordinateAxes3D(THREE, scene, 2.45, ['x', 'uₕ / φₖ', 'y'], true);

      // Pulsing apex node beacon on centerNode
      const cx = toXZ((centerNode % m) * h);
      const cz = toXZ(Math.floor(centerNode / m) * h);
      const apexY =
        displayMode === 'basis'
          ? 1.58
          : displayMode === 'both'
            ? (Math.abs(u[centerNode]) < 0.05 * maxAbsU ? 1.28 : u[centerNode] * heightScale + 0.04)
            : u[centerNode] * heightScale + 0.04;

      const beacon = new THREE.Mesh(
        new THREE.SphereGeometry(0.08, 18, 18),
        new THREE.MeshBasicMaterial({ color: 0xffd166 }),
      );
      beacon.position.set(cx, apexY, cz);
      scene.add(beacon);

      const lblText =
        displayMode === 'basis'
          ? '帽基顶点 φₖ(xₖ)=1'
          : displayMode === 'both'
            ? '局部基贡献 Uₖφₖ'
            : `网格单元 2N² = ${2 * n * n}`;
      const apexLbl = makeSpriteLabel(THREE, lblText, '#FFD166', 0.38);
      apexLbl.position.set(cx, apexY + 0.36, cz);
      scene.add(apexLbl);

      return {
        onFrame: (elapsed: number) => {
          const s = 1 + 0.22 * Math.sin(elapsed * 4.0);
          beacon.scale.set(s, s, s);
        },
      };
    },
    [fem, displayMode, loadMode],
  );

  return (
    <div className="three-lab-block">
      <ThreeViewport
        buildScene={buildScene}
        rebuildKey={`fem-${meshN}-${displayMode}-${loadMode}`}
        height={365}
        cameraPos={[4.1, 3.1, 4.15]}
        backdrop="space"
        badge={`3D 二维 P1 有限元 · ${meshN}×${meshN} 网格 · ${2 * meshN * meshN} 个三角单元`}
        ariaLabel="三维二维区域 P1 三角有限元帽基函数与椭圆薄膜偏微分方程数值解曲面"
      />
      <div className="three-lab-controls">
        <div className="three-pill-row">
          <button
            type="button"
            className={displayMode === 'solution' ? 'three-pill three-pill--active' : 'three-pill'}
            onClick={() => setDisplayMode('solution')}
          >
            P1 薄膜解曲面 uₕ
          </button>
          <button
            type="button"
            className={displayMode === 'basis' ? 'three-pill three-pill--active' : 'three-pill'}
            onClick={() => setDisplayMode('basis')}
          >
            单个帽基棱锥 φₖ
          </button>
          <button
            type="button"
            className={displayMode === 'both' ? 'three-pill three-pill--active' : 'three-pill'}
            onClick={() => setDisplayMode('both')}
          >
            解与局部基叠加
          </button>
          <button
            type="button"
            className={loadMode === 'uniform' ? 'three-pill three-pill--active' : 'three-pill'}
            onClick={() => setLoadMode('uniform')}
          >
            均匀载荷圆顶
          </button>
          <button
            type="button"
            className={loadMode === 'double' ? 'three-pill three-pill--active' : 'three-pill'}
            onClick={() => setLoadMode('double')}
          >
            正弦双峰载荷
          </button>
        </div>
        <label className="three-slider">
          <span>
            剖分网格数 N = <strong>{meshN}</strong> · 步长 h = <strong>{fmt(1 / meshN, 3)}</strong>
          </span>
          <input
            type="range"
            min={3}
            max={14}
            step={1}
            value={meshN}
            onChange={(e) => setMeshN(parseInt(e.target.value, 10))}
          />
        </label>
        <span className="badge badge--xs num">
          自由度 {(meshN - 1) * (meshN - 1)} ·{' '}
          {fem.l2Error !== null
            ? `L² 误差 = ${fem.l2Error.toExponential(2)}`
            : `最大挠度 = ${fmt(fem.maxAbsU, 3)}`}
        </span>
      </div>
    </div>
  );
}

/* ============================================================================
 * 6. acm-symplectic-ode — 3D Hamiltonian Energy Surface H(q,p) & Integrators
 * ========================================================================== */
interface HamTraceResult {
  h0: number;
  euler: Array<[number, number, number]>;
  rk4: Array<[number, number, number]>;
  verlet: Array<[number, number, number]>;
  eulerDrift: number;
  rk4Drift: number;
  verletDrift: number;
}

function solveHamiltonianPendulum(q0: number, h: number): HamTraceResult {
  const evalH = (q: number, p: number) => 0.5 * p * p + (1 - Math.cos(q));
  const h0 = evalH(q0, 0);
  const steps = 160;

  // 1. Explicit Euler
  const euler: Array<[number, number, number]> = [[q0, 0, h0]];
  let qe = q0;
  let pe = 0;
  let eulerDrift = 0;
  for (let i = 0; i < steps; i++) {
    const qNext = qe + h * pe;
    const pNext = pe - h * Math.sin(qe);
    qe = qNext;
    pe = pNext;
    const he = evalH(qe, pe);
    eulerDrift = Math.max(eulerDrift, Math.abs(he - h0));
    if (Math.abs(qe) > 3.25 || Math.abs(pe) > 2.95 || he > 5.0) {
      euler.push([clamp(qe, -3.25, 3.25), clamp(pe, -2.95, 2.95), Math.min(5.0, he)]);
      break;
    }
    euler.push([qe, pe, he]);
  }

  // 2. Classical RK4
  const rk4: Array<[number, number, number]> = [[q0, 0, h0]];
  let qr = q0;
  let pr = 0;
  let rk4Drift = 0;
  for (let i = 0; i < steps; i++) {
    const k1q = pr;
    const k1p = -Math.sin(qr);
    const k2q = pr + 0.5 * h * k1p;
    const k2p = -Math.sin(qr + 0.5 * h * k1q);
    const k3q = pr + 0.5 * h * k2p;
    const k3p = -Math.sin(qr + 0.5 * h * k2q);
    const k4q = pr + h * k3p;
    const k4p = -Math.sin(qr + h * k3q);
    qr += (h / 6) * (k1q + 2 * k2q + 2 * k3q + k4q);
    pr += (h / 6) * (k1p + 2 * k2p + 2 * k3p + k4p);
    const hr = evalH(qr, pr);
    rk4Drift = Math.max(rk4Drift, Math.abs(hr - h0));
    rk4.push([qr, pr, hr]);
  }

  // 3. Symplectic Störmer–Verlet
  const verlet: Array<[number, number, number]> = [[q0, 0, h0]];
  let qv = q0;
  let pv = 0;
  let verletDrift = 0;
  for (let i = 0; i < steps; i++) {
    const pHalf = pv - 0.5 * h * Math.sin(qv);
    qv += h * pHalf;
    pv = pHalf - 0.5 * h * Math.sin(qv);
    const hv = evalH(qv, pv);
    verletDrift = Math.max(verletDrift, Math.abs(hv - h0));
    verlet.push([qv, pv, hv]);
  }

  return { h0, euler, rk4, verlet, eulerDrift, rk4Drift, verletDrift };
}

function HamiltonianEnergy3DScene() {
  const [stepH, setStepH] = useState(0.42);
  const [q0, setQ0] = useState(1.65);

  const sim = useMemo(() => solveHamiltonianPendulum(q0, stepH), [q0, stepH]);

  const buildScene = useCallback(
    (THREE: ThreeModule, scene: ThreeNS.Scene) => {
      const qLim = Math.PI;
      const pLim = 2.65;
      const xScale = 2.25 / qLim;
      const zScale = 2.0 / pLim;
      const yScale = 0.46;

      const toWorld = (q: number, p: number, H: number, lift = 0) =>
        new THREE.Vector3(
          clamp(q, -3.25, 3.25) * xScale,
          Math.min(4.8, H) * yScale + lift,
          clamp(p, -2.95, 2.95) * zScale,
        );

      // 3D Hamiltonian Energy Surface H(q, p) = 0.5 p^2 + (1 - cos q)
      const surfGeo = buildParametricSurface(THREE, 68, 68, (u, v) => {
        const q = (u * 2 - 1) * qLim;
        const p = (v * 2 - 1) * pLim;
        const H = 0.5 * p * p + (1 - Math.cos(q));
        const wp = toWorld(q, p, H, 0);
        const [r, g, b] = viridisRgb01(clamp(H / 4.6, 0, 1));
        return { x: wp.x, y: wp.y, z: wp.z, r, g, b };
      });
      scene.add(
        new THREE.Mesh(
          surfGeo,
          new THREE.MeshPhongMaterial({
            vertexColors: true,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.72,
            shininess: 55,
          }),
        ),
      );
      scene.add(
        new THREE.Mesh(
          surfGeo,
          new THREE.MeshBasicMaterial({
            color: 0x0b1220,
            wireframe: true,
            transparent: true,
            opacity: 0.12,
          }),
        ),
      );

      // Phase-plane shadow floor at y = -0.22
      const floor = new THREE.Mesh(
        new THREE.PlaneGeometry(4.6, 4.1),
        new THREE.MeshBasicMaterial({
          color: 0x141d2e,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.5,
        }),
      );
      floor.rotation.x = -Math.PI / 2;
      floor.position.y = -0.22;
      scene.add(floor);

      addCoordinateAxes3D(THREE, scene, 2.55, ['广义坐标 q', '能量 H(q,p)', '动量 p'], true);

      // Exact constant-energy reference loop H(q, p) = H_0 on the bowl and floor
      const exactPts: ThreeNS.Vector3[] = [];
      const exactFloor: ThreeNS.Vector3[] = [];
      const samples = 96;
      for (let i = 0; i <= samples; i++) {
        const ang = (i / samples) * Math.PI * 2;
        const q = q0 * Math.cos(ang);
        const disc = Math.max(0, 2 * (sim.h0 - (1 - Math.cos(q))));
        const p = (Math.sin(ang) >= 0 ? 1 : -1) * Math.sqrt(disc);
        const wp = toWorld(q, p, sim.h0, 0.025);
        exactPts.push(wp);
        exactFloor.push(new THREE.Vector3(wp.x, -0.205, wp.z));
      }
      scene.add(
        new THREE.Line(
          new THREE.BufferGeometry().setFromPoints(exactPts),
          new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.72 }),
        ),
      );
      scene.add(
        new THREE.Line(
          new THREE.BufferGeometry().setFromPoints(exactFloor),
          new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35 }),
        ),
      );

      const h0Lbl = makeSpriteLabel(THREE, `等能环 H₀ = ${fmt(sim.h0, 2)}`, '#FFFFFF', 0.36);
      h0Lbl.position.copy(toWorld(q0, 0, sim.h0, 0.36));
      scene.add(h0Lbl);

      // Convert numerical trajectories to 3D bowl curves & floor phase shadows
      const eulerPts = sim.euler.map(([q, p, H]) => toWorld(q, p, H, 0.05));
      const rk4Pts = sim.rk4.map(([q, p, H]) => toWorld(q, p, H, 0.08));
      const verletPts = sim.verlet.map(([q, p, H]) => toWorld(q, p, H, 0.11));

      const addOrbiter = (pts: ThreeNS.Vector3[], colorHex: number, emissiveHex: number) => {
        if (pts.length >= 2) {
          const ribbon = buildTrajectoryRibbon(THREE, pts.slice(0, 95), 0.017, colorHex, emissiveHex);
          if (ribbon) scene.add(ribbon);
          scene.add(
            new THREE.Line(
              new THREE.BufferGeometry().setFromPoints(pts),
              new THREE.LineBasicMaterial({ color: colorHex, transparent: true, opacity: 0.72 }),
            ),
          );
          const floorPts = pts.map((pt) => new THREE.Vector3(pt.x, -0.19, pt.z));
          scene.add(
            new THREE.Line(
              new THREE.BufferGeometry().setFromPoints(floorPts),
              new THREE.LineBasicMaterial({ color: colorHex, transparent: true, opacity: 0.48 }),
            ),
          );
        }
        const sphere = new THREE.Mesh(
          new THREE.SphereGeometry(0.085, 18, 18),
          new THREE.MeshStandardMaterial({
            color: colorHex,
            emissive: emissiveHex,
            emissiveIntensity: 0.55,
            roughness: 0.25,
          }),
        );
        if (pts.length > 0) sphere.position.copy(pts[0]);
        scene.add(sphere);

        const stemPos = new Float32Array(6);
        const stemGeo = new THREE.BufferGeometry();
        stemGeo.setAttribute('position', new THREE.BufferAttribute(stemPos, 3));
        const stem = new THREE.Line(
          stemGeo,
          new THREE.LineBasicMaterial({ color: colorHex, transparent: true, opacity: 0.55 }),
        );
        scene.add(stem);

        return { sphere, stemGeo };
      };

      const eulerVis = addOrbiter(eulerPts, 0xff5e5b, 0xb81f1c);
      const rk4Vis = addOrbiter(rk4Pts, 0x60b4ff, 0x165aa8);
      const verletVis = addOrbiter(verletPts, 0x52e08e, 0x0e854d);

      const scratch = new THREE.Vector3();
      const placeOrbiter = (
        vis: { sphere: ThreeNS.Mesh; stemGeo: ThreeNS.BufferGeometry },
        pts: ThreeNS.Vector3[],
        stepCursor: number,
      ) => {
        samplePolyline(pts, stepCursor, scratch);
        vis.sphere.position.copy(scratch);
        const attr = vis.stemGeo.getAttribute('position') as ThreeNS.BufferAttribute;
        attr.setXYZ(0, scratch.x, scratch.y, scratch.z);
        attr.setXYZ(1, scratch.x, -0.2, scratch.z);
        attr.needsUpdate = true;
      };

      return {
        onFrame: (elapsed: number) => {
          const cursor = (elapsed * 14.0) % 160;
          placeOrbiter(eulerVis, eulerPts, Math.min(cursor, eulerPts.length - 1));
          placeOrbiter(rk4Vis, rk4Pts, cursor);
          placeOrbiter(verletVis, verletPts, cursor);
        },
      };
    },
    [q0, sim],
  );

  return (
    <div className="three-lab-block">
      <ThreeViewport
        buildScene={buildScene}
        rebuildKey={`ham-${stepH.toFixed(2)}-${q0.toFixed(2)}`}
        height={365}
        cameraPos={[4.3, 3.2, 4.35]}
        backdrop="space"
        badge={`3D 哈密顿能量碗 H(q,p) · 步长 h = ${fmt(stepH, 2)} · 红欧拉外旋 / 蓝 RK4 沉降 / 绿 Verlet 保能`}
        ariaLabel="三维非线性单摆哈密顿能量碗上显式欧拉、RK4 与辛 Verlet 轨道的长期演化对比"
      />
      <div className="three-lab-controls">
        <div className="three-pill-row">
          <button
            type="button"
            className="three-pill"
            onClick={() => {
              setStepH(0.22);
              setQ0(1.4);
            }}
          >
            小步长对照
          </button>
          <button
            type="button"
            className="three-pill"
            onClick={() => {
              setStepH(0.56);
              setQ0(1.85);
            }}
          >
            大步长凸显辛保能
          </button>
        </div>
        <label className="three-slider">
          <span>
            积分步长 h = <strong>{fmt(stepH, 2)}</strong>
          </span>
          <input
            type="range"
            min={0.1}
            max={0.75}
            step={0.02}
            value={stepH}
            onChange={(e) => setStepH(parseFloat(e.target.value))}
          />
        </label>
        <label className="three-slider">
          <span>
            初始摆角 q₀ = <strong>{fmt(q0, 2)}</strong> rad
          </span>
          <input
            type="range"
            min={0.5}
            max={2.35}
            step={0.05}
            value={q0}
            onChange={(e) => setQ0(parseFloat(e.target.value))}
          />
        </label>
        <span className="badge badge--xs num">
          ΔH 欧拉 {sim.eulerDrift > 3 ? '>3 爆破' : fmt(sim.eulerDrift, 2)} · RK4 {fmt(sim.rk4Drift, 3)} · Verlet {fmt(sim.verletDrift, 3)}
        </span>
      </div>
    </div>
  );
}

export const THREE_SCENES: Record<string, ComponentType> = {
  'acm-svd-cg': SvdEllipsoid3DScene,
  'acm-bfgs-steepest': OptimizationLandscape3DScene,
  'acm-kkt-cvx': KktConvex3DScene,
  'acm-cfl-pde': PdeSpaceTime3DScene,
  'acm-fem-galerkin': FemHatMesh3DScene,
  'acm-symplectic-ode': HamiltonianEnergy3DScene,
};
