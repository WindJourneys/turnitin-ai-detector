// Runtime fallback for the measurement kit's declared funnel delegate.
// Kept separate from the platform-owned .js module: when that module is present,
// remove this file and the matching resolveAlias in next.config.ts.
export const eventAliases: Readonly<Record<string, string>> = Object.freeze({});

export function installShipsiteFunnel(
  track: (name: string, props: Record<string, string | number | boolean>) => void,
  mayReport: () => boolean = () => true,
): unknown {
  if (typeof window === "undefined") return null;
  const w = window as any;
  if (w.__shipsiteFunnel) return w.__shipsiteFunnel;
  const seen = new WeakSet<Element>();
  const propsFor = (element: Element) => {
    const props: Record<string, string | number | boolean> = {};
    for (const key of ["shipsiteMoment", "shipsiteOffer", "shipsiteVariant", "product"]) {
      const value = element.getAttribute(`data-${key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}`);
      if (value) props[key === "product" ? "plan" : key.replace("shipsite", "").toLowerCase()] = value;
    }
    return props;
  };
  const observe = () => {
    for (const element of Array.from(document.querySelectorAll("[data-shipsite-paywall]"))) {
      if (seen.has(element)) continue;
      seen.add(element);
      if (mayReport()) track("paywall_shown", propsFor(element));
    }
  };
  const observer = new MutationObserver(observe);
  observer.observe(document.documentElement, { subtree: true, childList: true });
  const onClick = (event: MouseEvent) => {
    const target = event.target as Element | null;
    const element = target?.closest?.("[data-shipsite-cta]");
    if (element && mayReport()) track("cta_click", propsFor(element));
  };
  document.addEventListener("click", onClick, true);
  observe();
  const delegate = { refresh: observe, disconnect: () => { observer.disconnect(); document.removeEventListener("click", onClick, true); } };
  w.__shipsiteFunnel = delegate;
  return delegate;
}
