import { Manrope } from "next/font/google";

/**
 * Workroom type. The dashboard sets it as its sans through `--font-manrope`; the app shell
 * (navigation rail and phone bar) uses `manrope.className` directly, because the phone
 * navigation sheet renders in a portal outside any element that defines the variable.
 */
export const manrope = Manrope({
    subsets: ["latin"],
    variable: "--font-manrope",
    display: "swap",
});
