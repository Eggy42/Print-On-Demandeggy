import { Palette } from "lucide-react";
import type { Metadata } from "next";
import { Badge, Card, DemoTag, EmptyState, PageHeader } from "@/components/ui";
import { getDesigns } from "@/lib/data/queries";
import { relTime } from "@/lib/format";

export const metadata: Metadata = { title: "Design Studio" };

const STATUS_TONE = { generated: "neutral", shortlisted: "info", approved: "good", rejected: "critical" } as const;

/** Deterministic woven placeholder until real artwork exists (Phase 3). */
function Placeholder({ seed, label }: { seed: string; label: string }) {
  const h = [...seed].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  const hue = h % 360;
  return (
    <svg viewBox="0 0 120 120" className="h-full w-full" role="img" aria-label={`Placeholder for ${label}`}>
      <rect width="120" height="120" fill={`hsl(${hue} 30% 88%)`} />
      {Array.from({ length: 7 }, (_, i) => (
        <rect key={i} x="0" y={18 + i * 13} width="120" height="5" fill={`hsl(${(hue + i * 12) % 360} 45% ${55 + (i % 3) * 8}%)`} opacity="0.55" />
      ))}
      <circle cx="60" cy="60" r="22" fill={`hsl(${(hue + 40) % 360} 55% 45%)`} opacity="0.85" />
    </svg>
  );
}

export default async function StudioPage() {
  const rows = await getDesigns();
  return (
    <>
      <PageHeader
        eyebrow="Create"
        title="AI Design Studio"
        description="Original artwork generated for validated opportunities, with variations, print checks and approval status."
      />
      {rows.length === 0 ? (
        <Card>
          <EmptyState icon={<Palette className="size-5" />} title="No designs yet">
            Phase 3 connects Google Gemini to generate 5–10 original concepts per validated opportunity, checks print resolution and
            transparency, and stores everything in a reusable design library.
          </EmptyState>
        </Card>
      ) : (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">
          {rows.map(({ design: d, opportunityTitle }) => (
            <Card key={d.id} className="overflow-hidden">
              <div className="aspect-square bg-surface-2">
                {d.previewUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={d.previewUrl} alt={d.title} className="h-full w-full object-cover" />
                ) : (
                  <Placeholder seed={d.id} label={d.title} />
                )}
              </div>
              <div className="p-3">
                <p className="flex items-center gap-1.5 truncate text-sm font-semibold">
                  <span className="truncate">{d.title}</span>
                  {d.isDemo && <DemoTag />}
                </p>
                <p className="mt-0.5 truncate text-xs text-ink-3">{opportunityTitle ?? "No opportunity"}</p>
                <div className="mt-2 flex items-center justify-between gap-1">
                  <Badge tone={STATUS_TONE[d.status]}>{d.status}</Badge>
                  <span className="text-[11px] text-ink-3">{d.style ?? ""}</span>
                </div>
                <p className="mt-1 text-[11px] text-ink-3">{relTime(d.createdAt)}</p>
              </div>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
