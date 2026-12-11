import { AnchorError } from "@coral-xyz/anchor";
import { expect } from "chai";

/** Asserts that `tx` is rejected by the program with the error named `code`. */
export async function expectError(
  tx: Promise<unknown>,
  code: string,
): Promise<void> {
  try {
    await tx;
  } catch (err) {
    const anchorError =
      err instanceof AnchorError
        ? err
        : AnchorError.parse((err as { logs?: string[] }).logs ?? []);
    if (!anchorError) throw err;

    expect(anchorError.error.errorCode.code).to.equal(code);
    return;
  }
  expect.fail(`expected the transaction to fail with ${code}`);
}
