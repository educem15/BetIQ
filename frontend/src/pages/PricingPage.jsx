import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Check, ShieldCheck } from "lucide-react";
import { api } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export default function PricingPage() {
  const [searchParams] = useSearchParams();
  const [plans, setPlans] = useState(null);
  const [role, setRole] = useState(searchParams.get("role") || "homeowner");

  useEffect(() => {
    api.getPlans().then(setPlans).catch(console.error);
  }, []);

  const cards = useMemo(() => {
    if (!plans) return [];
    return role === "contractor" ? plans.contractor_plans : plans.homeowner_packages;
  }, [plans, role]);

  return (
    <div className="page-reveal bg-slate-50">
      <section className="border-b border-slate-200 bg-white py-14">
        <div className="content-shell space-y-5">
          <Badge className="rounded-full border border-orange-100 bg-orange-50 px-4 py-1 text-orange-700" data-testid="pricing-badge">
            Role-specific pricing lives here, not on the homepage
          </Badge>
          <div className="max-w-4xl space-y-3">
            <p className="eyebrow">Pricing</p>
            <h1 className="text-5xl font-semibold text-slate-900 md:text-6xl" data-testid="pricing-heading">
              Clear pricing, separated by role and designed for trust.
            </h1>
            <p className="text-base leading-7 text-slate-600 md:text-lg" data-testid="pricing-description">
              Homeowners and contractors do not see the product the same way, so the pricing should not be mixed
              together. Choose a role to see the right structure.
            </p>
          </div>

          <div className="inline-flex rounded-full border border-slate-200 bg-slate-100 p-1" data-testid="pricing-role-switcher">
            {[
              { value: "homeowner", label: "Homeowners" },
              { value: "contractor", label: "Contractors" },
            ].map((item) => (
              <button
                key={item.value}
                type="button"
                onClick={() => setRole(item.value)}
                className={`rounded-full px-5 py-2.5 text-sm font-medium transition-colors ${role === item.value ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"}`}
                data-testid={`pricing-role-button-${item.value}`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="section-shell">
        <div className="content-shell grid gap-6 lg:grid-cols-[0.72fr_1.28fr]">
          <Card className="rounded-[2rem] border-slate-200 bg-white shadow-sm">
            <CardContent className="space-y-5 p-6 md:p-8">
              <div>
                <p className="eyebrow">Why it’s separated</p>
                <h2 className="text-3xl font-semibold text-slate-900">A homeowner is buying confidence. A contractor is buying qualified access.</h2>
              </div>
              <div className="space-y-3 text-sm leading-7 text-slate-600">
                <p data-testid="pricing-explanation-copy">That is why pricing belongs in its own menu section and changes with role selection.</p>
                <p>Homeowners unlock serious quote routing and secure communication.</p>
                <p>Contractors activate marketplace presence, profile visibility, and lead access.</p>
              </div>
              <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5" data-testid="pricing-trust-card">
                <div className="flex items-center gap-3">
                  <ShieldCheck className="h-5 w-5 text-orange-600" />
                  <p className="font-medium text-slate-900">Transparent location for pricing</p>
                </div>
                <p className="mt-2 text-sm text-slate-600">The homepage focuses on what the product does and how it works. This page handles the commercial details.</p>
              </div>
            </CardContent>
          </Card>

          <div className="grid gap-5 md:grid-cols-2">
            {!plans
              ? Array.from({ length: 2 }).map((_, index) => <Skeleton key={index} className="h-96 rounded-[2rem]" />)
              : cards.map((card, index) => (
                  <Card key={card.id} className="rounded-[2rem] border-slate-200 bg-white shadow-sm">
                    <CardContent className="space-y-5 p-6 md:p-8">
                      <div className="flex items-center justify-between gap-4">
                        <div>
                          <p className="eyebrow">{role}</p>
                          <h3 className="text-3xl font-semibold text-slate-900" data-testid={`pricing-card-title-${index}`}>{card.label}</h3>
                        </div>
                        <Badge className="rounded-full bg-slate-900 text-white" data-testid={`pricing-card-amount-${index}`}>
                          ${role === "contractor" ? card.checkout_amount : card.price}
                        </Badge>
                      </div>

                      <p className="rounded-3xl border border-orange-100 bg-orange-50 p-4 text-sm leading-6 text-slate-700" data-testid={`pricing-card-highlight-${index}`}>
                        {card.highlight}
                      </p>

                      <div className="space-y-3 text-sm leading-7 text-slate-600">
                        {role === "contractor" ? (
                          <>
                            <p>Billing cycle: {card.billing_cycle}</p>
                            <p>{card.billing_cycle === "monthly" ? `Due today: $${card.checkout_amount} including setup.` : `Due today: $${card.checkout_amount}.`}</p>
                          </>
                        ) : (
                          <p>One-time unlock fee for routed quote connections and secure follow-up.</p>
                        )}
                      </div>

                      <ul className="space-y-3 text-sm leading-6 text-slate-600">
                        {card.features.map((feature, featureIndex) => (
                          <li key={feature} className="flex gap-3" data-testid={`pricing-card-feature-${index}-${featureIndex}`}>
                            <Check className="mt-1 h-4 w-4 text-orange-600" />
                            <span>{feature}</span>
                          </li>
                        ))}
                      </ul>

                      <Button asChild className="w-full rounded-full bg-slate-900 hover:bg-slate-800" data-testid={`pricing-card-cta-${index}`}>
                        <Link to={`/auth?role=${role}`}>Continue as {role}</Link>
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