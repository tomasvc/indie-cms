/** Set by /auth/demo for an anonymous sandbox session; readable in the browser before paint. */
export const DEMO_SESSION_COOKIE = "demo-session";
/** Set when the demo notice is dismissed. */
export const DEMO_BANNER_COOKIE = "demo-banner-dismissed";

/**
 * Runs in <head>-time order before the page paints: marks <html> when the demo notice should
 * show, so the notice is in the first frame and the page never jumps down when it appears.
 */
export const DEMO_BANNER_SCRIPT = `(function(){var c=document.cookie;if(/(?:^|; )${DEMO_SESSION_COOKIE}=1/.test(c)&&!/(?:^|; )${DEMO_BANNER_COOKIE}=1/.test(c))document.documentElement.setAttribute("data-demo-banner","")})()`;
