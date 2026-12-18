import { startTransition, useActionState } from "react";
import { errorsFor, type ActionState } from "@/lib/forms/action-state";
import { useServerAction } from "@/hooks/use-server-action";

type FormAction<S extends ActionState> = (prev: ActionState, formData: FormData) => Promise<S>;

/**
 * Runs a server action from a native form via `onSubmit` rather than the `action` prop,
 * so React doesn't reset the inputs when the server returns validation errors.
 */
export function useFormAction<S extends ActionState = ActionState>(
    action: FormAction<S>,
    options: { onSuccess?: (formData: FormData, result: S) => void } = {}
) {
    const [runAction] = useServerAction(action);
    const [state, dispatch, isPending] = useActionState<ActionState, FormData>(
        async (prev, formData) => {
            const result = await runAction(prev, formData);
            if (result.ok) options.onSuccess?.(formData, result);
            return result;
        },
        {}
    );

    function onSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const formData = new FormData(event.currentTarget);
        startTransition(() => dispatch(formData));
    }

    return {
        state: state as S,
        isPending,
        onSubmit,
        errors: (name: string) => errorsFor(state.fieldErrors, name),
    };
}
