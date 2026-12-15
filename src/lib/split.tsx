import { Children, Fragment, cloneElement, isValidElement, type ReactElement, type ReactNode } from "react";

/**
 * Splits text into word spans (`.w`) for the staggered blur-in reveal.
 * Elements such as <span className="g"> and <br/> keep their structure;
 * only their text gets split. The word index feeds `--i` for the stagger.
 */
export function split(node: ReactNode, start = 0): ReactNode {
  let i = start;
  const walk = (n: ReactNode): ReactNode => {
    if (typeof n === "string" || typeof n === "number") {
      const parts = String(n).split(/(\s+)/);
      return parts.map((p, k) =>
        /^\s+$/.test(p) || p === "" ? (
          p
        ) : (
          <span key={k} className="w" style={{ ["--i" as string]: i++ }}>
            {p}
          </span>
        ),
      );
    }
    if (Array.isArray(n)) return n.map((c, k) => <Fragment key={k}>{walk(c)}</Fragment>);
    if (isValidElement(n)) {
      const el = n as ReactElement<{ children?: ReactNode }>;
      if (el.type === "br") return el;
      const kids = el.props.children;
      if (kids === undefined) return el;
      return cloneElement(el, undefined, Children.map(kids, (c) => walk(c)));
    }
    return n;
  };
  return walk(node);
}
