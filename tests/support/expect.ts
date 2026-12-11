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

/**
 * Asserts that `tx` fails with `fragment` in its logs, for failures raised by
 * another program, which carry no PayPulse error name.
 */
export async function expectFailureLog(
  tx: Promise<unknown>,
  fragment: string,
): Promise<void> {
  try {
    await tx;
  } catch (err) {
    const logs = (err as { logs?: string[] }).logs ?? [];
    expect(logs.join("\n")).to.contain(fragment);
    return;
  }
  expect.fail(`expected the transaction to fail with "${fragment}"`);
}
