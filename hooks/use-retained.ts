import { useState } from "react";

/**
 * The value, or while it is empty the last value it held. A dialog opened by setting what it edits
 * (`open={!!editing}`) clears that value as it closes; reading it through this keeps the content
 * in place while the dialog animates out, instead of emptying mid-animation.
 */
export function useRetained<T>(value: T | null | undefined): T | null {
    const [kept, setKept] = useState<T | null>(value ?? null);
    if (value != null && value !== kept) setKept(value);
    return value ?? kept;
}
