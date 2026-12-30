import React from './runtime.js';
import { content } from './content.js';
import type { RouteProps } from './routes.js';
export function LocalAddition({ path }: RouteProps) {
  const [count, setCount] = React.useState(0);
  if (!content.enabled) return null;
  return <aside aria-label="Local addition" data-route={path}>
    <h2>{content.heading}</h2>
    <button onClick={() => setCount(value => value + 1)}>Local count: {count}</button>
  </aside>;
}
