"use client";

import { useEffect } from "react";
import gsap from "gsap";

declare global {
  interface Window {
    __gdgGsapMenu?: boolean;
    __gdgToggleMenu?: () => void;
    __gdgCloseMenu?: () => void;
  }
}

export default function ClientInit() {
  useEffect(() => {
    document.documentElement.classList.add("js");

    const burger = document.getElementById("burger");
    const mmenu = document.getElementById("mmenu");
    if (!burger || !mmenu) return;

    // Ensure a single GSAP page-transition curtain exists
    let curtain = document.querySelector<HTMLDivElement>(".gdg-page-curtain");
    if (!curtain) {
      curtain = document.createElement("div");
      curtain.className = "gdg-page-curtain";
      curtain.setAttribute("aria-hidden", "true");
      document.body.appendChild(curtain);
    }

    let isOpen = false;
    let animating = false;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const getOrigin = () => {
      const r = burger.getBoundingClientRect();
      return {
        x: Math.round(r.left + r.width / 2),
        y: Math.round(r.top + r.height / 2),
      };
    };

    const setMenuAttrs = (open: boolean) => {
      isOpen = open;
      document.body.classList.toggle("menu-open", open);
      document.documentElement.style.overflow = open ? "hidden" : "";
      burger.setAttribute("aria-expanded", String(open));
      burger.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      mmenu.setAttribute("aria-hidden", String(!open));
    };

    const openMenu = () => {
      if (isOpen || animating) return;
      animating = true;
      document.getElementById("nav")?.classList.remove("nav-hidden");
      setMenuAttrs(true);

      const { x, y } = getOrigin();
      const links = mmenu.querySelectorAll("a.ml");
      const reveals = mmenu.querySelectorAll(".mmenu-reveal");

      if (reduce) {
        gsap.set(mmenu, { visibility: "visible", clipPath: `circle(150% at ${x}px ${y}px)` });
        gsap.set(links, { opacity: 1, y: 0 });
        gsap.set(reveals, { opacity: 1, y: 0 });
        animating = false;
        return;
      }

      gsap.killTweensOf([mmenu, links, reveals]);
      gsap.set(mmenu, { visibility: "visible" });

      const tl = gsap.timeline({
        onComplete: () => {
          animating = false;
        },
      });

      tl.fromTo(
        mmenu,
        { clipPath: `circle(0px at ${x}px ${y}px)` },
        {
          clipPath: `circle(150% at ${x}px ${y}px)`,
          duration: 0.72,
          ease: "expo.inOut",
        },
        0
      );

      if (links.length) {
        tl.fromTo(
          links,
          { y: 36, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.62,
            stagger: 0.055,
            ease: "expo.out",
            clearProps: "transform",
          },
          0.24
        );
      }

      if (reveals.length) {
        tl.fromTo(
          reveals,
          { y: 24, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.62,
            stagger: 0.08,
            ease: "expo.out",
            clearProps: "transform",
          },
          0.3
        );
      }
    };

    const closeMenu = (onClosed?: () => void) => {
      if (!isOpen) {
        onClosed?.();
        return;
      }
      if (animating && !onClosed) return;
      animating = true;

      const { x, y } = getOrigin();
      const links = mmenu.querySelectorAll("a.ml");
      const reveals = mmenu.querySelectorAll(".mmenu-reveal");

      if (reduce) {
        setMenuAttrs(false);
        gsap.set(mmenu, { visibility: "hidden", clipPath: `circle(0px at ${x}px ${y}px)` });
        animating = false;
        onClosed?.();
        return;
      }

      gsap.killTweensOf([mmenu, links, reveals]);
      const tl = gsap.timeline({
        onComplete: () => {
          setMenuAttrs(false);
          gsap.set(mmenu, { visibility: "hidden" });
          animating = false;
          onClosed?.();
        },
      });

      if (links.length) {
        tl.to(
          links,
          { y: -16, opacity: 0, duration: 0.24, stagger: 0.025, ease: "power2.in" },
          0
        );
      }
      if (reveals.length) {
        tl.to(reveals, { y: 10, opacity: 0, duration: 0.2, ease: "power2.in" }, 0);
      }
      tl.to(
        mmenu,
        {
          clipPath: `circle(0px at ${x}px ${y}px)`,
          duration: 0.52,
          ease: "power3.inOut",
        },
        0.08
      );
    };

    window.__gdgGsapMenu = true;
    window.__gdgToggleMenu = () => {
      if (isOpen) closeMenu();
      else openMenu();
    };
    window.__gdgCloseMenu = () => closeMenu();

    // Hover micro-interactions on menu links
    const menuLinks = Array.from(mmenu.querySelectorAll<HTMLAnchorElement>("a.ml"));
    const hoverCleanups: Array<() => void> = [];
    menuLinks.forEach((link) => {
      const onEnter = () => {
        if (!reduce) gsap.to(link, { x: 14, duration: 0.3, ease: "power3.out" });
      };
      const onLeave = () => {
        if (!reduce) gsap.to(link, { x: 0, duration: 0.35, ease: "power3.out" });
      };
      const onNavClick = (e: MouseEvent) => {
        const href = link.getAttribute("href") || "";
        if (!href.startsWith("#")) return;
        const id = href.slice(1);
        if (!id) return;
        e.preventDefault();

        const computeTargetY = (): number | null => {
          const story = document.getElementById("story");
          const man = document.getElementById("manifesto");
          const hh = window.innerHeight;
          if (id === "top") return 0;
          if (id === "process" && story) {
            return story.offsetTop + (story.offsetHeight - hh) * 0.2;
          }
          if (id === "product" && story) {
            return story.offsetTop + (story.offsetHeight - hh) * 0.74;
          }
          if (id === "manifesto" && man) return man.offsetTop;
          const el = document.getElementById(id);
          if (!el) return null;
          return el.getBoundingClientRect().top + window.scrollY + (id === "events" ? hh * 0.05 : 0);
        };

        const targetY = computeTargetY();
        if (targetY === null) return;

        if (reduce || !curtain) {
          closeMenu(() => window.scrollTo({ top: targetY, behavior: "auto" }));
          return;
        }

        // GSAP Page Transition Curtain -> Close Menu & Jump -> Reveal Section
        gsap.killTweensOf(curtain);
        gsap.fromTo(
          curtain,
          { scaleY: 0, transformOrigin: "50% 100%" },
          {
            scaleY: 1,
            duration: 0.36,
            ease: "power3.inOut",
            onComplete: () => {
              setMenuAttrs(false);
              gsap.set(mmenu, { visibility: "hidden", clipPath: "circle(0px at 50% 50%)" });
              animating = false;
              window.scrollTo({ top: targetY, behavior: "instant" as ScrollBehavior });
              window.dispatchEvent(new Event("scroll"));
              gsap.to(curtain, {
                scaleY: 0,
                transformOrigin: "50% 0%",
                duration: 0.56,
                delay: 0.05,
                ease: "expo.out",
              });
            },
          }
        );
      };

      link.addEventListener("mouseenter", onEnter);
      link.addEventListener("mouseleave", onLeave);
      link.addEventListener("click", onNavClick);
      hoverCleanups.push(() => {
        link.removeEventListener("mouseenter", onEnter);
        link.removeEventListener("mouseleave", onLeave);
        link.removeEventListener("click", onNavClick);
      });
    });

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) closeMenu();
    };
    document.addEventListener("keydown", onKeyDown);

    // Hide navbar on scroll down, reveal on scroll up
    const navEl = document.getElementById("nav");
    let lastScrollY = window.scrollY;
    let scrollTicking = false;
    const updateNavVisibility = () => {
      scrollTicking = false;
      if (!navEl) return;
      const currentY = window.scrollY;
      if (isOpen || currentY <= 48) {
        navEl.classList.remove("nav-hidden");
        lastScrollY = currentY;
        return;
      }
      const delta = currentY - lastScrollY;
      if (delta > 6 && currentY > 80) {
        navEl.classList.add("nav-hidden");
        lastScrollY = currentY;
      } else if (delta < -6) {
        navEl.classList.remove("nav-hidden");
        lastScrollY = currentY;
      }
    };
    const onScroll = () => {
      if (!scrollTicking) {
        scrollTicking = true;
        requestAnimationFrame(updateNavVisibility);
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("keydown", onKeyDown);
      hoverCleanups.forEach((fn) => fn());
      delete window.__gdgGsapMenu;
      delete window.__gdgToggleMenu;
      delete window.__gdgCloseMenu;
    };
  }, []);

  return null;
}
