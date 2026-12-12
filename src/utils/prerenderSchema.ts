const normalize = (path: string) => path.replace(/\/+$/, '') || '/';

const landingGraph = () => typeof document === 'undefined'
  ? null
  : document.querySelector<HTMLScriptElement>('script[data-prerender-schema]');

// A direct visit already has the graph in the document head. On a router
// transition Helmet takes over and must not inherit the previous page's data.
export function hasPrerenderedSchema(type: string): boolean {
  const script = landingGraph();
  if (!script || normalize(script.dataset.prerenderSchema || '') !== normalize(window.location.pathname)) return false;
  try {
    const nodes = JSON.parse(script.textContent || '{}')['@graph'];
    return Array.isArray(nodes) && nodes.some(node => node['@type'] === type);
  } catch {
    return false;
  }
}

export function removeStaleSchema(pathname: string) {
  const script = landingGraph();
  if (script && normalize(script.dataset.prerenderSchema || '') !== normalize(pathname)) script.remove();
}
