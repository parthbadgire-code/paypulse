import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { ComposerBar } from "./composer-bar";

interface ConfirmActionProps {
  label: string;
  preview: string;
  pending: boolean;
  onConfirm: () => void;
}

/** An action with nothing to fill in: say what it does, then one button. */
export function ConfirmAction({
  label,
  preview,
  pending,
  onConfirm,
}: ConfirmActionProps) {
  return (
    <ComposerBar preview={preview}>
      <Button size="lg" disabled={pending} onClick={onConfirm}>
        {pending && <Spinner data-icon="inline-start" />}
        {label}
      </Button>
    </ComposerBar>
  );
}
