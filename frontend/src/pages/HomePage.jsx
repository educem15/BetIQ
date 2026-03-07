import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ChartNoAxesColumn, Eye, Hammer, MapPinned, MessageSquareText, ShieldCheck, Sparkles } from "lucide-react";
import { api } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

const heroImage = "https://images.pexels.com/photos/280229/pexels-photo-280229.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940";
const contractorImage = "https://images.unsplash.com/photo-1726589004565-bedfba94d3a2?crop=entropy&cs=srgb&fm=jpg&q=85";
const homeownerImage = "https://images.unsplash.com/photo-1758523671531-75bd8a19e63b?crop=entropy&cs=srgb&fm=jpg&q=85";

export default function HomePage() {
  const [research, setResearch] = useState(null);
  const [contractors, setContractors] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadPage = async () => {
      try {
        const [researchData, featuredContractors] = await Promise.all([
          api.getResearchSummary(),
          api.getFeaturedContractors(),
        ]);
        setResearch(researchData);
        setContractors(featuredContractors);
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };

    loadPage();
  }, []);

  return (
    <div className="page-reveal bg-white">
      <section className="relative overflow-hidden border-b border-slate-200 bg-white">
        <div className="absolute inset-x-0 top-0 h-64 bg-[radial-gradient(circle_at_top,rgba(234,88,12,0.15),transparent_60%)]" />
        <div className="content-shell section-shell relative grid items-center gap-12 lg:grid-cols-[1.05fr_0.95fr]">
          <div className="space-y-7">
            <Badge className="rounded-full border border-orange-100 bg-orange-50 px-4 py-1 text-orange-700" data-testid="hero-badge">
              Secure, transparent roof quoting for homeowners and contractors
            </Badge>
            <div className="space-y-5">
              <p className="eyebrow" data-testid="hero-eyebrow">Built for US + Canada roofing connections</p>
              <h1 className="text-5xl font-semibold leading-tight text-slate-900 md:text-6xl" data-testid="hero-heading">
                We measure roofs with more clarity, explain every step, and turn trusted matches into real conversations.
              </h1>
              <p className="max-w-2xl text-base leading-7 text-slate-600 md:text-lg" data-testid="hero-description">
                RoofPro gives homeowners a clean quoting journey and gives contractors qualified opportunities. The
                experience is built around transparent roof outlining, role-based pricing, secure messaging, and
                profile-first matching instead of black-box geolocation guesses.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <Button asChild className="rounded-full bg-slate-900 px-6 py-6 text-base hover:bg-slate-800" data-testid="hero-primary-cta">
                <Link to="/auth?role=homeowner">
                  I need a roof quote
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
              <Button asChild className="rounded-full bg-orange-600 px-6 py-6 text-base hover:bg-orange-700" data-testid="hero-contractor-cta">
                <Link to="/auth?role=contractor">I’m a contractor</Link>
              </Button>
              <Button asChild variant="outline" className="rounded-full px-6 py-6 text-base" data-testid="hero-secondary-cta">
                <Link to="/pricing">See pricing & roles</Link>
              </Button>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              {[
                {
                  label: "Accuracy",
                  value: "Manual correction",
                  detail: "Users can refine the roof shape instead of trusting a blind instant guess.",
                },
                {
                  label: "Security",
                  value: "Role-based access",
                  detail: "Profiles, login, and gated messaging keep the conversation controlled and trustworthy.",
                },
                {
                  label: "Transparency",
                  value: "What we do + how",
                  detail: "The landing flow clearly explains the journey, pricing separation, and communication rules.",
                },
              ].map((item, index) => (
                <Card key={item.label} className="rounded-3xl border-slate-100 bg-white shadow-[0_12px_40px_-24px_rgba(15,23,42,0.35)]">
                  <CardContent className="space-y-2 p-5">
                    <p className="text-sm uppercase tracking-[0.2em] text-slate-500" data-testid={`hero-stat-label-${index}`}>
                      {item.label}
                    </p>
                    <p className="text-2xl font-semibold text-slate-900" data-testid={`hero-stat-value-${index}`}>
                      {item.value}
                    </p>
                    <p className="text-sm text-slate-600">{item.detail}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>

          <div className="relative overflow-hidden rounded-[2rem] border border-slate-200 bg-slate-100 shadow-[0_24px_70px_-36px_rgba(15,23,42,0.45)]" data-testid="hero-image-panel">
            <img src={heroImage} alt="Modern house roof" className="aspect-[4/5] w-full object-cover object-center" />
            <div className="absolute inset-x-4 bottom-4 rounded-[1.5rem] border border-white/60 bg-white/90 p-4 backdrop-blur-sm">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Messaging rule</p>
                  <p className="text-xl font-semibold text-slate-900" data-testid="hero-confidence-value">Homeowners start, contractors reply</p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Trust layer</p>
                  <p className="text-sm font-medium text-slate-900" data-testid="hero-marketplace-value">
                    Specific profiles, secure login, and transparent workflow visibility
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section-shell border-b border-slate-200 bg-slate-50">
        <div className="content-shell space-y-10">
          <div className="max-w-3xl space-y-4">
            <p className="eyebrow">What we do</p>
            <h2 className="text-4xl font-semibold text-slate-900 md:text-5xl">A clearer, safer journey from roof interest to contractor connection.</h2>
            <p className="text-base leading-7 text-slate-600 md:text-lg">
              The product is designed around clarity. Homeowners understand how measurements are created. Contractors see
              where their leads come from. Both sides work through secure profiles and controlled messaging.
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
                  "Build a detailed property and project profile before asking for help",
                  "See how the roof is measured through guided outline tools",
                  "Message matched contractors from one secure inbox after starting the conversation",
                ],
              },
              {
                title: "For contractors",
                points: [
                  "Receive richer homeowner context before spending time on follow-up",
                  "Reply only after a homeowner initiates, keeping outreach more trusted",
                  "Use a profile that highlights coverage, specialties, certifications, and fit",
                ],
              },
              {
                title: "How it works",
                points: [
                  "1. User chooses their role and creates a secure account",
                  "2. Homeowner builds a profile, measures the roof, and requests matches",
                  "3. The platform unlocks trusted introductions and keeps the communication clean",
                ],
              },
              {
                title: "Why it feels trustworthy",
                points: [
                  "Transparent process copy instead of hidden black-box claims",
                  "Role-specific pricing is separated into its own menu and page",
                  "Modern UI patterns reduce friction while reinforcing security and seriousness",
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
        <div className="content-shell grid gap-6 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
          <div className="space-y-4">
            <p className="eyebrow text-slate-400">How we do it</p>
            <h2 className="text-4xl font-semibold md:text-5xl">The product explains the process, not just the promise.</h2>
            <p className="text-base leading-7 text-slate-300 md:text-lg">
              Measurement, profile quality, contractor fit, and communication permissions are all visible. That makes the
              experience feel more serious, more transparent, and easier to trust.
            </p>
            <Button asChild className="rounded-full bg-orange-600 px-6 hover:bg-orange-700" data-testid="landing-pricing-cta">
              <Link to="/pricing">View role-based pricing</Link>
            </Button>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            {[
              { icon: Eye, title: "Transparent measurement", text: "Users search the address, view the roof canvas, and manually correct the outline." },
              { icon: Sparkles, title: "Specific profiles", text: "Every role gets a tailored profile with the details needed to create trust before the first call." },
              { icon: MessageSquareText, title: "Gated messaging", text: "Homeowners initiate. Contractors reply only after receiving the first message." },
              { icon: ShieldCheck, title: "Secure access", text: "Email/password and Google sign-in create a cleaner, more reliable customer journey." },
            ].map(({ icon: Icon, title, text }, index) => (
              <Card key={title} className="rounded-3xl border border-slate-800 bg-slate-900 text-white shadow-none">
                <CardContent className="space-y-4 p-6">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-600/20 text-orange-300">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-2xl font-semibold" data-testid={`trust-card-title-${index}`}>{title}</h3>
                    <p className="mt-2 text-sm leading-6 text-slate-300">{text}</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="section-shell border-b border-slate-200 bg-white">
        <div className="content-shell grid gap-8 lg:grid-cols-2">
          <div className="overflow-hidden rounded-[2rem] border border-slate-200 bg-slate-100 shadow-[0_24px_70px_-36px_rgba(15,23,42,0.35)]" data-testid="homeowner-image-card">
            <img src={homeownerImage} alt="Happy homeowner" className="aspect-[4/3] h-full w-full object-cover object-center" />
          </div>
          <div className="space-y-6">
            <div className="space-y-3">
              <p className="eyebrow">Designed to retain both sides</p>
              <h2 className="text-4xl font-semibold text-slate-900 md:text-5xl">A clean experience that helps the match happen faster.</h2>
              <p className="text-base leading-7 text-slate-600 md:text-lg">
                Instead of pushing raw pricing and aggressive claims upfront, the product organizes trust first: what the
                platform does, how the estimate is created, who can talk to whom, and where pricing belongs in the menu.
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {[
                "Separate pricing paths for homeowners and contractors",
                "Role-specific onboarding and profile pages",
                "Secure inbox with homeowner-first initiation",
                "Modern layout focused on clarity and action",
              ].map((item, index) => (
                <div key={item} className="rounded-3xl border border-slate-200 bg-slate-50 p-5 text-sm leading-6 text-slate-700" data-testid={`retention-card-${index}`}>
                  {item}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="section-shell bg-white">
        <div className="content-shell space-y-8">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div className="max-w-3xl space-y-4">
              <p className="eyebrow">Marketplace preview</p>
              <h2 className="text-4xl font-semibold text-slate-900 md:text-5xl">Featured contractor profiles that show capability, fit, and trust.</h2>
            </div>
            <Button asChild variant="outline" className="rounded-full" data-testid="featured-contractors-cta">
              <Link to="/auth?role=contractor">Create contractor account</Link>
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

      <section className="section-shell bg-slate-50">
        <div className="content-shell rounded-[2rem] border border-slate-200 bg-white p-8 md:p-12">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-3xl space-y-3">
              <p className="eyebrow">Ready to launch the experience</p>
              <h2 className="text-4xl font-semibold text-slate-900 md:text-5xl">Choose your role, create your secure profile, and start the right workflow.</h2>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button asChild className="rounded-full bg-slate-900 px-6 hover:bg-slate-800" data-testid="landing-final-homeowner-cta">
                <Link to="/auth?role=homeowner">Join as homeowner</Link>
              </Button>
              <Button asChild className="rounded-full bg-orange-600 px-6 hover:bg-orange-700" data-testid="landing-final-contractor-cta">
                <Link to="/auth?role=contractor">Join as contractor</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}