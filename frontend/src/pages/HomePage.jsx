import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ChartNoAxesColumn, Hammer, MapPinned, ShieldCheck } from "lucide-react";
import { api } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

const heroImage =
  "https://images.unsplash.com/photo-1674200861576-bd10243fbdc7?crop=entropy&cs=srgb&fm=jpg&q=85";
const contractorImage =
  "https://images.unsplash.com/photo-1681049400158-0ff6249ac315?crop=entropy&cs=srgb&fm=jpg&q=85";

export default function HomePage() {
  const [research, setResearch] = useState(null);
  const [plans, setPlans] = useState(null);
  const [contractors, setContractors] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadPage = async () => {
      try {
        const [researchData, plansData, featuredContractors] = await Promise.all([
          api.getResearchSummary(),
          api.getPlans(),
          api.getFeaturedContractors(),
        ]);
        setResearch(researchData);
        setPlans(plansData);
        setContractors(featuredContractors);
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };

    loadPage();
  }, []);

  const monthlySavings = plans
    ? plans.roofle_benchmark.monthly - plans.contractor_plans[0].price
    : 0;

  return (
    <div className="page-reveal">
      <section className="section-shell border-b border-slate-200 bg-white">
        <div className="content-shell grid items-center gap-10 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="space-y-7">
            <Badge className="rounded-full bg-blue-50 px-4 py-1 text-blue-700" data-testid="hero-badge">
              Roofle researched. Weak points identified. Better product path defined.
            </Badge>
            <div className="space-y-5">
              <p className="eyebrow" data-testid="hero-eyebrow">Manual-correction marketplace for US + Canada</p>
              <h1 className="text-5xl font-black leading-none text-slate-900 md:text-6xl" data-testid="hero-heading">
                A better Roofle competitor that measures roofs with more trust and monetizes the match.
              </h1>
              <p className="max-w-2xl text-base leading-7 text-slate-600 md:text-lg" data-testid="hero-description">
                RoofPro replaces fragile geolocation-first quoting with address search, guided roof outlining,
                homeowner need capture, contractor matching, and a pricing model built to undercut Roofle by 30%.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <Button asChild className="rounded-full bg-orange-500 px-6 py-6 text-base hover:bg-orange-600" data-testid="hero-primary-cta">
                <Link to="/measure">
                  Start a roof quote
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
              <Button asChild variant="outline" className="rounded-full px-6 py-6 text-base" data-testid="hero-secondary-cta">
                <Link to="/dashboard">See the marketplace model</Link>
              </Button>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              {[
                {
                  label: "Roofle benchmark",
                  value: plans ? `$${plans.roofle_benchmark.monthly}/mo + $${plans.roofle_benchmark.setup_fee}` : "Loading",
                  detail: "Monthly + setup from Roofle pricing page",
                },
                {
                  label: "Your monthly edge",
                  value: plans ? `$${monthlySavings} saved / contractor` : "Loading",
                  detail: "30% lower than their monthly plan",
                },
                {
                  label: "Homeowner fee",
                  value: plans ? `$${plans.homeowner_packages[0].price}` : "Loading",
                  detail: "Low-friction seriousness filter",
                },
              ].map((item, index) => (
                <Card key={item.label} className="rounded-3xl border-slate-200 shadow-sm stagger-rise" style={{ animationDelay: `${index * 90}ms` }}>
                  <CardContent className="space-y-2 p-5">
                    <p className="text-sm uppercase tracking-[0.2em] text-slate-500" data-testid={`hero-stat-label-${index}`}>
                      {item.label}
                    </p>
                    <p className="text-3xl font-black text-slate-900" data-testid={`hero-stat-value-${index}`}>
                      {item.value}
                    </p>
                    <p className="text-sm text-slate-600">{item.detail}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>

          <div className="relative overflow-hidden rounded-[2rem] border border-slate-200 bg-slate-100 shadow-xl shadow-slate-900/10" data-testid="hero-image-panel">
            <img src={heroImage} alt="Modern house roof" className="aspect-[4/5] w-full object-cover object-center" />
            <div className="absolute inset-x-4 bottom-4 rounded-[1.5rem] border border-white/50 bg-white/90 p-4 backdrop-blur-sm">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Measurement confidence</p>
                  <p className="text-3xl font-black text-slate-900" data-testid="hero-confidence-value">92%</p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Marketplace model</p>
                  <p className="text-sm font-medium text-slate-900" data-testid="hero-marketplace-value">
                    Contractor subscription + homeowner match fee
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section-shell surface-dots border-b border-slate-200">
        <div className="content-shell space-y-10">
          <div className="max-w-3xl space-y-4">
            <p className="eyebrow">Research summary</p>
            <h2 className="text-4xl font-bold text-slate-900 md:text-5xl">What Roofle gets right, and where this rebuild wins.</h2>
            <p className="text-base leading-7 text-slate-600 md:text-lg">
              I researched Roofle’s public positioning, product flow, and pricing. The biggest issue is over-reliance on
              instant location-based measurement without enough user correction or transparent input controls.
            </p>
          </div>

          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
            {loading
              ? Array.from({ length: 4 }).map((_, index) => <Skeleton key={index} className="h-56 rounded-3xl" />)
              : research?.issues_found.map((issue, index) => {
                  const issueIcons = [MapPinned, ShieldCheck, ChartNoAxesColumn, Hammer];
                  const Icon = issueIcons[index] || ShieldCheck;
                  return (
                    <Card key={issue.title} className="rounded-3xl border-slate-200 bg-white shadow-sm">
                      <CardContent className="space-y-4 p-6">
                        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-900 text-white">
                          <Icon className="h-5 w-5" />
                        </div>
                        <div className="space-y-3">
                          <h3 className="text-2xl font-bold text-slate-900" data-testid={`research-card-title-${index}`}>
                            {issue.title}
                          </h3>
                          <p className="text-sm leading-6 text-slate-600" data-testid={`research-card-detail-${index}`}>
                            {issue.detail}
                          </p>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
          </div>
        </div>
      </section>

      <section className="section-shell border-b border-slate-200 bg-white">
        <div className="content-shell grid gap-8 lg:grid-cols-[0.92fr_1.08fr]">
          <div className="overflow-hidden rounded-[2rem] border border-slate-200 bg-slate-100 shadow-xl shadow-slate-900/10" data-testid="contractor-image-card">
            <img src={contractorImage} alt="Contractors at work" className="aspect-[4/3] h-full w-full object-cover object-center" />
          </div>
          <div className="grid gap-5 md:grid-cols-2">
            {[
              {
                title: "For homeowners",
                points: [
                  "Capture urgency, financing, budget, material preference, and property type",
                  "Show a measurement workspace instead of a black-box instant estimate",
                  "Use a low fee to unlock serious contractor matches",
                ],
              },
              {
                title: "For contractors",
                points: [
                  "Monthly subscription is priced 30% below Roofle’s benchmark",
                  "Lead quality improves because homeowner data is richer",
                  "Service areas, materials, and certifications shape match scoring",
                ],
              },
              {
                title: "For your business",
                points: [
                  "Hybrid monetization protects margins from weak lead volume months",
                  "Priority routing and annual plans create upsell space",
                  "Admin intelligence keeps competitor pricing visible inside the product",
                ],
              },
              {
                title: "For mobile app expansion",
                points: [
                  "Wizard-driven flows already fit mobile screens",
                  "Contractor dashboards are card-based and install-friendly",
                  "Checkout and measurement logic are API-first for future apps",
                ],
              },
            ].map((block, index) => (
              <Card key={block.title} className="rounded-3xl border-slate-200 bg-slate-50 shadow-none">
                <CardContent className="space-y-4 p-6">
                  <h3 className="text-2xl font-bold text-slate-900" data-testid={`audience-card-title-${index}`}>
                    {block.title}
                  </h3>
                  <ul className="space-y-3 text-sm leading-6 text-slate-600">
                    {block.points.map((point, pointIndex) => (
                      <li key={point} className="flex gap-3" data-testid={`audience-card-point-${index}-${pointIndex}`}>
                        <span className="mt-2 h-2 w-2 rounded-full bg-orange-500" />
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="section-shell border-b border-slate-200 bg-slate-950 text-white">
        <div className="content-shell space-y-8">
          <div className="max-w-3xl space-y-4">
            <p className="eyebrow text-slate-400">Monetization system</p>
            <h2 className="text-4xl font-bold md:text-5xl">Charge less than Roofle, but monetize more intelligently.</h2>
            <p className="text-base leading-7 text-slate-300 md:text-lg">
              The best profitability move is not just copying their subscription. It is pairing contractor plans with a
              small homeowner seriousness fee and a priority-routing upgrade.
            </p>
          </div>

          <div className="grid gap-5 lg:grid-cols-3">
            {loading
              ? Array.from({ length: 3 }).map((_, index) => <Skeleton key={index} className="h-56 rounded-3xl bg-slate-800" />)
              : [
                  {
                    title: "Roofle benchmark",
                    value: `$${plans.roofle_benchmark.monthly}/mo + $${plans.roofle_benchmark.setup_fee} setup`,
                    detail: `$${plans.roofle_benchmark.annual}/yr annual plan`,
                    tone: "border-slate-700 bg-slate-900",
                  },
                  {
                    title: plans.contractor_plans[0].label,
                    value: `$${plans.contractor_plans[0].price}/mo + $${plans.contractor_plans[0].setup_fee} setup`,
                    detail: plans.contractor_plans[0].highlight,
                    tone: "border-blue-500/30 bg-blue-500/10",
                  },
                  {
                    title: plans.homeowner_packages[0].label,
                    value: `$${plans.homeowner_packages[0].price} fee`,
                    detail: "Filters low-intent traffic and funds concierge-quality matching.",
                    tone: "border-orange-500/30 bg-orange-500/10",
                  },
                ].map((plan, index) => (
                  <Card key={plan.title} className={`rounded-3xl text-white shadow-none ${plan.tone}`}>
                    <CardContent className="space-y-4 p-6">
                      <p className="text-sm uppercase tracking-[0.2em] text-slate-300" data-testid={`pricing-card-title-${index}`}>
                        {plan.title}
                      </p>
                      <p className="text-4xl font-black" data-testid={`pricing-card-value-${index}`}>{plan.value}</p>
                      <p className="text-sm leading-6 text-slate-300">{plan.detail}</p>
                    </CardContent>
                  </Card>
                ))}
          </div>
        </div>
      </section>

      <section className="section-shell bg-white">
        <div className="content-shell space-y-8">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div className="max-w-3xl space-y-4">
              <p className="eyebrow">Marketplace preview</p>
              <h2 className="text-4xl font-bold text-slate-900 md:text-5xl">Featured contractors already seeded into the marketplace.</h2>
            </div>
            <Button asChild variant="outline" className="rounded-full" data-testid="featured-contractors-cta">
              <Link to="/dashboard">Open contractor marketplace</Link>
            </Button>
          </div>

          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
            {loading
              ? Array.from({ length: 4 }).map((_, index) => <Skeleton key={index} className="h-56 rounded-3xl" />)
              : contractors.map((contractor, index) => (
                  <Card key={contractor.id} className="rounded-3xl border-slate-200 bg-slate-50 shadow-none">
                    <CardContent className="space-y-4 p-6">
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <p className="text-xl font-bold text-slate-900" data-testid={`featured-contractor-name-${index}`}>
                            {contractor.company_name}
                          </p>
                          <p className="text-sm text-slate-500">{contractor.specialty}</p>
                        </div>
                        <Badge variant="outline" className="rounded-full border-slate-300 text-slate-700" data-testid={`featured-contractor-plan-${index}`}>
                          {contractor.plan_status}
                        </Badge>
                      </div>
                      <div className="space-y-2 text-sm text-slate-600">
                        <p data-testid={`featured-contractor-region-${index}`}>
                          {contractor.service_areas.map((area) => area.regions.join(", ")).join(" • ")}
                        </p>
                        <p data-testid={`featured-contractor-materials-${index}`}>{contractor.materials.join(" • ")}</p>
                        <p data-testid={`featured-contractor-capacity-${index}`}>
                          Capacity: {contractor.monthly_capacity} roof jobs / month
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                ))}
          </div>
        </div>
      </section>
    </div>
  );
}