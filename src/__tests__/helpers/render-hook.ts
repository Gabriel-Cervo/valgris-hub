/**
 * Renderizador mínimo de React para testar hooks/providers sem DOM (o projeto não usa jsdom).
 * Usa o `react-reconciler` que já vem com o @react-three/fiber, com um host que não desenha nada.
 */
import React from 'react';
import Reconciler from 'react-reconciler';

const noop = () => {};

const reconciler = Reconciler({
  supportsMutation: true,
  supportsPersistence: false,
  supportsHydration: false,
  isPrimaryRenderer: false,
  noTimeout: -1,
  scheduleTimeout: setTimeout,
  cancelTimeout: clearTimeout,
  getRootHostContext: () => ({}),
  getChildHostContext: (ctx: unknown) => ctx,
  prepareForCommit: () => null,
  resetAfterCommit: noop,
  createInstance: () => ({}),
  createTextInstance: () => ({}),
  appendInitialChild: noop,
  finalizeInitialChildren: () => false,
  prepareUpdate: () => null,
  shouldSetTextContent: () => false,
  appendChild: noop,
  appendChildToContainer: noop,
  insertBefore: noop,
  insertInContainerBefore: noop,
  removeChild: noop,
  removeChildFromContainer: noop,
  commitUpdate: noop,
  commitTextUpdate: noop,
  clearContainer: noop,
  getPublicInstance: (i: unknown) => i,
  preparePortalMount: noop,
  getCurrentEventPriority: () => 16,
  getInstanceFromNode: () => null,
  beforeActiveInstanceBlur: noop,
  afterActiveInstanceBlur: noop,
  prepareScopeUpdate: noop,
  getInstanceFromScope: () => null,
  detachDeletedInstance: noop,
} as never);

const reactAct = (React as unknown as { act: (cb: () => unknown) => Promise<void> }).act;

/** Executa `cb` e deixa efeitos, promessas e atualizações de estado assentarem. */
export async function act(cb: () => unknown): Promise<void> {
  await reactAct(async () => {
    await cb();
  });
}

export interface RenderedHook<T> {
  readonly current: T;
  unmount: () => Promise<void>;
}

/** Monta `wrapper` com um consumidor que executa `useHook` e expõe o último valor devolvido. */
export async function renderHook<T>(
  useHook: () => T,
  wrapper: React.ComponentType<{ children: React.ReactNode }>
): Promise<RenderedHook<T>> {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  let latest: T;
  const Probe: React.FC = () => {
    latest = useHook();
    return null;
  };
  const container = reconciler.createContainer({}, 0, null, false, null, 'valgris', noop, null);
  await act(() => {
    reconciler.updateContainer(React.createElement(wrapper, null, React.createElement(Probe)), container, null, noop);
  });
  return {
    get current() {
      return latest;
    },
    unmount: () =>
      act(() => {
        reconciler.updateContainer(null, container, null, noop);
      }),
  };
}
