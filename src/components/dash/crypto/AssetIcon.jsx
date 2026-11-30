import { cn } from "@/lib/utils";
import { assetMeta } from "@/lib/crypto-assets";

export function AssetIcon({ asset, size = 34, className }) {
  const meta = assetMeta(asset);
  return (
    <span
      aria-hidden="true"
      className={cn("grid shrink-0 place-items-center rounded-full font-semibold text-white", className)}
      style={{ width: size, height: size, backgroundColor: meta.color, fontSize: Math.round(size * 0.52) }}
    >
      {meta.glyph}
    </span>
  );
}