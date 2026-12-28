import { lazy } from 'react';

export const THREE_LAB_IDS: ReadonlySet<string> = new Set([
  'acm-svd-cg',
  'acm-bfgs-steepest',
  'acm-kkt-cvx',
  'acm-cfl-pde',
  'acm-fem-galerkin',
  'acm-symplectic-ode',
]);

export const LazyThreeScene = lazy(() =>
  import('./ThreeAppliedScenes').then((mod) => ({
    default: function ThreeSceneDispatcher({ labId }: { labId: string }) {
      const Comp = mod.THREE_SCENES[labId];
      return Comp ? <Comp /> : null;
    },
  })),
);
