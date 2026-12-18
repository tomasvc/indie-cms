import { Manrope } from "next/font/google";

/**
 * Workroom type. The root layout defines `--font-manrope` on <html>, and the Workroom scope
 * (every signed-in page, and its portals) makes it the sans. The rail and phone bar also take
 * `manrope.className` directly, so the navigation never depends on the scope.
 */
export const manrope = Manrope({
    subsets: ["latin"],
    variable: "--font-manrope",
    display: "swap",
});
