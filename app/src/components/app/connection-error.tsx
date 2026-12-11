import { WifiOffIcon } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { cluster } from "@/config/cluster";

const RECOVERY = cluster.isLocal
  ? "Start the local validator with `yarn localnet`, deploy the program, then try again."
  : "Check your connection and try again.";

/** Shown when the cluster cannot be read. */
export function ConnectionError({ onRetry }: { onRetry: () => void }) {
  return (
    <Alert>
      <WifiOffIcon />
      <AlertTitle>Could not reach {cluster.label}</AlertTitle>
      <AlertDescription className="flex flex-col items-start gap-3">
        {RECOVERY}
        <Button size="sm" variant="secondary" onClick={onRetry}>
          Try again
        </Button>
      </AlertDescription>
    </Alert>
  );
}
