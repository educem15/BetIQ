import { useEffect, useState } from "react";
import { Copy, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export default function AdminDashboardPage() {
  const [overview, setOverview] = useState(null);
  const [invites, setInvites] = useState([]);
  const [form, setForm] = useState({ email: "", role: "contractor", access_level: "trial_contractor", notes: "" });

  const refresh = async () => {
    try {
      const [overviewData, inviteData] = await Promise.all([api.getAdminOverview(), api.listAdminInvites()]);
      setOverview(overviewData);
      setInvites(inviteData.items || []);
    } catch (error) {
      console.error(error);
    }
  };

  useEffect(() => {
    refresh();
  }, []);

  const createInvite = async () => {
    try {
      const response = await api.createAdminInvite(form);
      await navigator.clipboard.writeText(response.invite_url);
      toast.success("Invite created and link copied.");
      setForm({ email: "", role: "contractor", access_level: "trial_contractor", notes: "" });
      refresh();
    } catch (error) {
      console.error(error);
      toast.error(error?.response?.data?.detail || "Could not create invite.");
    }
  };

  return (
    <div className="page-reveal bg-slate-50">
      <section className="border-b border-slate-200 bg-white py-10">
        <div className="content-shell space-y-3">
          <Badge className="rounded-full bg-slate-100 text-slate-700">Admin command center</Badge>
          <h1 className="text-5xl font-semibold text-slate-900 md:text-6xl" data-testid="admin-dashboard-heading">See what is happening inside the app and control trial access.</h1>
          <p className="max-w-4xl text-base leading-7 text-slate-600 md:text-lg">This dashboard is for product decisions: traffic, signups, measurements, quotes, messages, payments, invites, and where users are getting stuck.</p>
        </div>
      </section>

      <section className="section-shell">
        <div className="content-shell space-y-6">
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
            {overview ? [
              ["Page views", overview.funnel.page_views],
              ["Signups", overview.funnel.signups],
              ["Paid quotes", overview.funnel.paid_quotes],
              ["Open follow-ups", overview.messages.open_follow_ups],
            ].map(([label, value], index) => (
              <Card key={label} className="rounded-3xl border-slate-200 bg-white shadow-sm">
                <CardContent className="space-y-2 p-6">
                  <p className="text-xs uppercase tracking-[0.2em] text-slate-500" data-testid={`admin-summary-label-${index}`}>{label}</p>
                  <p className="text-4xl font-semibold text-slate-900" data-testid={`admin-summary-value-${index}`}>{value}</p>
                </CardContent>
              </Card>
            )) : null}
          </div>

          <div className="grid gap-6 xl:grid-cols-[0.7fr_1.3fr]">
            <Card className="rounded-[2rem] border-slate-200 bg-white shadow-sm">
              <CardContent className="space-y-5 p-6 md:p-8">
                <p className="eyebrow">Trial invites</p>
                <h2 className="text-3xl font-semibold text-slate-900">Send ready-app trial invites</h2>
                <div className="grid gap-4">
                  <Input value={form.email} onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))} placeholder="Invite email" data-testid="admin-invite-email-input" />
                  <div className="grid gap-3 sm:grid-cols-2">
                    <select value={form.role} onChange={(event) => setForm((current) => ({ ...current, role: event.target.value, access_level: event.target.value === "homeowner" ? "trial_homeowner" : "trial_contractor" }))} className="h-12 rounded-2xl border border-slate-200 px-4" data-testid="admin-invite-role-select">
                      <option value="homeowner">Homeowner trial</option>
                      <option value="contractor">Contractor trial</option>
                    </select>
                    <Input value={form.access_level} readOnly className="h-12 rounded-2xl" data-testid="admin-invite-access-input" />
                  </div>
                  <Textarea value={form.notes} onChange={(event) => setForm((current) => ({ ...current, notes: event.target.value }))} rows={4} placeholder="Optional notes for this invite" data-testid="admin-invite-notes-input" />
                  <Button className="rounded-full bg-slate-900 hover:bg-slate-800" onClick={createInvite} data-testid="admin-create-invite-button">Create invite link</Button>
                </div>
              </CardContent>
            </Card>

            <Card className="rounded-[2rem] border-slate-200 bg-white shadow-sm">
              <CardContent className="space-y-5 p-6 md:p-8">
                <p className="eyebrow">Operational metrics</p>
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {[['Homeowners', overview?.user_breakdown.homeowners], ['Contractors', overview?.user_breakdown.contractors], ['Trial users', overview?.user_breakdown.trial_users], ['Avg measurement confidence', overview?.measurement_health.average_confidence], ['Warnings logged', overview?.measurement_health.warnings_logged], ['Threads', overview?.messages.threads]].map(([label, value], index) => (
                    <div key={label} className="rounded-3xl border border-slate-200 bg-slate-50 p-5" data-testid={`admin-metric-card-${index}`}>
                      <p className="text-sm text-slate-500">{label}</p>
                      <p className="mt-2 text-3xl font-semibold text-slate-900">{value ?? 0}</p>
                    </div>
                  ))}
                </div>

                <div className="grid gap-6 lg:grid-cols-2">
                  <div className="space-y-3">
                    <h3 className="text-xl font-semibold text-slate-900">Top pages</h3>
                    {(overview?.page_views || []).map((item, index) => (
                      <div key={`${item.path}-${index}`} className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700" data-testid={`admin-page-view-row-${index}`}>
                        <span>{item.path}</span>
                        <span className="font-semibold text-slate-900">{item.views}</span>
                      </div>
                    ))}
                  </div>
                  <div className="space-y-3">
                    <h3 className="text-xl font-semibold text-slate-900">Feature readiness</h3>
                    {(overview?.feature_readiness?.ready_now || []).map((item, index) => (
                      <div key={`${item}-${index}`} className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700" data-testid={`admin-ready-item-${index}`}>{item}</div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card className="rounded-[2rem] border-slate-200 bg-white shadow-sm">
            <CardContent className="space-y-5 p-6 md:p-8">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="eyebrow">Invite history</p>
                  <h2 className="text-3xl font-semibold text-slate-900">Trial access list</h2>
                </div>
                <Badge className="rounded-full bg-blue-50 text-blue-700">Acceptance {overview?.invites?.acceptance_rate || 0}%</Badge>
              </div>
              <div className="grid gap-3">
                {invites.map((invite, index) => (
                  <div key={invite.id} className="flex flex-col gap-3 rounded-3xl border border-slate-200 bg-slate-50 p-5 md:flex-row md:items-center md:justify-between" data-testid={`admin-invite-row-${index}`}>
                    <div>
                      <p className="font-semibold text-slate-900">{invite.email}</p>
                      <p className="text-sm text-slate-600">{invite.role} · {invite.access_level} · {invite.status}</p>
                    </div>
                    <div className="flex gap-2">
                      <Button variant="outline" className="rounded-full" onClick={() => navigator.clipboard.writeText(`${window.location.origin}/invite/${invite.token}`)} data-testid={`admin-copy-invite-button-${index}`}>
                        <Copy className="mr-2 h-4 w-4" /> Copy link
                      </Button>
                      <Button asChild className="rounded-full bg-slate-900 hover:bg-slate-800" data-testid={`admin-open-invite-button-${index}`}>
                        <a href={`${window.location.origin}/invite/${invite.token}`} target="_blank" rel="noreferrer"><ExternalLink className="mr-2 h-4 w-4" /> Open</a>
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </section>
    </div>
  );
}