export const USDC_DECIMALS = 6;

const UNIT = 10n ** BigInt(USDC_DECIMALS);
const AMOUNT_PATTERN = new RegExp(`^\\d+(\\.\\d{1,${USDC_DECIMALS}})?$`);

/** Whole USDC to base units. */
export function usdc(whole: number): bigint {
  return BigInt(whole) * UNIT;
}

/** Base units to text such as "1,200" or "12.50". */
export function formatUsdc(amount: bigint): string {
  const whole = (amount / UNIT).toLocaleString("en-US");
  const fraction = amount % UNIT;
  if (fraction === 0n) return whole;

  const digits = fraction
    .toString()
    .padStart(USDC_DECIMALS, "0")
    .replace(/0+$/, "");
  return `${whole}.${digits.padEnd(2, "0")}`;
}

/** Text typed by a person to base units, or null when it is not a valid amount. */
export function parseUsdc(text: string): bigint | null {
  const cleaned = text.replace(/[,\s]/g, "");
  if (!AMOUNT_PATTERN.test(cleaned)) return null;

  const [whole, fraction = ""] = cleaned.split(".");
  return BigInt(whole) * UNIT + BigInt(fraction.padEnd(USDC_DECIMALS, "0"));
}
