import { ImageResponse } from "next/og";
import { site } from "@/config/site";
import { phaseLabels } from "@/content/pool";
import { formatDateTimeUtc, shortAddress } from "@/lib/format";
import { loadPoolPreview } from "@/lib/pool-preview";
import { type Pool, type PoolPhase, poolPhase } from "@/lib/program/pool";
import { formatUsdc } from "@/lib/usdc";

export const alt = "A PayPulse pool";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/* The design tokens of globals.css, which an image cannot read. */
const LILAC = "#c7beff";
const INK = "#17132b";
const PAPER = "#ffffff";
const MUTED = "#6b6780";
const TRACK = "#e8e7ea";
const FILLS: Record<PoolPhase, string> = {
  open: INK,
  full: INK,
  overdue: INK,
  settled: "#00c389",
  expired: "#ffc53d",
  cancelled: INK,
};

const HEADING = "Gabarito";
const WEIGHTS = [500, 800] as const;

/**
 * The site's heading face in one weight. Null when Google Fonts cannot be
 * reached, in which case the image is drawn in the built-in face instead.
 */
async function loadHeadingFont(weight: number): Promise<ArrayBuffer | null> {
  try {
    const css = await fetch(
      `https://fonts.googleapis.com/css2?family=${HEADING}:wght@${weight}`,
    ).then((response) => response.text());
    const file = css.match(/src: url\((.+?)\) format\('truetype'\)/)?.[1];
    return file
      ? await fetch(file).then((response) => response.arrayBuffer())
      : null;
  } catch {
    return null;
  }
}

/** The pool's label as a picture, for the preview of a shared link. */
export default async function PoolImage({
  params,
}: {
  params: Promise<{ address: string }>;
}) {
  const { address } = await params;
  const [pool, ...files] = await Promise.all([
    loadPoolPreview(address),
    ...WEIGHTS.map(loadHeadingFont),
  ]);
  const fonts = files.flatMap((data, index) =>
    data ? [{ name: HEADING, data, weight: WEIGHTS[index] }] : [],
  );

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: 56,
        background: LILAC,
        color: INK,
        fontWeight: 500,
      }}
    >
      <div style={{ display: "flex", fontSize: 36, fontWeight: 800 }}>
        {site.name}
      </div>
      {pool ? <PoolLabel pool={pool} /> : <Fallback />}
      <div style={{ display: "flex", fontSize: 25 }}>{site.rule}</div>
    </div>,
    // Without both weights, the built-in face draws everything.
    { ...size, fonts: fonts.length === WEIGHTS.length ? fonts : undefined },
  );
}

function PoolLabel({ pool }: { pool: Pool }) {
  const phase = poolPhase(pool, Date.now() / 1000);
  const percent = Math.min(
    100,
    (Number(pool.raised) / Number(pool.target)) * 100,
  );

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 16,
        padding: 40,
        borderRadius: 40,
        background: PAPER,
      }}
    >
      <div style={{ display: "flex", fontSize: 24, color: MUTED }}>
        {phaseLabels[phase]}
      </div>
      <div
        style={{
          display: "block",
          lineClamp: 2,
          fontSize: 48,
          fontWeight: 800,
          lineHeight: 1.1,
        }}
      >
        {pool.title}
      </div>
      <div style={{ display: "flex", alignItems: "baseline", gap: 14 }}>
        <span style={{ fontSize: 76, fontWeight: 800, lineHeight: 1 }}>
          {formatUsdc(pool.raised)}
        </span>
        <span style={{ fontSize: 34, color: MUTED }}>
          of {formatUsdc(pool.target)} USDC
        </span>
      </div>
      <div
        style={{
          display: "flex",
          height: 20,
          borderRadius: 10,
          background: TRACK,
        }}
      >
        <div
          style={{
            width: `${percent}%`,
            borderRadius: 10,
            background: FILLS[phase],
          }}
        />
      </div>
      <div style={{ display: "flex", fontSize: 24, color: MUTED }}>
        Pays {shortAddress(pool.recipient)} · Closes{" "}
        {formatDateTimeUtc(pool.deadline)}
      </div>
    </div>
  );
}

function Fallback() {
  return (
    <div
      style={{
        display: "flex",
        fontSize: 64,
        fontWeight: 800,
        lineHeight: 1.1,
      }}
    >
      Group payments where nobody holds the money
    </div>
  );
}
