import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export default function InviteAcceptPage() {
  const { token } = useParams();
  const navigate = useNavigate();
  const [invite, setInvite] = useState(null);
  const [form, setForm] = useState({ name: "", password: "" });

  useEffect(() => {
    api.getInviteDetails(token).then(setInvite).catch(console.error);
  }, [token]);

  const acceptInvite = async () => {
    try {
      const user = await api.acceptInvite({ token, ...form });
      localStorage.setItem("roofpro_last_role", user.role);
      toast.success("Invite accepted.");
      navigate(user.role === "contractor" ? "/contractor/profile" : user.role === "admin" ? "/admin" : "/homeowner/profile");
    } catch (error) {
      toast.error(error?.response?.data?.detail || "Could not accept the invite.");
    }
  };

  return (
    <div className="content-shell py-16">
      <Card className="mx-auto max-w-2xl rounded-[2rem] border-slate-200 bg-white shadow-sm">
        <CardContent className="space-y-6 p-8">
          <Badge className="rounded-full bg-orange-50 text-orange-700">Trial invite</Badge>
          <h1 className="text-4xl font-semibold text-slate-900" data-testid="invite-accept-heading">Accept your RoofPro invite</h1>
          <p className="text-base leading-7 text-slate-600">This invite gives you access to the ready app without the normal subscription charge.</p>
          {invite ? <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5 text-sm text-slate-700" data-testid="invite-details-card"><p>Email: {invite.email}</p><p>Role: {invite.role}</p><p>Access: {invite.access_level}</p></div> : null}
          <div className="grid gap-4">
            <Input value={form.name} onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))} placeholder="Your name" data-testid="invite-name-input" />
            <Input type="password" value={form.password} onChange={(event) => setForm((current) => ({ ...current, password: event.target.value }))} placeholder="Choose a password" data-testid="invite-password-input" />
          </div>
          <Button className="w-full rounded-full bg-slate-900 hover:bg-slate-800" onClick={acceptInvite} data-testid="invite-accept-button">Activate trial access</Button>
        </CardContent>
      </Card>
    </div>
  );
}