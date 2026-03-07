import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowRight, CreditCard, MessageSquareText, Ruler, UserRound } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default function DashboardPage() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const [overview, setOverview] = useState(null);
  const [workspace, setWorkspace] = useState(null);
  const [pricing, setPricing] = useState(null);

  const refreshData = useCallback(async () => {
    try {
      const [overviewData, pricingData, workspaceData] = await Promise.all([
        api.getDashboardOverview(),
        api.getPricingIntelligence(),
        user?.role === "contractor" ? api.getContractorWorkspace() : api.getHomeownerWorkspace(),
      ]);
      setOverview(overviewData);
      setPricing(pricingData);
      setWorkspace(workspaceData);
    } catch (error) {
      console.error(error);
    }
  }, [user]);

  useEffect(() => {
    if (user) refreshData();
  }, [refreshData, user]);

  useEffect(() => {
    const sessionId = searchParams.get("session_id");
    if (!sessionId) return;
    const poll = async () => {
      try {
        const status = await api.getCheckoutStatus(sessionId);
        if (status.payment_status === "paid") {
          toast.success("Payment confirmed. Your workspace is updated.");
          refreshData();
        }
      } catch (error) {
        console.error(error);
      }
    };
    poll();
  }, [refreshData, searchParams]);

  const quickLinks = useMemo(() => {
    if (user?.role === "contractor") {
      return [
        { label: "Edit contractor profile", to: "/contractor/profile", icon: UserRound },
        { label: "Open messages", to: "/messages", icon: MessageSquareText },
        { label: "View pricing", to: "/pricing?role=contractor", icon: CreditCard },
      ];
    }
    return [
      { label: "Edit homeowner profile", to: "/homeowner/profile", icon: UserRound },
      { label: "Measure a roof", to: "/measure", icon: Ruler },
      { label: "Open messages", to: "/messages", icon: MessageSquareText },
    ];
  }, [user]);

  const primaryStatus = user?.role === "contractor" ? workspace?.profile?.plan_status || "draft" : workspace?.quotes?.[0]?.payment_status || "no quote yet";
  const primaryCount = user?.role === "contractor" ? workspace?.conversations?.length || 0 : workspace?.quotes?.length || 0;

  return (
    <div className="page-reveal bg-slate-50">
      <section className="border-b border-slate-200 bg-white py-10">
        <div className="content-shell flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-3">
            <Badge className="rounded-full bg-slate-100 px-4 py-1 text-slate-700" data-testid="dashboard-badge">Your workspace</Badge>
            <h1 className="text-5xl font-semibold text-slate-900 md:text-6xl" data-testid="dashboard-heading">Welcome back, {user?.name}.</h1>
            <p className="max-w-3xl text-base leading-7 text-slate-600 md:text-lg" data-testid="dashboard-description">This dashboard keeps your role-specific tools, secure conversations, profile quality, and marketplace context in one place.</p>
          </div>
          <Button asChild className="rounded-full bg-orange-600 hover:bg-orange-700" data-testid="dashboard-primary-cta">
            <Link to={user?.role === "contractor" ? "/contractor/profile" : "/measure"}>{user?.role === "contractor" ? "Complete contractor profile" : "Create a roof quote"}</Link>
          </Button>
        </div>
      </section>

      <section className="section-shell">
        <div className="content-shell grid gap-6 xl:grid-cols-[0.8fr_1.2fr]">
          <div className="space-y-6">
            <Card className="rounded-[2rem] border-slate-200 bg-slate-900 text-white shadow-[0_24px_70px_-36px_rgba(15,23,42,0.65)]">
              <CardContent className="space-y-5 p-6 md:p-8">
                <p className="eyebrow text-slate-400">Role status</p>
                <h2 className="text-3xl font-semibold" data-testid="workspace-role-heading">{user?.role === "contractor" ? "Contractor command center" : "Homeowner quote center"}</h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="rounded-3xl border border-white/10 bg-white/5 p-5"><p className="text-xs uppercase tracking-[0.2em] text-slate-400">Primary status</p><p className="mt-2 text-2xl font-semibold" data-testid="workspace-primary-status">{primaryStatus}</p></div>
                  <div className="rounded-3xl border border-white/10 bg-white/5 p-5"><p className="text-xs uppercase tracking-[0.2em] text-slate-400">Count</p><p className="mt-2 text-2xl font-semibold" data-testid="workspace-primary-count">{primaryCount}</p></div>
                </div>
              </CardContent>
            </Card>

            <Card className="rounded-[2rem] border-slate-200 bg-white shadow-sm">
              <CardContent className="space-y-4 p-6 md:p-8">
                <p className="eyebrow">Quick links</p>
                <div className="grid gap-3">
                  {quickLinks.map(({ label, to, icon: Icon }, index) => <Link key={label} to={to} className="flex items-center justify-between rounded-3xl border border-slate-200 bg-slate-50 p-4 text-slate-900 transition-colors hover:border-orange-200 hover:bg-orange-50" data-testid={`dashboard-quick-link-${index}`}><span className="flex items-center gap-3"><Icon className="h-4 w-4 text-orange-600" /> {label}</span><ArrowRight className="h-4 w-4" /></Link>)}
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6">
            <Card className="rounded-[2rem] border-slate-200 bg-white shadow-sm">
              <CardContent className="space-y-5 p-6 md:p-8">
                <div className="flex items-center justify-between gap-3">
                  <div><p className="eyebrow">Marketplace pulse</p><h2 className="text-3xl font-semibold text-slate-900">Live overview</h2></div>
                  <Badge className="rounded-full bg-blue-50 text-blue-700" data-testid="marketplace-overview-badge">US + Canada</Badge>
                </div>
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                  {overview?.summary_cards?.map((card, index) => <div key={card.label} className="rounded-3xl border border-slate-200 bg-slate-50 p-5" data-testid={`summary-card-${index}`}><p className="text-xs uppercase tracking-[0.2em] text-slate-500">{card.label}</p><p className="mt-2 text-3xl font-semibold text-slate-900">{card.value}</p><p className="mt-2 text-sm text-slate-600">{card.detail}</p></div>)}
                </div>
              </CardContent>
            </Card>

            <div className="grid gap-6 lg:grid-cols-2">
              <Card className="rounded-[2rem] border-slate-200 bg-white shadow-sm">
                <CardContent className="space-y-4 p-6 md:p-8">
                  <p className="eyebrow">Pricing intelligence</p>
                  <h2 className="text-3xl font-semibold text-slate-900">Benchmark visibility</h2>
                  <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5"><p className="text-sm text-slate-500">Roofle benchmark</p><p className="mt-2 text-3xl font-semibold text-slate-900" data-testid="dashboard-roofle-benchmark">${pricing?.roofle_benchmark?.monthly}</p></div>
                  <div className="rounded-3xl border border-orange-100 bg-orange-50 p-5"><p className="text-sm text-slate-500">Our contractor monthly</p><p className="mt-2 text-3xl font-semibold text-slate-900" data-testid="dashboard-our-pricing">${pricing?.recommended_pricing?.contractor_monthly}</p></div>
                </CardContent>
              </Card>

              <Card className="rounded-[2rem] border-slate-200 bg-white shadow-sm">
                <CardContent className="space-y-4 p-6 md:p-8">
                  <p className="eyebrow">Recent activity</p>
                  <h2 className="text-3xl font-semibold text-slate-900">What to do next</h2>
                  <div className="grid gap-3">
                    {(user?.role === "contractor" ? ["Complete your contractor profile to improve match quality.", "Activate a contractor plan to appear as a paid participant.", "Reply quickly once homeowners open the thread."] : ["Update your homeowner profile before measuring.", "Use the roof canvas to create a transparent measurement.", "Pay the homeowner fee to unlock contractor messaging."]).map((item, index) => <div key={item} className="rounded-3xl border border-slate-200 bg-slate-50 p-4 text-sm leading-6 text-slate-700" data-testid={`dashboard-next-step-${index}`}>{item}</div>)}
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}