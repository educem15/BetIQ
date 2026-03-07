import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CreditCard, Loader2, MessageSquareText, ShieldCheck, Star } from "lucide-react";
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
  years_in_business: 5,
  average_rating: 4.8,
  review_count: 12,
  insured_verified: true,
  license_number: "",
  company_story: "",
  gallery_images: "",
  review_highlights: "",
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
          years_in_business: workspaceData.profile.years_in_business ?? 0,
          average_rating: workspaceData.profile.average_rating ?? 4.8,
          review_count: workspaceData.profile.review_count ?? 0,
          insured_verified: workspaceData.profile.insured_verified ?? false,
          license_number: workspaceData.profile.license_number || "",
          company_story: workspaceData.profile.company_story || "",
          gallery_images: (workspaceData.profile.gallery_images || []).join(", "),
          review_highlights: (workspaceData.profile.review_highlights || []).join(" | "),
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
        years_in_business: Number(form.years_in_business),
        average_rating: Number(form.average_rating),
        review_count: Number(form.review_count),
        insured_verified: form.insured_verified,
        license_number: form.license_number,
        company_story: form.company_story,
        gallery_images: form.gallery_images.split(",").map((item) => item.trim()).filter(Boolean),
        review_highlights: form.review_highlights.split("|").map((item) => item.trim()).filter(Boolean),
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
                  ["years_in_business", "Years in business"],
                  ["average_rating", "Average rating"],
                  ["review_count", "Review count"],
                  ["license_number", "License number"],
                ].map(([key, label]) => (
                  <div key={key} className="space-y-2">
                    <label className="text-sm font-medium text-slate-700">{label}</label>
                    <Input value={form[key]} onChange={(event) => setForm((current) => ({ ...current, [key]: event.target.value }))} className="h-12 rounded-2xl" data-testid={`contractor-profile-input-${key.replace(/_/g, "-")}`} />
                  </div>
                ))}
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                <Button variant={form.financing_supported ? "default" : "outline"} className="rounded-2xl" onClick={() => setForm((current) => ({ ...current, financing_supported: !current.financing_supported }))} data-testid="contractor-profile-financing-button">
                  Financing supported: {form.financing_supported ? "Yes" : "No"}
                </Button>
                <Button variant={form.insured_verified ? "default" : "outline"} className="rounded-2xl" onClick={() => setForm((current) => ({ ...current, insured_verified: !current.insured_verified }))} data-testid="contractor-profile-insured-button">
                  Insurance verified: {form.insured_verified ? "Yes" : "No"}
                </Button>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700">Company story</label>
                <Textarea rows={5} value={form.company_story} onChange={(event) => setForm((current) => ({ ...current, company_story: event.target.value }))} className="rounded-3xl" data-testid="contractor-profile-company-story-textarea" />
              </div>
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
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">Gallery image URLs (comma separated)</label>
                  <Textarea rows={5} value={form.gallery_images} onChange={(event) => setForm((current) => ({ ...current, gallery_images: event.target.value }))} className="rounded-3xl" data-testid="contractor-profile-gallery-textarea" />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">Review highlights (separate with | )</label>
                  <Textarea rows={5} value={form.review_highlights} onChange={(event) => setForm((current) => ({ ...current, review_highlights: event.target.value }))} className="rounded-3xl" data-testid="contractor-profile-reviews-textarea" />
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
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5" data-testid="contractor-trust-rating-card">
                    <div className="flex items-center gap-2 text-amber-600"><Star className="h-4 w-4" /><span className="text-sm font-medium text-slate-900">{profile?.average_rating?.toFixed?.(1) || Number(form.average_rating).toFixed(1)} average rating</span></div>
                    <p className="mt-2 text-sm text-slate-600">{profile?.review_count ?? form.review_count} reviews</p>
                  </div>
                  <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5" data-testid="contractor-trust-insurance-card">
                    <div className="flex items-center gap-2 text-emerald-600"><ShieldCheck className="h-4 w-4" /><span className="text-sm font-medium text-slate-900">{profile?.insured_verified ? "Insurance verified" : "Insurance status pending"}</span></div>
                    <p className="mt-2 text-sm text-slate-600">License: {profile?.license_number || form.license_number || "Add license number"}</p>
                  </div>
                </div>
                {profile?.review_highlights?.length ? (
                  <div className="space-y-3">
                    {profile.review_highlights.map((highlight, index) => (
                      <div key={`${highlight}-${index}`} className="rounded-3xl border border-slate-200 bg-slate-50 p-4 text-sm leading-6 text-slate-700" data-testid={`contractor-review-highlight-${index}`}>
                        “{highlight}”
                      </div>
                    ))}
                  </div>
                ) : null}
                {profile?.gallery_images?.length ? (
                  <div className="grid grid-cols-3 gap-3" data-testid="contractor-gallery-preview-grid">
                    {profile.gallery_images.slice(0, 3).map((image, index) => (
                      <img key={`${image}-${index}`} src={image} alt={`Project ${index + 1}`} className="aspect-[4/3] w-full rounded-2xl object-cover object-center" />
                    ))}
                  </div>
                ) : null}
                {workspace?.latest_payment ? (
                  <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5 text-sm leading-6 text-slate-700" data-testid="contractor-latest-payment-card">
                    <p className="font-semibold text-slate-900">Latest payment snapshot</p>
                    <p className="mt-2">Package: {workspace.latest_payment.package_id}</p>
                    <p>Status: {workspace.latest_payment.payment_status}</p>
                    <p>Amount: ${workspace.latest_payment.amount}</p>
                  </div>
                ) : null}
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