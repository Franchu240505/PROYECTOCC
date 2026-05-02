import { Logo } from "./Logo";
import "./SiteFooter.css";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container site-footer__inner">
        <div className="site-footer__brand">
          <Logo size={28} />
          <span className="site-footer__tag mono">OCC · datos</span>
        </div>
        <div className="site-footer__legal mono">
          <span>© {new Date().getFullYear()}</span>
        </div>
      </div>
    </footer>
  );
}
