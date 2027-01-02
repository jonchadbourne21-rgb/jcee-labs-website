import { ArrowUpRight, Menu, X } from "lucide-react";
import "@/worldlab-interactions.css";
import "./vydrall-wordmark.css";
import { useEffect, useRef, useState } from "react";

export type CoreHeaderCurrent =
  | "home"
  | "contact"
  | "products"
  | "services"
  | "work"
  | "jcee"
  | "vow"
  | "qcs"
  | "assurance"
  | "registry"
  | "charter"
  | "partners"
  | "research"
  | "mirrored"
  | "solutions"
  | "technology"
  | "resources"
  | "company";

type CoreHeaderProps = {
  current?: CoreHeaderCurrent;
  integrated?: boolean;
  contactLabel?: string;
  contactHref?: string;
  variant?: "default" | "landing";
};

export const publicNavigationLinks = [
  { id: "home", label: "Home", href: "/" },
  { id: "solutions", label: "Solutions", href: "/solutions" },
  { id: "products", label: "Products", href: "/products" },
  { id: "work", label: "Our Work", href: "/work" },
  { id: "company", label: "About", href: "/company" },
] as const;

export const contactNavigationLink = { id: "contact", label: "Contact", href: "/consultation" } as const;

export const getMobileMenuLabel = (menuOpen: boolean) =>
  menuOpen ? "Close navigation menu" : "Open navigation menu";

export const getMobileMenuState = (menuOpen: boolean) =>
  menuOpen ? "is-open" : "is-closed";

export default function CoreHeader({
  current,
  integrated = false,
  contactLabel = contactNavigationLink.label,
  contactHref = contactNavigationLink.href,
  variant = "default",
}: CoreHeaderProps) {
  const landing = variant === "landing";
  const compactContactLabel = contactLabel === "Request a demo"
    ? "Demo"
    : contactLabel === "Discuss your workflow" ? "Let’s talk" : undefined;
  const [menuOpen, setMenuOpen] = useState(false);
  const mobileMenuRef = useRef<HTMLDivElement>(null);
  const mobileMenuToggleRef = useRef<HTMLButtonElement>(null);
  const firstMobileLinkRef = useRef<HTMLAnchorElement>(null);

  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 24);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => {
      window.removeEventListener("scroll", update);
    };
  }, [integrated]);

  const mobileMenuLabel = getMobileMenuLabel(menuOpen);
  useEffect(() => {
    const desktop = window.matchMedia(landing ? "(min-width: 761px)" : "(min-width: 1101px)");
    const closeOnDesktop = () => { if (desktop.matches) setMenuOpen(false); };
    desktop.addEventListener("change", closeOnDesktop);
    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, [landing]);

  const closeMobileMenu = (restoreFocus = false) => {
    setMenuOpen(false);
    if (restoreFocus) mobileMenuToggleRef.current?.focus();
  };

  useEffect(() => {
    if (!menuOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (!mobileMenuRef.current?.contains(event.target as Node)) {
        closeMobileMenu();
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeMobileMenu(true);
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    firstMobileLinkRef.current?.focus();

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen]);

  const renderLinks = (mobile = false) =>
    publicNavigationLinks.map((link, index) => (
      <a
        key={link.id}
        href={link.href}
        aria-current={
          current === link.id ||
          (link.id === "products" &&
            ["technology", "vow", "qcs", "assurance"].includes(current ?? "")) ||
          (link.id === "work" && ["resources", "registry"].includes(current ?? "")) ||
          (link.id === "company" &&
            ["jcee", "charter", "partners"].includes(current ?? ""))
            ? "page"
            : undefined
        }
        tabIndex={mobile && !menuOpen ? -1 : undefined}
        ref={mobile && index === 0 ? firstMobileLinkRef : undefined}
        onClick={mobile ? () => closeMobileMenu() : undefined}
      >
        {link.label}
      </a>
    ));

  if (landing) return (
    <header className={`landing-header${scrolled ? " is-scrolled" : ""}`}>
      <a className="landing-skip-link" href="#page-content">Skip to content</a>
      <div className="landing-shell landing-header-inner">
        <a className="landing-wordmark" href="/" aria-label="Vydrall home"><img className="vydrall-receipt-mark" src="/brand/vydrall-receipt-profile.png" width="40" height="40" alt="" /><span>Vydrall</span></a>
        <nav className="landing-desktop-nav" aria-label="Main navigation">{renderLinks()}</nav>
        <a className="landing-header-contact" href={contactHref} aria-current={current === "contact" ? "page" : undefined}>{contactLabel}</a>
        <div className="landing-mobile-menu" ref={mobileMenuRef} onBlur={event => {
          if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setMenuOpen(false);
        }}>
          <button ref={mobileMenuToggleRef} className="landing-mobile-menu-toggle" type="button" aria-expanded={menuOpen} aria-controls="mobile-navigation" aria-label={mobileMenuLabel} onClick={() => setMenuOpen(open => !open)}>Menu <span aria-hidden="true">{menuOpen ? "−" : "+"}</span></button>
          <nav id="mobile-navigation" className={`landing-mobile-nav ${getMobileMenuState(menuOpen)}`} aria-hidden={!menuOpen} aria-label="Mobile navigation">{renderLinks(true)}</nav>
        </div>
      </div>
    </header>
  );

  return (
    <header className={`site-header wds-commercial-header${integrated ? " integrated-header" : ""}${scrolled ? " is-scrolled" : ""}`}>
      <a className="skip-link" href="#page-content">
        Skip to content
      </a>
      <a className="wordmark vydrall-wordmark" href="/" aria-label="Vydrall home"><img className="vydrall-receipt-mark" src="/brand/vydrall-receipt-profile.png" width="40" height="40" alt="" /><span>Vydrall</span></a>

      <nav className="desktop-nav" aria-label="Main navigation">
        {renderLinks()}
      </nav>

      <div className="header-actions">
        {/* Touch browsers can blur to the document before activating a link.
            A null destination must not dismiss the menu. A known destination
            outside it still closes the disclosure for keyboard users. */}
        <div className="mobile-menu" ref={mobileMenuRef} onBlur={event => {
          if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setMenuOpen(false);
        }}>
          <button
            ref={mobileMenuToggleRef}
            className="mobile-menu-toggle"
            type="button"
            aria-expanded={menuOpen}
            aria-controls="mobile-navigation"
            aria-label={mobileMenuLabel}
            title={mobileMenuLabel}
            onClick={() => setMenuOpen(open => !open)}
          >
            {menuOpen ? (
              <X aria-hidden="true" size={17} />
            ) : (
              <Menu aria-hidden="true" size={17} />
            )}
          </button>
          <nav
            id="mobile-navigation"
            className={`mobile-nav ${getMobileMenuState(menuOpen)}`}
            aria-hidden={!menuOpen}
            aria-label="Mobile navigation"
          >
            {renderLinks(true)}
          </nav>
        </div>

        <a className="header-contact" href={contactHref} aria-label={contactLabel} aria-current={current === "contact" ? "page" : undefined}>
          <span className={compactContactLabel ? "contact-label-full" : undefined}>{contactLabel}</span>
          {compactContactLabel && <span className="contact-label-short">{compactContactLabel}</span>}
          <ArrowUpRight aria-hidden="true" size={17} strokeWidth={1.8} />
        </a>
      </div>
    </header>
  );
}
