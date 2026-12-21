import { ONBOARDING_DONE_COOKIE } from "@/lib/supabase/proxy";
import { createClient } from "@/lib/supabase/server";
import { NextRequest, NextResponse } from "next/server";
import { DEMO_BANNER_COOKIE, DEMO_SESSION_COOKIE } from "@/lib/demo-banner";

export async function GET(request: NextRequest) {
    const supabase = await createClient();
    const { data } = await supabase.auth.getClaims();
    // A demo can't be signed into again once its session ends, so delete it now
    // rather than leave it for the 24-hour cleanup
    if (data?.claims.is_anonymous === true) await supabase.rpc("end_demo_session");
    const { error } = await supabase.auth.signOut();
    const res = NextResponse.redirect(new URL('/auth/login', request.url));
    // If sign-out fails, drop the session cookies by hand so no one stays half signed in
    if (error) {
        for (const { name } of request.cookies.getAll()) {
            if (name.startsWith("sb-")) res.cookies.set(name, "", { path: "/", maxAge: 0 });
        }
    }
    res.cookies.set("demo", "", { path: "/", maxAge: 0 });
    res.cookies.set(ONBOARDING_DONE_COOKIE, "", { path: "/", maxAge: 0 });
    res.cookies.set(DEMO_SESSION_COOKIE, "", { path: "/", maxAge: 0 });
    res.cookies.set(DEMO_BANNER_COOKIE, "", { path: "/", maxAge: 0 });
    return res;
}