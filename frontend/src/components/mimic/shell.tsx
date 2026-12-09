import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { ShieldCheck, ArrowUpRight, Menu, X, Github } from "lucide-react";
import { Button } from "@/components/ui/button";
const links = [
  { to: "/", label: "Home" },
  { to: "/analyzer", label: "URL Analyzer" },
  { to: "/results", label: "Results" },
  { to: "/how-it-works", label: "How It Works" },
  { to: "/about", label: "About" },
] as const;
export function Brand() {
  return (
    <span className="brand">
      <span className="brand-icon">
        <ShieldCheck size={23} strokeWidth={1.6} />
      </span>
      <span>
        MimicTrace <span className="text-primary">AI</span>
      </span>
    </span>
  );
}
export function Header() {
  const [open, setOpen] = useState(false);
  return (
    <header className="site-header">
      <div className="header-inner">
        <Link to="/" aria-label="MimicTrace AI home">
          <Brand />
        </Link>
        <nav className={open ? "main-nav is-open" : "main-nav"} aria-label="Main navigation">
          {links.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              activeOptions={{ exact: true }}
              onClick={() => setOpen(false)}
            >
              {link.label}
            </Link>
          ))}
        </nav>
        <Button asChild className="header-cta">
          <Link to="/analyzer">
            Launch Analyzer <ArrowUpRight />
          </Link>
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="mobile-menu"
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen(!open)}
        >
          {open ? <X /> : <Menu />}
        </Button>
      </div>
    </header>
  );
}
export function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-top">
        <Link to="/">
          <Brand />
        </Link>
        <p>Clarity in a world of digital deception.</p>
        <span className="research-label">
          <span className="status-dot" /> BUILT FOR RESEARCH. DESIGNED FOR TRUST.
        </span>
      </div>
      <div className="footer-bottom">
        <span>© {new Date().getFullYear()} MimicTrace AI</span>
        <div>
          <Link to="/about">Responsible AI</Link>
          <Link to="/how-it-works">Technology</Link>
          <span className="footer-note">
            <Github size={14} /> Research project
          </span>
        </div>
        <span>Intelligence, not assumptions.</span>
      </div>
    </footer>
  );
}
