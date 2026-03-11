import { useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";

const materialThemes = {
  "Asphalt Shingle": { roof: "#334155", trim: "#f97316", label: "Best for cost-efficient installs" },
  Metal: { roof: "#2563eb", trim: "#94a3b8", label: "Best for premium durability" },
  Tile: { roof: "#b45309", trim: "#facc15", label: "Best for warm-climate curb appeal" },
};

export const RoofVisualizer3D = ({ initialMaterial = "Asphalt Shingle", title = "Lightweight 3D roof preview" }) => {
  const [material, setMaterial] = useState(initialMaterial);
  const [colorTone, setColorTone] = useState("Classic");

  const theme = useMemo(() => materialThemes[material] || materialThemes["Asphalt Shingle"], [material]);

  return (
    <div className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm" data-testid="roof-visualizer-3d-card">
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div>
          <p className="eyebrow">2.5D sales visual</p>
          <h3 className="text-3xl font-semibold text-slate-900" data-testid="roof-visualizer-heading">{title}</h3>
          <p className="mt-2 text-sm leading-6 text-slate-600">Use this to help homeowners compare look, feel, and upgrade direction before the final project conversation.</p>
        </div>
        <Badge className="w-fit rounded-full bg-orange-50 text-orange-700" data-testid="roof-visualizer-badge">3D-ready differentiator</Badge>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[0.95fr_1.05fr] lg:items-center">
        <div className="flex items-center justify-center rounded-[1.75rem] border border-slate-200 bg-[linear-gradient(180deg,#f8fafc_0%,#e2e8f0_100%)] p-8">
          <div className="[perspective:1200px]">
            <div className="relative h-56 w-72 [transform-style:preserve-3d] rotate-x-[18deg] -rotate-y-[20deg]">
              <div className="absolute bottom-0 left-10 h-28 w-52 rounded-b-[1.5rem] bg-slate-100 shadow-[0_40px_80px_-35px_rgba(15,23,42,0.5)]" />
              <div className="absolute bottom-20 left-6 h-24 w-28 rounded-tl-[1.25rem] rounded-br-[0.75rem] [transform:rotateY(-35deg)]" style={{ backgroundColor: theme.roof }} />
              <div className="absolute bottom-20 right-6 h-24 w-28 rounded-tr-[1.25rem] rounded-bl-[0.75rem] [transform:rotateY(35deg)]" style={{ backgroundColor: theme.roof }} />
              <div className="absolute bottom-10 left-[86px] h-14 w-24 rounded-xl border border-white/20 bg-white/80 backdrop-blur" style={{ boxShadow: `0 0 0 3px ${theme.trim}` }} />
              <div className="absolute bottom-2 left-16 h-18 w-40 rounded-2xl bg-white/60" />
            </div>
          </div>
        </div>

        <div className="space-y-5">
          <div className="grid gap-3 sm:grid-cols-3">
            {Object.keys(materialThemes).map((item) => (
              <button key={item} type="button" onClick={() => setMaterial(item)} className={`rounded-2xl border px-4 py-3 text-left text-sm font-medium transition-colors ${material === item ? "border-orange-300 bg-orange-50 text-slate-900" : "border-slate-200 bg-slate-50 text-slate-600"}`} data-testid={`roof-visualizer-material-${item.toLowerCase().replace(/\s+/g, "-")}`}>
                {item}
              </button>
            ))}
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            {["Classic", "Modern", "Premium"].map((item) => (
              <button key={item} type="button" onClick={() => setColorTone(item)} className={`rounded-2xl border px-4 py-3 text-sm font-medium transition-colors ${colorTone === item ? "border-slate-900 bg-slate-900 text-white" : "border-slate-200 bg-white text-slate-600"}`} data-testid={`roof-visualizer-tone-${item.toLowerCase()}`}>
                {item}
              </button>
            ))}
          </div>

          <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
            <p className="text-sm font-semibold text-slate-900" data-testid="roof-visualizer-selected-material">{material} · {colorTone}</p>
            <p className="mt-2 text-sm leading-6 text-slate-600">{theme.label}. This is the right type of 3D to use now: lightweight, fast, conversion-focused, and mobile-safe.</p>
          </div>
        </div>
      </div>
    </div>
  );
};