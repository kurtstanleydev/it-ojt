import { ImageResponse } from "next/og";

export const dynamic = "force-static";

const ICON_CONFIGS = {
  "192": { dimension: 192, glyphSize: 136, borderRadius: 44 },
  "512": { dimension: 512, glyphSize: 364, borderRadius: 118 },
  maskable: { dimension: 512, glyphSize: 312, borderRadius: 0 },
} as const;

type IconVariant = keyof typeof ICON_CONFIGS;

export function generateStaticParams(): Array<{ size: IconVariant }> {
  return [{ size: "192" }, { size: "512" }, { size: "maskable" }];
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ size: string }> },
) {
  const { size } = await context.params;
  const variant: IconVariant =
    size in ICON_CONFIGS ? (size as IconVariant) : "512";
  const cfg = ICON_CONFIGS[variant];

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#1D4ED8",
          borderRadius: cfg.borderRadius,
        }}
      >
        <svg
          width={cfg.glyphSize}
          height={cfg.glyphSize}
          viewBox="0 0 256 256"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            fill="#FFFFFF"
            d="M32 76A44 44 0 0 1 76 32H136A16 16 0 0 1 136 64H76A12 12 0 0 0 64 76V136A16 16 0 0 1 32 136Z"
          />
          <path
            fill="#FFFFFF"
            d="M224 180A44 44 0 0 1 180 224H120A16 16 0 0 1 120 192H180A12 12 0 0 0 192 180V120A16 16 0 0 1 224 120Z"
          />
          <circle cx="128" cy="128" r="28" fill="#FFFFFF" />
        </svg>
      </div>
    ),
    {
      width: cfg.dimension,
      height: cfg.dimension,
    },
  );
}
