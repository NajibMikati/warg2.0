import "../(marketing)/landing.css";
import "./docs.css";

/**
 * The docs site (docs.trywarg.com, or /docs until that host is connected). It shares the site's type, colors and
 * blocks, with its own header: tabs, search and the way back to Warg.
 */
export default function DocsLayout({ children }: { children: React.ReactNode }) {
  return <div className="landing docs-site">{children}</div>;
}
