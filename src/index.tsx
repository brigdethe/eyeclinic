import React, { createRoot, runtimeReact } from './runtime.js';
import type { ComponentType } from 'react';
import type { Root } from 'react-dom/client';
import { currentRoute, type RoutePath, type RouteProps } from './routes.js';
import { LocalAddition } from './LocalAddition.js';
export { runtimeReact, LocalAddition, currentRoute };
export { content } from './content.js';
export type { RoutePath, RouteProps };
export type RouteAdditions = Partial<Record<RoutePath, ComponentType<RouteProps>>>;
export const routeAdditions: RouteAdditions = { '/': LocalAddition };
export function mountComponent<P extends object>(host: HTMLElement, Component: ComponentType<P>, props: P): Root {
  if (host.closest('#main') || host.id === 'main') throw new Error('Use a separate host outside Framer #main; never rehydrate the baseline');
  const root = createRoot(host);
  root.render(<Component {...props}/>);
  return root;
}
export function mountRouteAdditions(registry: RouteAdditions = routeAdditions): () => void {
  const host = document.createElement('div');
  host.dataset.localAuthoring = ''; host.style.display = 'contents';
  document.body.append(host);
  const root = createRoot(host);
  const render = () => { const path = currentRoute(); const Component = registry[path]; root.render(Component ? <Component path={path}/> : null); };
  const onRoute = () => queueMicrotask(render);
  document.addEventListener('framer:pageview', onRoute);
  window.addEventListener('popstate', onRoute);
  render();
  return () => { document.removeEventListener('framer:pageview', onRoute); window.removeEventListener('popstate', onRoute); root.unmount(); host.remove(); };
}
