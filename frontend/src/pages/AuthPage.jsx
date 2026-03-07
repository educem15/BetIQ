import { useMemo, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowRight, LockKeyhole, Mail } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export default function AuthPage() {
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { signIn, signUp, startGoogleAuth } = useAuth();
  const [mode, setMode] = useState(searchParams.get("mode") || "signin");
  const [role, setRole] = useState(searchParams.get("role") || "homeowner");
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [saving, setSaving] = useState(false);

  const nextPath = useMemo(() => {
    if (location.state?.from) return location.state.from;
    return role === "contractor" ? "/contractor/profile" : "/homeowner/profile";
  }, [location.state, role]);

  const submit = async () => {
    setSaving(true);
    try {
      if (mode === "signup") {
        await signUp({ ...form, role });
        toast.success("Account created successfully.");
      } else {
        await signIn({ email: form.email, password: form.password });
        toast.success("Welcome back.");
      }
      navigate(nextPath, { replace: true });
    } catch (error) {
      console.error(error);
      toast.error(error?.response?.data?.detail || "Authentication failed.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="page-reveal bg-slate-50">
      <section className="section-shell">
        <div className="content-shell grid gap-6 lg:grid-cols-[0.95fr_1.05fr]">
          <Card className="rounded-[2rem] border-slate-200 bg-slate-900 text-white shadow-[0_24px_70px_-36px_rgba(15,23,42,0.65)]">
            <CardContent className="space-y-6 p-6 md:p-8">
              <Badge className="w-fit rounded-full bg-white/10 text-white" data-testid="auth-left-badge">Secure access</Badge>
              <div className="space-y-3">
                <p className="eyebrow text-slate-400">Role-aware onboarding</p>
                <h1 className="text-5xl font-semibold leading-tight" data-testid="auth-heading">Create the right account for the right workflow.</h1>
                <p className="text-base leading-7 text-slate-300" data-testid="auth-description">
                  Homeowners get quote tools and controlled messaging. Contractors get marketplace presence, profile tools,
                  and inbound conversations after homeowners initiate.
                </p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                {["Specific profile pages", "Google + email/password login", "Secure session-based access", "Messaging that starts with the homeowner"].map((item, index) => (
                  <div key={item} className="rounded-3xl border border-white/10 bg-white/5 p-4 text-sm text-slate-200" data-testid={`auth-benefit-card-${index}`}>
                    {item}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-[2rem] border-slate-200 bg-white shadow-sm">
            <CardContent className="space-y-6 p-6 md:p-8">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="eyebrow">Account access</p>
                  <h2 className="text-3xl font-semibold text-slate-900">{mode === "signup" ? "Create your account" : "Sign in"}</h2>
                </div>
                <div className="inline-flex rounded-full border border-slate-200 bg-slate-100 p-1" data-testid="auth-mode-switcher">
                  {[
                    { value: "signin", label: "Login" },
                    { value: "signup", label: "Register" },
                  ].map((item) => (
                    <button
                      key={item.value}
                      type="button"
                      onClick={() => setMode(item.value)}
                      className={`rounded-full px-4 py-2 text-sm font-medium ${mode === item.value ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"}`}
                      data-testid={`auth-mode-button-${item.value}`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="inline-flex rounded-full border border-slate-200 bg-slate-100 p-1" data-testid="auth-role-switcher">
                {[
                  { value: "homeowner", label: "Homeowner" },
                  { value: "contractor", label: "Contractor" },
                ].map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => setRole(item.value)}
                    className={`rounded-full px-4 py-2 text-sm font-medium ${role === item.value ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"}`}
                    data-testid={`auth-role-button-${item.value}`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <div className="grid gap-4">
                {mode === "signup" ? (
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-slate-700" htmlFor="name">Full name</label>
                    <Input id="name" value={form.name} onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))} className="h-12 rounded-2xl" data-testid="auth-name-input" />
                  </div>
                ) : null}
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700" htmlFor="email">Email</label>
                  <Input id="email" type="email" value={form.email} onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))} className="h-12 rounded-2xl" data-testid="auth-email-input" />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700" htmlFor="password">Password</label>
                  <Input id="password" type="password" value={form.password} onChange={(event) => setForm((current) => ({ ...current, password: event.target.value }))} className="h-12 rounded-2xl" data-testid="auth-password-input" />
                </div>
              </div>

              <div className="grid gap-3">
                <Button className="h-12 rounded-full bg-slate-900 hover:bg-slate-800" onClick={submit} disabled={saving} data-testid="auth-submit-button">
                  <LockKeyhole className="mr-2 h-4 w-4" />
                  {mode === "signup" ? "Create secure account" : "Sign in securely"}
                </Button>
                <Button variant="outline" className="h-12 rounded-full" onClick={() => startGoogleAuth(role)} data-testid="auth-google-button">
                  <Mail className="mr-2 h-4 w-4" /> Continue with Google
                </Button>
              </div>

              <div className="rounded-3xl border border-slate-200 bg-slate-50 p-4 text-sm leading-6 text-slate-600" data-testid="auth-footer-copy">
                {role === "homeowner"
                  ? "Homeowners can create quotes, maintain a detailed project profile, and initiate contractor conversations."
                  : "Contractors can activate plans, build a public profile, and reply to homeowner messages once they arrive."}
              </div>

              <p className="text-sm text-slate-500">
                Looking for plan details first? <Link to={`/pricing?role=${role}`} className="font-medium text-orange-700">Review pricing</Link>
                <ArrowRight className="ml-1 inline h-3.5 w-3.5" />
              </p>
            </CardContent>
          </Card>
        </div>
      </section>
    </div>
  );
}