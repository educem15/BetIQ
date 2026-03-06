import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";

const initialContractorForm = {
  company_name: "",
  contact_name: "",
  email: "",
  phone: "",
  website: "",
  service_regions: "Texas, Ontario",
  service_country: "US",
  materials: "Asphalt Shingle, Metal",
  specialty: "Residential reroofing",
  crew_size: 3,
  monthly_capacity: 18,
  financing_supported: true,
  certifications: "GAF Certified, Owens Corning Preferred",
  value_props: "Fast inspections, Financing help, Insurance support",
};

export default function DashboardPage() {
  const [searchParams] = useSearchParams();
  const [overview, setOverview] = useState(null);
  const [plans, setPlans] = useState(null);
  const [pricing, setPricing] = useState(null);
  const [latestQuote, setLatestQuote] = useState(null);
  const [contractorProfile, setContractorProfile] = useState(null);
  const [contractorForm, setContractorForm] = useState(initialContractorForm);
  const [saving, setSaving] = useState(false);

  const refreshData = async () => {
    try {
      const [overviewData, planData, pricingData] = await Promise.all([
        api.getDashboardOverview(),
        api.getPlans(),
        api.getPricingIntelligence(),
      ]);
      setOverview(overviewData);
      setPlans(planData);
      setPricing(pricingData);

      const quoteId = localStorage.getItem("roofpro_quote_id");
      const contractorId = localStorage.getItem("roofpro_contractor_id");
      if (quoteId) {
        const quote = await api.getQuote(quoteId);
        setLatestQuote(quote);
      }
      if (contractorId) {
        const contractor = await api.getContractorProfile(contractorId);
        setContractorProfile(contractor);
      }
    } catch (error) {
      console.error(error);
    }
  };

  useEffect(() => {
    refreshData();
  }, []);

  useEffect(() => {
    const sessionId = searchParams.get("session_id");
    if (!sessionId) {
      return;
    }

    let attempts = 0;
    const maxAttempts = 5;

    const poll = async () => {
      attempts += 1;
      try {
        const status = await api.getCheckoutStatus(sessionId);
        if (status.payment_status === "paid") {
          toast.success("Payment confirmed. Your dashboard is now updated.");
          refreshData();
          return;
        }
        if (attempts < maxAttempts) {
          setTimeout(poll, 2000);
        } else {
          toast.info("Payment status is still processing. Refresh shortly if needed.");
        }
      } catch (error) {
        console.error(error);
        toast.error("Could not refresh payment status.");
      }
    };

    poll();
  }, [searchParams]);

  const contractorPlanCards = useMemo(() => plans?.contractor_plans || [], [plans]);

  const saveContractorProfile = async () => {
    setSaving(true);
    try {
      const serviceAreas = [
        {
          country: contractorForm.service_country,
          regions: contractorForm.service_regions.split(",").map((item) => item.trim()).filter(Boolean),
        },
      ];
      const profile = await api.createContractorProfile({
        company_name: contractorForm.company_name,
        contact_name: contractorForm.contact_name,
        email: contractorForm.email,
        phone: contractorForm.phone,
        website: contractorForm.website,
        service_areas: serviceAreas,
        materials: contractorForm.materials.split(",").map((item) => item.trim()).filter(Boolean),
        specialty: contractorForm.specialty,
        crew_size: Number(contractorForm.crew_size),
        monthly_capacity: Number(contractorForm.monthly_capacity),
        financing_supported: contractorForm.financing_supported,
        certifications: contractorForm.certifications.split(",").map((item) => item.trim()).filter(Boolean),
        value_props: contractorForm.value_props.split(",").map((item) => item.trim()).filter(Boolean),
      });
      setContractorProfile(profile);
      localStorage.setItem("roofpro_contractor_id", profile.id);
      toast.success("Contractor profile saved. Choose a plan to activate routing.");
    } catch (error) {
      console.error(error);
      toast.error("Could not save the contractor profile.");
    } finally {
      setSaving(false);
    }
  };

  const startContractorCheckout = async (packageId) => {
    if (!contractorProfile) {
      toast.error("Save the contractor profile first.");
      return;
    }

    try {
      const session = await api.startCheckout({
        package_id: packageId,
        entity_type: "contractor_subscription",
        entity_id: contractorProfile.id,
        return_path: "/dashboard",
      });
      window.location.href = session.url;
    } catch (error) {
      console.error(error);
      toast.error("Unable to start contractor checkout.");
    }
  };

  return (
    <div className="page-reveal bg-slate-50">
      <section className="border-b border-slate-200 bg-white py-10">
        <div className="content-shell space-y-4">
          <Badge className="rounded-full bg-orange-50 px-4 py-1 text-orange-700" data-testid="dashboard-badge">
            Marketplace ops + pricing intelligence + contractor subscriptions
          </Badge>
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="space-y-3">
              <p className="eyebrow">Operations dashboard</p>
              <h1 className="text-5xl font-black text-slate-900 md:text-6xl" data-testid="dashboard-heading">
                Connect homeowners and roofing companies, and get paid in the middle.
              </h1>
              <p className="max-w-3xl text-base leading-7 text-slate-600 md:text-lg" data-testid="dashboard-description">
                This dashboard tracks the marketplace, saves the latest homeowner quote, manages contractor profiles,
                and keeps the benchmark pricing strategy visible for admin decisions.
              </p>
            </div>
            <Button asChild variant="outline" className="rounded-full" data-testid="dashboard-measure-link-button">
              <Link to="/measure">Create another roof quote</Link>
            </Button>
          </div>
        </div>
      </section>

      <section className="section-shell">
        <div className="content-shell">
          <Tabs defaultValue="overview" className="space-y-6">
            <TabsList className="grid w-full grid-cols-3 rounded-full bg-slate-200 p-1" data-testid="dashboard-tabs-list">
              <TabsTrigger value="overview" className="rounded-full" data-testid="dashboard-tab-overview">Overview</TabsTrigger>
              <TabsTrigger value="contractors" className="rounded-full" data-testid="dashboard-tab-contractors">Contractor studio</TabsTrigger>
              <TabsTrigger value="admin" className="rounded-full" data-testid="dashboard-tab-admin">Admin intelligence</TabsTrigger>
            </TabsList>

            <TabsContent value="overview" className="space-y-6">
              <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
                {overview?.summary_cards?.map((card, index) => (
                  <Card key={card.label} className="rounded-3xl border-slate-200 bg-white shadow-sm">
                    <CardContent className="space-y-3 p-6">
                      <p className="text-xs uppercase tracking-[0.2em] text-slate-500" data-testid={`summary-card-label-${index}`}>{card.label}</p>
                      <p className="text-4xl font-black text-slate-900" data-testid={`summary-card-value-${index}`}>{card.value}</p>
                      <p className="text-sm text-slate-600">{card.detail}</p>
                    </CardContent>
                  </Card>
                ))}
              </div>

              <div className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
                <Card className="rounded-[2rem] border-slate-200 bg-white shadow-sm">
                  <CardContent className="space-y-5 p-6 md:p-8">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="eyebrow">Latest homeowner quote</p>
                        <h2 className="text-3xl font-black text-slate-900">Most recent marketplace request</h2>
                      </div>
                      <Badge className="rounded-full bg-blue-50 text-blue-700" data-testid="latest-quote-status-badge">
                        {latestQuote?.payment_status || "No quote yet"}
                      </Badge>
                    </div>

                    {latestQuote ? (
                      <div className="space-y-4">
                        <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
                          <p className="text-sm uppercase tracking-[0.2em] text-slate-500">Preferred material</p>
                          <p className="mt-2 text-2xl font-black text-slate-900" data-testid="latest-quote-material-value">{latestQuote.preferred_material}</p>
                        </div>
                        <div className="grid gap-4 sm:grid-cols-2">
                          <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
                            <p className="text-sm uppercase tracking-[0.2em] text-slate-500">Budget</p>
                            <p className="mt-2 text-xl font-bold text-slate-900" data-testid="latest-quote-budget-value">{latestQuote.budget_range}</p>
                          </div>
                          <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
                            <p className="text-sm uppercase tracking-[0.2em] text-slate-500">Urgency</p>
                            <p className="mt-2 text-xl font-bold text-slate-900" data-testid="latest-quote-urgency-value">{latestQuote.urgency}</p>
                          </div>
                        </div>
                        <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
                          <p className="text-sm uppercase tracking-[0.2em] text-slate-500">Match count</p>
                          <p className="mt-2 text-3xl font-black text-slate-900" data-testid="latest-quote-match-count">{latestQuote.matches.length}</p>
                        </div>
                      </div>
                    ) : (
                      <div className="rounded-3xl border border-dashed border-slate-300 bg-slate-50 p-8 text-slate-600" data-testid="latest-quote-empty-state">
                        No homeowner quote has been created yet. Use the measurement flow to populate this dashboard.
                      </div>
                    )}
                  </CardContent>
                </Card>

                <Card className="rounded-[2rem] border-slate-200 bg-white shadow-sm">
                  <CardContent className="space-y-5 p-6 md:p-8">
                    <div>
                      <p className="eyebrow">Featured supply regions</p>
                      <h2 className="text-3xl font-black text-slate-900">Where contractor density is strongest</h2>
                    </div>
                    <div className="grid gap-4">
                      {overview?.top_regions?.map((region, index) => (
                        <div key={region.region} className="flex items-center justify-between rounded-3xl border border-slate-200 bg-slate-50 p-4" data-testid={`top-region-row-${index}`}>
                          <div>
                            <p className="font-semibold text-slate-900">{region.region}</p>
                            <p className="text-sm text-slate-500">Active contractor coverage</p>
                          </div>
                          <p className="text-2xl font-black text-slate-900">{region.contractor_count}</p>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="contractors" className="space-y-6">
              <div className="grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
                <Card className="rounded-[2rem] border-slate-200 bg-white shadow-sm">
                  <CardContent className="space-y-6 p-6 md:p-8">
                    <div className="space-y-3">
                      <p className="eyebrow">Contractor onboarding</p>
                      <h2 className="text-3xl font-black text-slate-900">Create the contractor profile that powers matching.</h2>
                    </div>

                    <div className="grid gap-4 md:grid-cols-2">
                      {[
                        ["company_name", "Company name"],
                        ["contact_name", "Contact name"],
                        ["email", "Email"],
                        ["phone", "Phone"],
                        ["website", "Website"],
                        ["service_country", "Service country"],
                        ["service_regions", "Service states / provinces"],
                        ["materials", "Materials"],
                        ["specialty", "Specialty"],
                        ["crew_size", "Crew size"],
                        ["monthly_capacity", "Monthly capacity"],
                      ].map(([key, label]) => (
                        <div key={key} className="space-y-2">
                          <label className="text-sm font-medium text-slate-700" htmlFor={key}>{label}</label>
                          <Input
                            id={key}
                            value={contractorForm[key]}
                            onChange={(event) => setContractorForm((current) => ({ ...current, [key]: event.target.value }))}
                            className="h-12 rounded-2xl border-slate-300"
                            data-testid={`contractor-input-${key.replace(/_/g, "-")}`}
                          />
                        </div>
                      ))}
                    </div>

                    <div className="grid gap-4 md:grid-cols-2">
                      <Button
                        variant={contractorForm.financing_supported ? "default" : "outline"}
                        className="h-12 rounded-2xl"
                        onClick={() => setContractorForm((current) => ({ ...current, financing_supported: !current.financing_supported }))}
                        data-testid="contractor-financing-toggle-button"
                      >
                        Financing supported: {contractorForm.financing_supported ? "Yes" : "No"}
                      </Button>
                    </div>

                    <div className="grid gap-4 md:grid-cols-2">
                      <div className="space-y-2">
                        <label className="text-sm font-medium text-slate-700" htmlFor="certifications">Certifications</label>
                        <Textarea
                          id="certifications"
                          rows={5}
                          value={contractorForm.certifications}
                          onChange={(event) => setContractorForm((current) => ({ ...current, certifications: event.target.value }))}
                          className="rounded-3xl border-slate-300"
                          data-testid="contractor-certifications-textarea"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-sm font-medium text-slate-700" htmlFor="value_props">Value props</label>
                        <Textarea
                          id="value_props"
                          rows={5}
                          value={contractorForm.value_props}
                          onChange={(event) => setContractorForm((current) => ({ ...current, value_props: event.target.value }))}
                          className="rounded-3xl border-slate-300"
                          data-testid="contractor-value-props-textarea"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-3">
                      <Button className="rounded-full bg-orange-500 px-6 hover:bg-orange-600" onClick={saveContractorProfile} disabled={saving} data-testid="save-contractor-profile-button">
                        {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                        Save contractor profile
                      </Button>
                      {contractorProfile ? (
                        <Badge className="rounded-full bg-green-50 px-4 py-1 text-green-700" data-testid="contractor-profile-saved-badge">
                          Profile saved: {contractorProfile.company_name}
                        </Badge>
                      ) : null}
                    </div>
                  </CardContent>
                </Card>

                <div className="space-y-6">
                  {contractorPlanCards.map((plan, index) => (
                    <Card key={plan.id} className="rounded-[2rem] border-slate-200 bg-white shadow-sm">
                      <CardContent className="space-y-5 p-6 md:p-8">
                        <div className="flex items-center justify-between gap-3">
                          <div>
                            <p className="eyebrow">{plan.billing_cycle}</p>
                            <h3 className="text-3xl font-black text-slate-900" data-testid={`contractor-plan-title-${index}`}>{plan.label}</h3>
                          </div>
                          <Badge className="rounded-full bg-blue-50 text-blue-700" data-testid={`contractor-plan-price-${index}`}>
                            ${plan.price}
                          </Badge>
                        </div>

                        <div className="rounded-3xl border border-slate-200 bg-slate-50 p-4 text-sm leading-6 text-slate-600">
                          <p className="font-semibold text-slate-900">{plan.highlight}</p>
                          <p>
                            {plan.billing_cycle === "monthly"
                              ? `Due today: $${plan.checkout_amount} (includes first month + $${plan.setup_fee} setup)`
                              : `Due today: $${plan.checkout_amount}`}
                          </p>
                        </div>

                        <ul className="space-y-3 text-sm leading-6 text-slate-600">
                          {plan.features.map((feature, featureIndex) => (
                            <li key={feature} className="flex gap-3" data-testid={`contractor-plan-feature-${index}-${featureIndex}`}>
                              <span className="mt-2 h-2 w-2 rounded-full bg-orange-500" />
                              <span>{feature}</span>
                            </li>
                          ))}
                        </ul>

                        <Button className="w-full rounded-full bg-slate-900 hover:bg-slate-800" onClick={() => startContractorCheckout(plan.id)} data-testid={`contractor-plan-pay-button-${index}`}>
                          Pay activation amount
                        </Button>
                      </CardContent>
                    </Card>
                  ))}

                  {contractorProfile ? (
                    <Card className="rounded-[2rem] border-green-200 bg-green-50 shadow-none">
                      <CardContent className="space-y-3 p-6">
                        <p className="eyebrow text-green-700">Current profile state</p>
                        <p className="text-2xl font-black text-slate-900" data-testid="current-contractor-company-name">{contractorProfile.company_name}</p>
                        <p className="text-sm text-slate-700" data-testid="current-contractor-plan-status">Plan status: {contractorProfile.plan_status}</p>
                        <p className="text-sm text-slate-700" data-testid="current-contractor-active-until">
                          Active until: {contractorProfile.subscription_active_until || "Not activated yet"}
                        </p>
                      </CardContent>
                    </Card>
                  ) : null}
                </div>
              </div>
            </TabsContent>

            <TabsContent value="admin" className="space-y-6">
              <div className="grid gap-6 xl:grid-cols-[1fr_1fr]">
                <Card className="rounded-[2rem] border-slate-200 bg-white shadow-sm">
                  <CardContent className="space-y-5 p-6 md:p-8">
                    <div>
                      <p className="eyebrow">Competitor benchmark</p>
                      <h2 className="text-3xl font-black text-slate-900">Roofle vs our pricing position</h2>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
                        <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Roofle monthly</p>
                        <p className="mt-2 text-4xl font-black text-slate-900" data-testid="admin-roofle-monthly-value">${pricing?.roofle_benchmark.monthly}</p>
                        <p className="text-sm text-slate-600">Setup fee ${pricing?.roofle_benchmark.setup_fee}</p>
                      </div>
                      <div className="rounded-3xl border border-blue-200 bg-blue-50 p-5">
                        <p className="text-xs uppercase tracking-[0.2em] text-blue-700">Our monthly</p>
                        <p className="mt-2 text-4xl font-black text-slate-900" data-testid="admin-our-monthly-value">${pricing?.recommended_pricing.contractor_monthly}</p>
                        <p className="text-sm text-slate-600">Setup fee ${pricing?.recommended_pricing.contractor_setup}</p>
                      </div>
                    </div>
                    <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5 text-sm leading-7 text-slate-600">
                      <p className="font-semibold text-slate-900">Why this works</p>
                      <ul className="mt-3 space-y-2">
                        {pricing?.why_this_model?.map((reason, index) => (
                          <li key={reason} data-testid={`admin-why-model-item-${index}`}>• {reason}</li>
                        ))}
                      </ul>
                    </div>
                  </CardContent>
                </Card>

                <Card className="rounded-[2rem] border-slate-200 bg-white shadow-sm">
                  <CardContent className="space-y-5 p-6 md:p-8">
                    <div>
                      <p className="eyebrow">Profitability playbook</p>
                      <h2 className="text-3xl font-black text-slate-900">Recommended monetization stack</h2>
                    </div>
                    <div className="grid gap-4">
                      {overview?.profit_playbook?.map((item, index) => (
                        <div key={item} className="rounded-3xl border border-slate-200 bg-slate-50 p-5" data-testid={`profit-playbook-card-${index}`}>
                          <p className="text-base leading-7 text-slate-700">{item}</p>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </section>
    </div>
  );
}