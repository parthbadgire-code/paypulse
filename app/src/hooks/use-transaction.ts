import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type { PaypulseProgram } from "@/lib/program/client";
import { describeError } from "@/lib/program/errors";
import { useProgram } from "./use-program";

interface TransactionOptions<Input, Result> {
  send: (program: PaypulseProgram, input: Input) => Promise<Result>;
  /** Shown once the transaction is confirmed. */
  success: string;
}

/**
 * Sends one transaction with the connected wallet, reports the outcome, and
 * refreshes everything on screen that it may have changed.
 */
export function useTransaction<Input = void, Result = string>({
  send,
  success,
}: TransactionOptions<Input, Result>) {
  const program = useProgram();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: Input) => send(program, input),
    onSuccess: () => {
      toast.success(success);
      return queryClient.invalidateQueries();
    },
    onError: (error) => {
      toast.error(describeError(error));
    },
  });
}
