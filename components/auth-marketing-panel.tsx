"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { AuthShader, type AuthShaderControls } from "@/components/auth-shader";
import { LogoMark } from "@/components/workroom";
import { cn } from "@/lib/utils";

gsap.registerPlugin(useGSAP);

const HEADLINE = ["Know where every project stands", "and what you're still owed."];

const reduceMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * The dashboard's statement slab, at full height, with the contour map drifting in it. The slab
 * only shows from `lg`. `className` sets its width there.
 */
export function AuthSlab({ className, children }: { className?: string; children: React.ReactNode }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const shaderControls = useRef<AuthShaderControls>({ fade: 0 });
  // Below `lg` the shader isn't mounted, so phones never compile it
  const [wide, setWide] = useState(false);

  useEffect(() => {
    const query = window.matchMedia("(min-width: 1024px)");
    const update = () => setWide(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  const { contextSafe } = useGSAP({ scope: rootRef });

  // The map fades in at its resting drift once its first frame is ready; the content is what moves on arrival
  const handleShaderReady = contextSafe(() => {
    if (reduceMotion()) return;
    gsap.to(shaderControls.current, { fade: 1, duration: 0.9, ease: "power2.out" });
  });

  return (
    <div
      ref={rootRef}
      className={cn("@container/auth relative hidden overflow-hidden rounded-panel text-wr-on-statement lg:flex lg:flex-col", className)}
      style={{ background: "var(--auth-panel-bg)" }}
    >
      {wide && <AuthShader variant="contours" controls={shaderControls} onReady={handleShaderReady} className="absolute inset-0 h-full w-full" />}

      {/* Settles the map under the content, in the slab's own colour rather than black */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{ background: "linear-gradient(to top, var(--auth-panel-bg) 8%, color-mix(in oklab, var(--auth-panel-bg) 55%, transparent) 42%, transparent 70%)" }}
      />

      <div className="relative flex h-full flex-col p-10 xl:p-12">
        <div className="flex items-center gap-3">
          <LogoMark />
          <span className="text-lead font-bold tracking-[-0.01em]">Workroom</span>
        </div>

        <div className="mt-auto">{children}</div>
      </div>
    </div>
  );
}

/**
 * Sign-in's slab: the copy says what the product does, in the product's own type. Nothing here is
 * a claim about customers or numbers; there are none to make.
 */
export function AuthMarketingPanel() {
  const copyRef = useRef<HTMLDivElement>(null);

  // The copy waits only for its font, never for the shader: on a slow GPU, or without WebGL, it still arrives on time.
  // With cacheComponents, Next keeps this screen in a hidden <Activity> after sign-in and shows it again on sign-out,
  // re-running this effect on the same DOM. So the intro is made through contextSafe (the cleanup reverts it to the
  // hidden start, and the next run plays it in full), and with explicit end values: a `from` would read its end from
  // wherever a previous run left the lines, and could leave them stuck below their masks.
  useGSAP(
    (_context, contextSafe) => {
      const lines = gsap.utils.toArray<HTMLElement>("[data-intro-line]", copyRef.current);
      const rest = gsap.utils.toArray<HTMLElement>("[data-intro-rest]", copyRef.current);
      let cancelled = false;
      const play = contextSafe!(() => {
        if (reduceMotion()) {
          gsap.set([...lines, ...rest], { autoAlpha: 1 });
          return;
        }
        gsap
          .timeline({ defaults: { ease: "power3.out" } })
          // The two lines rise through their masks, then the supporting copy settles
          .set(lines, { autoAlpha: 1 }, 0)
          .fromTo(lines, { yPercent: 110 }, { yPercent: 0, duration: 0.9, stagger: 0.12, ease: "power4.out" }, 0)
          .fromTo(rest, { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.7, stagger: 0.08 }, 0.55);
      });
      document.fonts.ready.then(() => {
        if (!cancelled) play();
      });
      return () => {
        cancelled = true;
      };
    },
    { scope: copyRef }
  );

  return (
    <AuthSlab className="lg:w-[46%]">
      <div ref={copyRef} className="max-w-xl">
        {/* Sized to the slab, not the viewport, so each half of the sentence holds to one line at every width */}
        <h2 className="text-[clamp(1.5rem,5.3cqi,2.25rem)] leading-[1.1] font-bold tracking-[-0.03em]">
          {HEADLINE.map((line, index) => (
            <span key={line} className="block overflow-hidden pb-[0.06em]">
              <span data-intro-line className={index === 1 ? "invisible block text-wr-mint" : "invisible block"}>
                {line}
              </span>
            </span>
          ))}
        </h2>
        <p data-intro-rest className="invisible mt-5 max-w-md text-lead text-balance leading-relaxed font-medium text-wr-on-statement/80">
          Projects, hours and invoices for freelancers, in one app.
        </p>
      </div>
    </AuthSlab>
  );
}
