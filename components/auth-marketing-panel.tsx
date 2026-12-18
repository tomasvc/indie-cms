"use client";

import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { AuthShader, type AuthShaderControls } from "@/components/auth-shader";
import { LogoMark } from "@/components/workroom";

gsap.registerPlugin(useGSAP);

const HEADLINE = ["How each project is going,", "and what you're owed for it."];

/**
 * The dashboard's statement slab, at full height: the contour map drifts inside it, and the
 * copy says what the product does, in the product's own type. Nothing here is a claim about
 * customers or numbers; there are none to make.
 */
export function AuthMarketingPanel() {
  const rootRef = useRef<HTMLDivElement>(null);
  const shaderControls = useRef<AuthShaderControls>({ fade: 0, turbulence: 0.5 });
  const started = useRef(false);

  const { contextSafe } = useGSAP(
    () => () => {
      started.current = false;
    },
    { scope: rootRef }
  );

  const playIntro = contextSafe(() => {
    const lines = gsap.utils.toArray<HTMLElement>("[data-intro-line]", rootRef.current);
    const rest = gsap.utils.toArray<HTMLElement>("[data-intro-rest]", rootRef.current);

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      gsap.set([...lines, ...rest], { autoAlpha: 1 });
      return;
    }

    gsap
      .timeline({ defaults: { ease: "power3.out" } })
      // The map fades in slightly unsettled, then calms to its resting drift
      .to(shaderControls.current, { fade: 1, duration: 0.9, ease: "power2.out" }, 0)
      .to(shaderControls.current, { turbulence: 0, duration: 2.4 }, 0)
      // The two lines rise through their masks, then the supporting copy settles
      .set(lines, { autoAlpha: 1 }, 0.15)
      .from(lines, { yPercent: 110, duration: 0.9, stagger: 0.12, ease: "power4.out" }, 0.15)
      .fromTo(rest, { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.7, stagger: 0.08 }, 0.7);
  });

  const handleShaderReady = () => {
    if (started.current) return;
    started.current = true;
    document.fonts.ready.then(playIntro);
  };

  return (
    <div
      ref={rootRef}
      className="relative hidden overflow-hidden rounded-panel text-wr-on-statement lg:flex lg:w-[46%] lg:flex-col"
      style={{ background: "var(--auth-panel-bg)" }}
    >
      <AuthShader variant="contours" controls={shaderControls} onReady={handleShaderReady} className="absolute inset-0 h-full w-full" />

      {/* Settles the map under the copy, in the slab's own colour rather than black */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{ background: "linear-gradient(to top, var(--auth-panel-bg) 8%, color-mix(in oklab, var(--auth-panel-bg) 55%, transparent) 42%, transparent 70%)" }}
      />

      <div className="relative flex h-full flex-col p-10 xl:p-12">
        <div className="flex items-center gap-3">
          <LogoMark />
          <span className="text-lead font-bold tracking-[-0.01em]">Freelance OS</span>
        </div>

        <div className="mt-auto max-w-xl">
          <h2 className="text-hero leading-[1.1] font-bold tracking-[-0.03em]">
            {HEADLINE.map((line, index) => (
              <span key={line} className="block overflow-hidden pb-[0.06em]">
                <span data-intro-line className={index === 1 ? "invisible block text-wr-mint" : "invisible block"}>
                  {line}
                </span>
              </span>
            ))}
          </h2>
          <p data-intro-rest className="invisible mt-5 max-w-md text-lead leading-relaxed font-medium text-wr-on-statement/80">
            Projects, time and invoices for independent contractors, kept together so progress and money are read side by side.
          </p>
        </div>
      </div>
    </div>
  );
}
