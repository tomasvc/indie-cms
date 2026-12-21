"use client";

import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";

const OPTIONS = [
    { value: "demo", label: "Demo data" },
    { value: "worst", label: "Worst case" },
    { value: "empty", label: "Empty" },
    { value: "one", label: "One" },
    { value: "huge", label: "1,000 rows" },
] as const;

/**
 * Dev-only switch between the dashboard's real data and the stress fixtures in
 * lib/mock/dashboard-fixtures.ts. The choice lives in `?data=`, so a reload keeps it.
 * Plain chrome on purpose: it isn't part of the design under test.
 */
export function DashboardFixtureToggle() {
    const queryClient = useQueryClient();
    const [current, setCurrent] = useState("demo");

    useEffect(() => {
        setCurrent(new URLSearchParams(window.location.search).get("data") ?? "demo");
    }, []);

    function choose(value: string) {
        const url = new URL(window.location.href);
        if (value === "demo") url.searchParams.delete("data");
        else url.searchParams.set("data", value);
        window.history.replaceState(null, "", url);
        setCurrent(value);
        queryClient.resetQueries({ queryKey: ["dashboard"] });
        queryClient.resetQueries({ queryKey: ["dashboard-visit"] });
    }

    return (
        <div
            role="radiogroup"
            aria-label="Dashboard data"
            style={{
                position: "fixed", bottom: 16, left: "50%", transform: "translateX(-50%)", zIndex: 9999,
                display: "flex", gap: 2, padding: 3, borderRadius: 999, background: "oklch(0.922 0 0)",
                font: "500 12px/1 system-ui, sans-serif", boxShadow: "0 1px 3px rgb(0 0 0 / 0.15)",
            }}
        >
            {OPTIONS.map((option) => {
                const active = option.value === current;
                return (
                    <button
                        key={option.value}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => choose(option.value)}
                        style={{
                            padding: "7px 12px", borderRadius: 999, border: 0, cursor: "pointer", whiteSpace: "nowrap",
                            background: active ? "oklch(1 0 0)" : "transparent", color: active ? "oklch(0.178 0 0)" : "oklch(0.45 0 0)",
                            boxShadow: active ? "0 1px 2px rgb(0 0 0 / 0.12)" : "none",
                        }}
                    >
                        {option.label}
                    </button>
                );
            })}
        </div>
    );
}
