import { useEffect, useMemo, useState } from "react";
import { Copy } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default function ApiEmbedPage() {
  const [workspace, setWorkspace] = useState(null);
  const [keys, setKeys] = useState([]);

  const refresh = async () => {
    try {
      const [workspaceData, keyData] = await Promise.all([api.getContractorWorkspace(), api.listContractorApiKeys()]);
      setWorkspace(workspaceData);
      setKeys(keyData.items || []);
    } catch (error) {
      console.error(error);
    }
  };

  useEffect(() => {
    refresh();
  }, []);

  const activeKey = useMemo(() => keys[0]?.api_key || "", [keys]);
  const iframeCode = activeKey ? `<iframe src="${window.location.origin}/widget/${activeKey}" width="100%" height="620" style="border:0;border-radius:24px;overflow:hidden" title="RoofPro Quote Widget"></iframe>` : "";

  const createKey = async () => {
    try {
      await api.createContractorApiKey();
      toast.success("Embed key created.");
      refresh();
    } catch (error) {
      toast.error(error?.response?.data?.detail || "You need an active monthly contractor plan.");
    }
  };

  return (
    <div className="page-reveal bg-slate-50">
      <section className="border-b border-slate-200 bg-white py-10">
        <div className="content-shell space-y-3">
          <Badge className="rounded-full bg-slate-100 text-slate-700">API & embed</Badge>
          <h1 className="text-5xl font-semibold text-slate-900 md:text-6xl" data-testid="api-embed-heading">Embed RoofPro on your website.</h1>
          <p className="max-w-3xl text-base leading-7 text-slate-600 md:text-lg">Active monthly contractor plans can generate an embed key and place the quote widget directly into their own site.</p>
        </div>
      </section>

      <section className="section-shell">
        <div className="content-shell grid gap-6 xl:grid-cols-[0.85fr_1.15fr]">
          <Card className="rounded-[2rem] border-slate-200 bg-white shadow-sm">
            <CardContent className="space-y-5 p-6 md:p-8">
              <p className="eyebrow">Eligibility</p>
              <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5 text-sm leading-7 text-slate-700" data-testid="api-embed-eligibility-card">
                <p>Plan status: <span className="font-semibold text-slate-900">{workspace?.profile?.plan_status || "draft"}</span></p>
                <p>Current plan: <span className="font-semibold text-slate-900">{workspace?.profile?.subscription_plan || "not active"}</span></p>
                <p>This menu is reserved for contractors on active monthly plans.</p>
              </div>
              <Button className="rounded-full bg-slate-900 hover:bg-slate-800" onClick={createKey} data-testid="api-create-key-button">Generate embed key</Button>
              {keys.map((item, index) => (
                <div key={item.id} className="rounded-3xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700" data-testid={`api-key-row-${index}`}>
                  <p className="font-semibold text-slate-900">{item.label}</p>
                  <p className="mt-1 break-all">{item.api_key}</p>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="rounded-[2rem] border-slate-200 bg-white shadow-sm">
            <CardContent className="space-y-5 p-6 md:p-8">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="eyebrow">Iframe snippet</p>
                  <h2 className="text-3xl font-semibold text-slate-900">Copy and paste into your website</h2>
                </div>
                {iframeCode ? <Button variant="outline" className="rounded-full" onClick={() => navigator.clipboard.writeText(iframeCode)} data-testid="api-copy-iframe-button"><Copy className="mr-2 h-4 w-4" /> Copy</Button> : null}
              </div>
              <pre className="overflow-x-auto rounded-3xl border border-slate-200 bg-slate-50 p-5 text-xs text-slate-700" data-testid="api-iframe-code-block">{iframeCode || "Generate an active key to unlock the embed code."}</pre>
              {activeKey ? <iframe src={`${window.location.origin}/widget/${activeKey}`} title="RoofPro widget preview" className="min-h-[620px] w-full rounded-[1.75rem] border border-slate-200" data-testid="api-widget-preview" /> : null}
            </CardContent>
          </Card>
        </div>
      </section>
    </div>
  );
}