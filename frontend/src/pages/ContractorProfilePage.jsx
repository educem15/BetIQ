import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CreditCard, Loader2, MessageSquareText } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

const getDefaultForm = (user) => ({
  company_name: "",
  contact_name: user?.name || "",
  email: user?.email || "",
  phone: "",
  website: "",
  service_country: "US",
  service_regions: "",
  materials: "Asphalt Shingle, Metal",
  specialty: "Residential reroofing",
  crew_size: 3,
  monthly_capacity: 12,
  financing_supported: false,
  certifications: "",
  value_props: "",
});

export default function ContractorProfilePage() {
  const navigate = useNavigate();
  const [workspace, setWorkspace] = useState(null);
  const [plans, setPlans] = useState(null);
  const [form, setForm] = useState(getDefaultForm(workspace?.user));
  const [saving, setSaving] = useState(false);

  const refreshWorkspace = async () => {
    try {
      const [workspaceData, planData] = await Promise.all([api.getContractorWorkspace(), api.getPlans()]);
      setWorkspace(workspaceData);
      setPlans(planData.contractor_plans);
      if (workspaceData.profile) {
        setForm({
          company_name: workspaceData.profile.company_name,
          contact_name: workspaceData.profile.contact_name,
          email: workspaceData.profile.email,
          phone: workspaceData.profile.phone,
          website: workspaceData.profile.website,
          service_country: workspaceData.profile.service_areas?.[0]?.country || "US",
          service_regions: workspaceData.profile.service_areas?.[0]?.regions?.join(", ") || "",
          materials: workspaceData.profile.materials.join(", "),
          specialty: workspaceData.profile.specialty,
          crew_size: workspaceData.profile.crew_size,
          monthly_capacity: workspaceData.profile.monthly_capacity,
          financing_supported: workspaceData.profile.financing_supported,
          certifications: workspaceData.profile.certifications.join(", "),
          value_props: workspaceData.profile.value_props.join(", "),
        });
      } else if (workspaceData.user) {
        setForm(getDefaultForm(workspaceData.user));
      }
    } catch (error) {
      console.error(error);
    }
  };

  useEffect(() => {
    refreshWorkspace();
  }, []);

  const profile = useMemo(() => workspace?.profile, [workspace]);

  const saveProfile = async () => {
    setSaving(true);
    try {
      await api.saveContractorWorkspace({
        company_name: form.company_name,
        contact_name: form.contact_name,
        email: form.email,
        phone: form.phone,
        website: form.website,
        service_areas: [{ country: form.service_country, regions: form.service_regions.split(",").map((item) => item.trim()).filter(Boolean) }],
        materials: form.materials.split(",").map((item) => item.trim()).filter(Boolean),
        specialty: form.specialty,
        crew_size: Number(form.crew_size),
        monthly_capacity: Number(form.monthly_capacity),
        financing_supported: form.financing_supported,
        certifications: form.certifications.split(",").map((item) => item.trim()).filter(Boolean),
        value_props: form.value_props.split(",").map((item) => item.trim()).filter(Boolean),
      });
      toast.success("Contractor profile saved.");
      refreshWorkspace();
    } catch (error) {
      console.error(error);
      toast.error("Could not save contractor profile.");
    } finally {
      setSaving(false);
    }
  };

  const startCheckout = async (packageId) => {
    if (!profile) {
      toast.error("Save your contractor profile first.");
      return;
    }

    try {
      const session = await api.startCheckout({
        package_id: packageId,
        entity_type: "contractor_subscription",
        entity_id: profile.id,
        return_path: "/dashboard",
      });
      window.location.href = session.url;
    } catch (error) {
      console.error(error);
      toast.error("Unable to open contractor checkout.");
    }
  };

  return (
    <div className="page-reveal bg-slate-50">
      <section className="border-b border-slate-200 bg-white py-10">
        <div className="content-shell flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-3">
            <Badge className="rounded-full bg-orange-50 px-4 py-1 text-orange-700" data-testid="contractor-profile-badge">Contractor profile</Badge>
            <h1 className="text-5xl font-semibold text-slate-900 md:text-6xl" data-testid="contractor-profile-heading">Build a profile homeowners can trust.</h1>
            <p className="max-w-3xl text-base leading-7 text-slate-600 md:text-lg">Your profile controls marketplace fit, visibility, and how confidently homeowners choose to contact you.</p>
          </div>
          <Button variant="outline" className="rounded-full" onClick={() => navigate("/messages")} data-testid="contractor-profile-messages-button">
            <MessageSquareText className="mr-2 h-4 w-4" /> Open messages
          </Button>
        </div>
      </section>

      <section className="section-shell">
        <div className="content-shell grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
          <Card className="rounded-[2rem] border-slate-200 bg-white shadow-sm">
            <CardContent className="space-y-6 p-6 md:p-8">
              <div>
                <p className="eyebrow">Profile details</p>
                <h2 className="text-3xl font-semibold text-slate-900">Show coverage, credibility, and response fit.</h2>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                {[
                  ["company_name", "Company name"],
                  ["contact_name", "Contact name"],
                  ["email", "Email"],
                  ["phone", "Phone"],
                  ["website", "Website"],
                  ["service_country", "Service country"],
                  ["service_regions", "Service regions"],
                  ["materials", "Materials"],
                  ["specialty", "Specialty"],
                  ["crew_size", "Crew size"],
                  ["monthly_capacity", "Monthly capacity"],
                ].map(([key, label]) => (
                  <div key={key} className="space-y-2">
                    <label className="text-sm font-medium text-slate-700">{label}</label>
                    <Input value={form[key]} onChange={(event) => setForm((current) => ({ ...current, [key]: event.target.value }))} className="h-12 rounded-2xl" data-testid={`contractor-profile-input-${key.replace(/_/g, "-")}`} />
                  </div>
                ))}
              </div>
              <Button variant={form.financing_supported ? "default" : "outline"} className="rounded-2xl" onClick={() => setForm((current) => ({ ...current, financing_supported: !current.financing_supported }))} data-testid="contractor-profile-financing-button">
                Financing supported: {form.financing_supported ? "Yes" : "No"}
              </Button>
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">Certifications</label>
                  <Textarea rows={5} value={form.certifications} onChange={(event) => setForm((current) => ({ ...current, certifications: event.target.value }))} className="rounded-3xl" data-testid="contractor-profile-certifications-textarea" />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">Value props</label>
                  <Textarea rows={5} value={form.value_props} onChange={(event) => setForm((current) => ({ ...current, value_props: event.target.value }))} className="rounded-3xl" data-testid="contractor-profile-value-props-textarea" />
                </div>
              </div>
              <Button className="rounded-full bg-orange-600 px-6 hover:bg-orange-700" onClick={saveProfile} disabled={saving} data-testid="contractor-profile-save-button">
                {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                Save contractor profile
              </Button>
            </CardContent>
          </Card>

          <div className="space-y-6">
            <Card className="rounded-[2rem] border-slate-200 bg-white shadow-sm">
              <CardContent className="space-y-4 p-6 md:p-8">
                <p className="eyebrow">Current state</p>
                <h2 className="text-3xl font-semibold text-slate-900">Profile and conversation summary</h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
                    <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Plan status</p>
                    <p className="mt-2 text-2xl font-semibold text-slate-900" data-testid="contractor-current-plan-status">{profile?.plan_status || "draft"}</p>
                  </div>
                  <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
                    <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Conversations</p>
                    <p className="mt-2 text-2xl font-semibold text-slate-900" data-testid="contractor-current-conversation-count">{workspace?.conversations?.length || 0}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {plans?.map((plan, index) => (
              <Card key={plan.id} className="rounded-[2rem] border-slate-200 bg-white shadow-sm">
                <CardContent className="space-y-4 p-6 md:p-8">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="eyebrow">{plan.billing_cycle}</p>
                      <h3 className="text-3xl font-semibold text-slate-900" data-testid={`contractor-plan-card-title-${index}`}>{plan.label}</h3>
                    </div>
                    <Badge className="rounded-full bg-slate-900 text-white" data-testid={`contractor-plan-card-price-${index}`}>${plan.checkout_amount}</Badge>
                  </div>
                  <p className="rounded-3xl border border-slate-200 bg-slate-50 p-4 text-sm leading-6 text-slate-700">{plan.highlight}</p>
                  <Button className="w-full rounded-full bg-slate-900 hover:bg-slate-800" onClick={() => startCheckout(plan.id)} data-testid={`contractor-plan-card-button-${index}`}>
                    <CreditCard className="mr-2 h-4 w-4" /> Activate {plan.label}
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}