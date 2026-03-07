import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CheckCircle2, Loader2, MessageSquareText, Ruler, ShieldCheck, Star } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

const getDefaultForm = (user) => ({
  full_name: user?.name || "",
  email: user?.email || "",
  phone: "",
  property_address: "",
  city: "",
  region: "",
  country: "US",
  property_type: "Single-family home",
  budget_range: "$12k-$20k",
  urgency: "Within 30 days",
  preferred_material: "Asphalt Shingle",
  financing_needed: false,
  insurance_claim: false,
  timeline: "Need quotes this week",
  notes: "",
});

export default function HomeownerProfilePage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [workspace, setWorkspace] = useState(null);
  const [form, setForm] = useState(getDefaultForm(user));
  const [saving, setSaving] = useState(false);
  const [messageDraft, setMessageDraft] = useState({ contractorId: "", subject: "", initial_message: "" });

  const refreshWorkspace = async () => {
    try {
      const data = await api.getHomeownerWorkspace();
      setWorkspace(data);
      if (data.profile) {
        setForm(data.profile);
      }
    } catch (error) {
      console.error(error);
    }
  };

  useEffect(() => {
    refreshWorkspace();
  }, []);

  const latestQuote = useMemo(() => workspace?.quotes?.[0] || null, [workspace]);
  const latestPayment = useMemo(() => workspace?.latest_payment || null, [workspace]);

  const saveProfile = async () => {
    setSaving(true);
    try {
      await api.saveHomeownerWorkspace(form);
      toast.success("Homeowner profile saved.");
      refreshWorkspace();
    } catch (error) {
      console.error(error);
      toast.error("Could not save homeowner profile.");
    } finally {
      setSaving(false);
    }
  };

  const startConversation = async () => {
    if (!latestQuote || !messageDraft.contractorId || !messageDraft.initial_message) {
      toast.error("Choose a matched contractor and write the first message.");
      return;
    }

    try {
      const conversation = await api.startConversation({
        contractor_id: messageDraft.contractorId,
        quote_id: latestQuote.id,
        subject: messageDraft.subject || "Roof quote follow-up",
        initial_message: messageDraft.initial_message,
      });
      toast.success("Conversation started. The contractor can now reply.");
      navigate(`/messages?conversation=${conversation.id}`);
    } catch (error) {
      console.error(error);
      toast.error(error?.response?.data?.detail || "Could not start the conversation.");
    }
  };

  return (
    <div className="page-reveal bg-slate-50">
      <section className="border-b border-slate-200 bg-white py-10">
        <div className="content-shell flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-3">
            <Badge className="rounded-full bg-blue-50 px-4 py-1 text-blue-700" data-testid="homeowner-profile-badge">Homeowner profile</Badge>
            <h1 className="text-5xl font-semibold text-slate-900 md:text-6xl" data-testid="homeowner-profile-heading">Your project profile and contractor connections.</h1>
            <p className="max-w-3xl text-base leading-7 text-slate-600 md:text-lg">Keep your property details, project needs, quotes, and contractor conversations in one clean workspace.</p>
          </div>
          <Button className="rounded-full bg-slate-900 hover:bg-slate-800" onClick={() => navigate("/measure")} data-testid="homeowner-profile-measure-button">
            <Ruler className="mr-2 h-4 w-4" /> Start measuring
          </Button>
        </div>
      </section>

      <section className="section-shell">
        <div className="content-shell grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
          <Card className="rounded-[2rem] border-slate-200 bg-white shadow-sm">
            <CardContent className="space-y-6 p-6 md:p-8">
              <div>
                <p className="eyebrow">Profile details</p>
                <h2 className="text-3xl font-semibold text-slate-900">Tell contractors exactly what you need.</h2>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                {[
                  ["full_name", "Full name"],
                  ["email", "Email"],
                  ["phone", "Phone"],
                  ["property_address", "Property address"],
                  ["city", "City"],
                  ["region", "State / Province"],
                  ["country", "Country"],
                  ["property_type", "Property type"],
                  ["budget_range", "Budget range"],
                  ["urgency", "Urgency"],
                  ["preferred_material", "Preferred material"],
                  ["timeline", "Timeline"],
                ].map(([key, label]) => (
                  <div key={key} className="space-y-2">
                    <label className="text-sm font-medium text-slate-700">{label}</label>
                    <Input value={form[key]} onChange={(event) => setForm((current) => ({ ...current, [key]: event.target.value }))} className="h-12 rounded-2xl" data-testid={`homeowner-profile-input-${key.replace(/_/g, "-")}`} />
                  </div>
                ))}
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                <Button variant={form.financing_needed ? "default" : "outline"} className="rounded-2xl" onClick={() => setForm((current) => ({ ...current, financing_needed: !current.financing_needed }))} data-testid="homeowner-profile-financing-button">
                  Financing needed: {form.financing_needed ? "Yes" : "No"}
                </Button>
                <Button variant={form.insurance_claim ? "default" : "outline"} className="rounded-2xl" onClick={() => setForm((current) => ({ ...current, insurance_claim: !current.insurance_claim }))} data-testid="homeowner-profile-insurance-button">
                  Insurance claim: {form.insurance_claim ? "Yes" : "No"}
                </Button>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700">Project notes</label>
                <Textarea rows={5} value={form.notes} onChange={(event) => setForm((current) => ({ ...current, notes: event.target.value }))} className="rounded-3xl" data-testid="homeowner-profile-notes-textarea" />
              </div>
              <Button className="rounded-full bg-orange-600 px-6 hover:bg-orange-700" onClick={saveProfile} disabled={saving} data-testid="homeowner-profile-save-button">
                {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                Save profile
              </Button>
            </CardContent>
          </Card>

          <div className="space-y-6">
            <Card className="rounded-[2rem] border-slate-200 bg-white shadow-sm">
              <CardContent className="space-y-4 p-6 md:p-8">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="eyebrow">Payment return state</p>
                    <h2 className="text-3xl font-semibold text-slate-900">Unlock status</h2>
                  </div>
                  <Badge className={`rounded-full ${latestQuote?.payment_status === "paid" ? "bg-green-100 text-green-700" : "bg-orange-100 text-orange-700"}`} data-testid="homeowner-payment-status-badge">
                    {latestQuote?.payment_status || "No payment yet"}
                  </Badge>
                </div>
                <div className={`rounded-3xl border p-5 text-sm leading-7 ${latestQuote?.payment_status === "paid" ? "border-green-200 bg-green-50 text-slate-700" : "border-orange-200 bg-orange-50 text-slate-700"}`} data-testid="homeowner-payment-state-card">
                  {latestQuote?.payment_status === "paid"
                    ? "Your homeowner unlock is confirmed. You can start messaging matched contractors and keep the conversation moving."
                    : "Your quote has not been unlocked yet. Complete payment in the roof quote flow before opening contractor conversations."}
                </div>
                {latestPayment ? (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="rounded-3xl border border-slate-200 bg-slate-50 p-4" data-testid="homeowner-payment-package-card">
                      <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Latest package</p>
                      <p className="mt-2 text-lg font-semibold text-slate-900">{latestPayment.package_id}</p>
                    </div>
                    <div className="rounded-3xl border border-slate-200 bg-slate-50 p-4" data-testid="homeowner-payment-amount-card">
                      <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Amount</p>
                      <p className="mt-2 text-lg font-semibold text-slate-900">${latestPayment.amount}</p>
                    </div>
                  </div>
                ) : null}
              </CardContent>
            </Card>

            <Card className="rounded-[2rem] border-slate-200 bg-white shadow-sm">
              <CardContent className="space-y-5 p-6 md:p-8">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="eyebrow">Latest quote</p>
                    <h2 className="text-3xl font-semibold text-slate-900">Matched contractors</h2>
                  </div>
                  <Badge className="rounded-full bg-slate-900 text-white" data-testid="homeowner-latest-quote-badge">{latestQuote?.status || "No quote yet"}</Badge>
                </div>
                {latestQuote?.matches?.length ? (
                  <div className="space-y-4">
                    {latestQuote.matches.map((match, index) => (
                      <div key={match.contractor_id} className={`rounded-3xl border p-4 ${messageDraft.contractorId === match.contractor_id ? "border-orange-300 bg-orange-50" : "border-slate-200 bg-slate-50"}`} data-testid={`homeowner-match-card-${index}`}>
                        <div className="flex items-center justify-between gap-3">
                          <div>
                            <p className="text-lg font-semibold text-slate-900">{match.contractor_name}</p>
                            <p className="text-sm text-slate-600">{match.specialty}</p>
                          </div>
                          <Button variant="outline" className="rounded-full" onClick={() => setMessageDraft((current) => ({ ...current, contractorId: match.contractor_id, subject: `Quote follow-up for ${match.contractor_name}` }))} data-testid={`homeowner-select-match-button-${index}`}>
                            Select
                          </Button>
                        </div>
                        <div className="mt-3 grid gap-2 text-sm text-slate-600 md:grid-cols-2">
                          <p>Match score: {match.match_score}</p>
                          <p>Messaging ready: {match.message_ready ? "Yes" : "Pending contractor account"}</p>
                        </div>
                        <div className="mt-4 grid gap-3 md:grid-cols-2">
                          <div className="rounded-2xl border border-white/70 bg-white/70 p-3 text-sm text-slate-700">
                            <div className="flex items-center gap-2">
                              <Star className="h-4 w-4 text-amber-500" />
                              <span className="font-medium">{match.average_rating.toFixed(1)} rating</span>
                            </div>
                            <p className="mt-1 text-slate-500">{match.review_count} homeowner reviews</p>
                          </div>
                          <div className="rounded-2xl border border-white/70 bg-white/70 p-3 text-sm text-slate-700">
                            <div className="flex items-center gap-2">
                              <ShieldCheck className="h-4 w-4 text-emerald-600" />
                              <span className="font-medium">{match.insured_verified ? "Insurance verified" : "Insurance pending review"}</span>
                            </div>
                            <p className="mt-1 text-slate-500">Trust profile data helps homeowners choose faster.</p>
                          </div>
                        </div>
                        {match.gallery_preview?.length ? (
                          <div className="mt-4 grid grid-cols-3 gap-2" data-testid={`homeowner-match-gallery-${index}`}>
                            {match.gallery_preview.map((image, imageIndex) => (
                              <img key={`${image}-${imageIndex}`} src={image} alt={`${match.contractor_name} project ${imageIndex + 1}`} className="aspect-[4/3] w-full rounded-2xl object-cover object-center" />
                            ))}
                          </div>
                        ) : null}
                        {match.review_highlights?.length ? (
                          <div className="mt-4 space-y-2">
                            {match.review_highlights.map((highlight, highlightIndex) => (
                              <div key={`${highlight}-${highlightIndex}`} className="rounded-2xl border border-white/70 bg-white/70 p-3 text-sm text-slate-700" data-testid={`homeowner-match-review-${index}-${highlightIndex}`}>
                                <div className="flex items-center gap-2 font-medium text-slate-900">
                                  <CheckCircle2 className="h-4 w-4 text-emerald-600" /> Verified review highlight
                                </div>
                                <p className="mt-2">{highlight}</p>
                              </div>
                            ))}
                          </div>
                        ) : null}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-3xl border border-dashed border-slate-300 bg-slate-50 p-6 text-sm text-slate-600" data-testid="homeowner-no-matches-card">
                    No matched contractors yet. Complete the measurement flow first.
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="rounded-[2rem] border-slate-200 bg-white shadow-sm">
              <CardContent className="space-y-5 p-6 md:p-8">
                <div>
                  <p className="eyebrow">Start the conversation</p>
                  <h2 className="text-3xl font-semibold text-slate-900">Homeowners open the thread first.</h2>
                </div>
                {latestQuote?.payment_status !== "paid" ? (
                  <div className="rounded-3xl border border-orange-200 bg-orange-50 p-5 text-sm leading-7 text-slate-700" data-testid="homeowner-messaging-locked-card">
                    Pay the homeowner match fee in the measurement flow before messaging matched contractors.
                    <div className="mt-4">
                      <Button className="rounded-full bg-orange-600 hover:bg-orange-700" onClick={() => navigate("/measure")} data-testid="homeowner-complete-payment-button">
                        Return to quote unlock
                      </Button>
                    </div>
                  </div>
                ) : (
                  <>
                    <Input value={messageDraft.subject} onChange={(event) => setMessageDraft((current) => ({ ...current, subject: event.target.value }))} placeholder="Message subject" className="h-12 rounded-2xl" data-testid="homeowner-message-subject-input" />
                    <Textarea rows={6} value={messageDraft.initial_message} onChange={(event) => setMessageDraft((current) => ({ ...current, initial_message: event.target.value }))} placeholder="Write the first message to a matched contractor" className="rounded-3xl" data-testid="homeowner-message-textarea" />
                    <Button className="rounded-full bg-slate-900 hover:bg-slate-800" onClick={startConversation} data-testid="homeowner-start-message-button">
                      <MessageSquareText className="mr-2 h-4 w-4" /> Send first message
                    </Button>
                  </>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </section>
    </div>
  );
}