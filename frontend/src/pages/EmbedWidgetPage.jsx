import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function EmbedWidgetPage() {
  const { apiKey } = useParams();
  const navigate = useNavigate();
  const [widget, setWidget] = useState(null);
  const [address, setAddress] = useState("");

  useEffect(() => {
    api.getEmbedWidget(apiKey).then(setWidget).catch(console.error);
  }, [apiKey]);

  const startQuote = () => {
    localStorage.setItem("roofpro_embed_address", address);
    navigate(`/auth?role=homeowner&source=embed&api_key=${apiKey}`);
  };

  return (
    <div className="min-h-screen bg-slate-950 p-4 text-white">
      <div className="mx-auto flex min-h-[calc(100vh-2rem)] max-w-2xl flex-col justify-between rounded-[2rem] border border-white/10 bg-[linear-gradient(180deg,#0f172a_0%,#1e293b_100%)] p-6 shadow-[0_40px_120px_-45px_rgba(15,23,42,0.9)]">
        <div className="space-y-4">
          <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Embedded instant quote</p>
          <h1 className="text-4xl font-semibold">{widget?.company_name || "RoofPro partner"}</h1>
          <p className="text-sm leading-6 text-slate-300">{widget?.specialty || "Instant roof quote experience"}. Start with your address and continue in the secure RoofPro flow.</p>
        </div>
        <div className="space-y-4 rounded-[1.75rem] border border-white/10 bg-white/5 p-5">
          <Input value={address} onChange={(event) => setAddress(event.target.value)} placeholder="Enter your property address" className="h-12 rounded-2xl border-white/20 bg-white/10 text-white" data-testid="embed-address-input" />
          <Button className="w-full rounded-full bg-orange-600 hover:bg-orange-700" onClick={startQuote} data-testid="embed-start-quote-button">{widget?.cta || "Get a roof quote"}</Button>
        </div>
      </div>
    </div>
  );
}