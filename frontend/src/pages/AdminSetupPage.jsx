import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export default function AdminSetupPage() {
  const navigate = useNavigate();
  const [status, setStatus] = useState({ needs_bootstrap: true });
  const [form, setForm] = useState({ name: "", email: "", password: "" });

  useEffect(() => {
    api.getAdminBootstrapStatus().then(setStatus).catch(console.error);
  }, []);

  const createAdmin = async () => {
    try {
      await api.bootstrapAdmin(form);
      localStorage.setItem("roofpro_last_role", "admin");
      toast.success("Super admin created.");
      navigate("/admin");
    } catch (error) {
      toast.error(error?.response?.data?.detail || "Could not create the super admin.");
    }
  };

  return (
    <div className="content-shell py-16">
      <Card className="mx-auto max-w-2xl rounded-[2rem] border-slate-200 bg-white shadow-sm">
        <CardContent className="space-y-6 p-8">
          <Badge className="rounded-full bg-slate-100 text-slate-700">Admin setup</Badge>
          <div>
            <h1 className="text-4xl font-semibold text-slate-900" data-testid="admin-setup-heading">Create the first super-admin</h1>
            <p className="mt-3 text-base leading-7 text-slate-600">This dashboard controls invites, metrics, pricing intelligence, and product monitoring.</p>
          </div>
          {!status.needs_bootstrap ? <p className="rounded-2xl border border-orange-200 bg-orange-50 p-4 text-sm text-slate-700">A super-admin already exists. Use the normal login flow.</p> : null}
          <div className="grid gap-4">
            <Input value={form.name} onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))} placeholder="Your name" data-testid="admin-setup-name-input" />
            <Input value={form.email} onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))} placeholder="Admin email" data-testid="admin-setup-email-input" />
            <Input type="password" value={form.password} onChange={(event) => setForm((current) => ({ ...current, password: event.target.value }))} placeholder="Password" data-testid="admin-setup-password-input" />
          </div>
          <Button className="w-full rounded-full bg-slate-900 hover:bg-slate-800" onClick={createAdmin} disabled={!status.needs_bootstrap} data-testid="admin-setup-submit-button">Create super-admin</Button>
        </CardContent>
      </Card>
    </div>
  );
}