import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Loader2, Search, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { MeasurementWorkspace } from "@/components/MeasurementWorkspace";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";

const sampleRoof = {
  address: "621 N Akard St, Dallas, TX",
  city: "Dallas",
  region: "Texas",
  country: "US",
  center: [32.7832, -96.8067],
};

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

export default function MeasurementPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [step, setStep] = useState(1);
  const [form, setForm] = useState(getDefaultForm(user));
  const [homeownerId, setHomeownerId] = useState("");
  const [addressQuery, setAddressQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState([]);
  const [selectedAddress, setSelectedAddress] = useState(sampleRoof);
  const [polygonPoints, setPolygonPoints] = useState([]);
  const [measurementStats, setMeasurementStats] = useState({ areaSqft: 0, perimeterFt: 0 });
  const [measurement, setMeasurement] = useState(null);
  const [quote, setQuote] = useState(null);
  const [plans, setPlans] = useState(null);
  const [saving, setSaving] = useState(false);
  const [selectedPackage, setSelectedPackage] = useState("homeowner_standard_match");

  useEffect(() => {
    const loadData = async () => {
      try {
        const [planData, workspace] = await Promise.all([api.getPlans(), api.getHomeownerWorkspace()]);
        setPlans(planData);
        if (workspace.profile) {
          setForm(workspace.profile);
          setHomeownerId(workspace.profile.id);
          setSelectedAddress({
            address: workspace.profile.property_address || sampleRoof.address,
            city: workspace.profile.city || sampleRoof.city,
            region: workspace.profile.region || sampleRoof.region,
            country: workspace.profile.country || sampleRoof.country,
            center: sampleRoof.center,
          });
        }
      } catch (error) {
        console.error(error);
      }
    };
    loadData();
  }, [user]);

  const progressValue = useMemo(() => ({ 1: 33, 2: 67, 3: 100 }[step] || 33), [step]);

  const searchAddress = async () => {
    if (!addressQuery.trim()) {
      toast.error("Enter an address or load the sample roof.");
      return;
    }
    setSearching(true);
    try {
      const response = await fetch(`https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&limit=5&q=${encodeURIComponent(addressQuery)}`);
      const data = await response.json();
      setSearchResults(data);
      if (!data.length) toast.error("No address match found.");
    } catch (error) {
      console.error(error);
      toast.error("Address search failed. You can still use the sample roof.");
    } finally {
      setSearching(false);
    }
  };

  const selectAddress = (result) => {
    const mapped = {
      address: result.display_name,
      city: result.address.city || result.address.town || result.address.village || result.address.county || "",
      region: result.address.state || result.address.province || result.address.region || "",
      country: (result.address.country_code || result.address.country || "").toUpperCase(),
      center: [Number(result.lat), Number(result.lon)],
    };
    setSelectedAddress(mapped);
    setForm((current) => ({ ...current, property_address: mapped.address, city: mapped.city, region: mapped.region, country: mapped.country }));
    setSearchResults([]);
    toast.success("Address selected. Now outline the roof.");
  };

  const loadSampleRoof = () => {
    setSelectedAddress(sampleRoof);
    setForm((current) => ({ ...current, property_address: sampleRoof.address, city: sampleRoof.city, region: sampleRoof.region, country: sampleRoof.country }));
    setPolygonPoints([]);
    toast.success("Sample roof loaded.");
  };

  const saveProfile = async () => {
    setSaving(true);
    try {
      const profile = await api.saveHomeownerWorkspace({
        ...form,
        property_address: form.property_address || selectedAddress.address,
        city: form.city || selectedAddress.city,
        region: form.region || selectedAddress.region,
        country: form.country || selectedAddress.country,
      });
      setHomeownerId(profile.id);
      setStep(2);
      toast.success("Profile saved. Continue to measurement.");
    } catch (error) {
      console.error(error);
      toast.error("Could not save the homeowner profile.");
    } finally {
      setSaving(false);
    }
  };

  const saveMeasurement = async () => {
    if (!homeownerId || polygonPoints.length < 3) {
      toast.error("Save the homeowner profile and add at least 3 roof points.");
      return;
    }
    setSaving(true);
    try {
      const createdMeasurement = await api.createMeasurement({
        homeowner_profile_id: homeownerId,
        project_name: `${form.full_name || "Roof"} project`,
        address: form.property_address || selectedAddress.address,
        city: form.city || selectedAddress.city,
        region: form.region || selectedAddress.region,
        country: form.country || selectedAddress.country,
        roof_pitch: form.preferred_material === "Metal" ? "6/12" : "8/12",
        structure_count: 1,
        points: polygonPoints,
      });
      setMeasurement(createdMeasurement);
      setStep(3);
      toast.success("Measurement saved. Review the routed quote package.");
    } catch (error) {
      console.error(error);
      toast.error("Could not save the measurement.");
    } finally {
      setSaving(false);
    }
  };

  const createQuoteRequest = async () => {
    if (!measurement) {
      toast.error("Create a measurement first.");
      return;
    }
    setSaving(true);
    try {
      const quoteResponse = await api.createQuote({
        homeowner_profile_id: homeownerId,
        measurement_id: measurement.id,
        desired_timeline: form.timeline,
        preferred_material: form.preferred_material,
        urgency: form.urgency,
        budget_range: form.budget_range,
        financing_needed: form.financing_needed,
        package_id: selectedPackage,
        notes: form.notes,
      });
      setQuote(quoteResponse);
      localStorage.setItem("roofpro_quote_id", quoteResponse.id);
      toast.success("Quote request created.");
    } catch (error) {
      console.error(error);
      toast.error("Could not create the quote request.");
    } finally {
      setSaving(false);
    }
  };

  const startCheckout = async () => {
    if (!quote) {
      toast.error("Create the quote request first.");
      return;
    }
    try {
      const session = await api.startCheckout({
        package_id: selectedPackage,
        entity_type: "quote_request",
        entity_id: quote.id,
        return_path: "/dashboard",
      });
      window.location.href = session.url;
    } catch (error) {
      console.error(error);
      toast.error("Unable to start checkout right now.");
    }
  };

  return (
    <div className="page-reveal bg-slate-50">
      <section className="border-b border-slate-200 bg-white py-10">
        <div className="content-shell space-y-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="space-y-3">
              <Badge className="rounded-full bg-blue-50 px-4 py-1 text-blue-700" data-testid="measurement-badge">Guided homeowner quote flow</Badge>
              <h1 className="text-5xl font-semibold text-slate-900 md:text-6xl" data-testid="measurement-page-heading">Measure with confidence before you request the connection.</h1>
              <p className="max-w-3xl text-base leading-7 text-slate-600 md:text-lg" data-testid="measurement-page-description">This workflow uses your saved homeowner profile, guided roof outlining, and role-specific pricing to create a more trustworthy journey.</p>
            </div>
            <Button variant="outline" className="rounded-full" onClick={() => navigate("/homeowner/profile")} data-testid="measurement-profile-link-button">Return to profile</Button>
          </div>
          <div className="space-y-3">
            <div className="flex items-center justify-between text-sm text-slate-500">
              <span data-testid="measurement-step-label">Step {step} of 3</span>
              <span data-testid="measurement-progress-label">{progressValue}% ready</span>
            </div>
            <Progress value={progressValue} className="h-3 rounded-full bg-slate-200" data-testid="measurement-progress-bar" />
          </div>
        </div>
      </section>

      <section className="section-shell">
        <div className="content-shell space-y-8">
          {step === 1 ? (
            <Card className="rounded-[2rem] border-slate-200 bg-white shadow-sm">
              <CardContent className="space-y-8 p-6 md:p-8">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                  <div className="max-w-2xl space-y-3">
                    <p className="eyebrow">Step 1</p>
                    <h2 className="text-4xl font-semibold text-slate-900">Confirm your homeowner profile before measuring.</h2>
                  </div>
                  <div className="rounded-3xl border border-slate-200 bg-slate-50 p-4 text-sm leading-6 text-slate-600" data-testid="measurement-pricing-note">Pricing lives in the menu under Pricing. Here, the focus stays on the quote workflow.</div>
                </div>
                <div className="grid gap-5 md:grid-cols-2">
                  {[ ["full_name", "Full name"], ["email", "Email"], ["phone", "Phone"], ["property_address", "Property address"], ["city", "City"], ["region", "State / Province"], ["country", "Country"], ["property_type", "Property type"], ["budget_range", "Budget range"], ["urgency", "Urgency"], ["preferred_material", "Preferred material"], ["timeline", "Timeline"] ].map(([key, label]) => (
                    <div key={key} className="space-y-2">
                      <label className="text-sm font-medium text-slate-700">{label}</label>
                      <Input value={form[key]} onChange={(event) => setForm((current) => ({ ...current, [key]: event.target.value }))} className="h-12 rounded-2xl" data-testid={`homeowner-input-${key.replace(/_/g, "-")}`} />
                    </div>
                  ))}
                </div>
                <div className="grid gap-4 md:grid-cols-2">
                  <Button variant={form.financing_needed ? "default" : "outline"} className="rounded-2xl" onClick={() => setForm((current) => ({ ...current, financing_needed: !current.financing_needed }))} data-testid="homeowner-financing-toggle-button">Financing needed: {form.financing_needed ? "Yes" : "No"}</Button>
                  <Button variant={form.insurance_claim ? "default" : "outline"} className="rounded-2xl" onClick={() => setForm((current) => ({ ...current, insurance_claim: !current.insurance_claim }))} data-testid="homeowner-insurance-toggle-button">Insurance claim involved: {form.insurance_claim ? "Yes" : "No"}</Button>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">Project notes</label>
                  <Textarea rows={5} value={form.notes} onChange={(event) => setForm((current) => ({ ...current, notes: event.target.value }))} className="rounded-3xl" data-testid="homeowner-notes-textarea" />
                </div>
                <div className="flex flex-wrap gap-3">
                  <Button className="rounded-full bg-orange-600 px-6 hover:bg-orange-700" onClick={saveProfile} disabled={saving} data-testid="homeowner-save-profile-button">{saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}Save homeowner profile</Button>
                  <Button variant="outline" className="rounded-full" onClick={loadSampleRoof} data-testid="homeowner-load-sample-button">Load sample roof address</Button>
                </div>
              </CardContent>
            </Card>
          ) : null}

          {step === 2 ? (
            <div className="space-y-6">
              <Card className="rounded-[2rem] border-slate-200 bg-white shadow-sm">
                <CardContent className="space-y-5 p-6 md:p-8">
                  <div className="space-y-3">
                    <p className="eyebrow">Step 2</p>
                    <h2 className="text-4xl font-semibold text-slate-900">Search the address, then manually outline the roof.</h2>
                  </div>
                  <div className="grid gap-4 lg:grid-cols-[1fr_auto_auto]">
                    <Input value={addressQuery} onChange={(event) => setAddressQuery(event.target.value)} placeholder="Search any US or Canada address" className="h-12 rounded-2xl" data-testid="address-search-input" />
                    <Button className="h-12 rounded-full bg-slate-900 px-6 hover:bg-slate-800" onClick={searchAddress} disabled={searching} data-testid="address-search-button">{searching ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Search className="mr-2 h-4 w-4" />}Search address</Button>
                    <Button variant="outline" className="h-12 rounded-full px-6" onClick={loadSampleRoof} data-testid="address-sample-button">Use sample roof</Button>
                  </div>
                  {searchResults.length ? <div className="grid gap-3 md:grid-cols-2">{searchResults.map((result, index) => <button key={`${result.place_id}-${index}`} type="button" className="rounded-3xl border border-slate-200 bg-slate-50 p-4 text-left transition-colors hover:border-blue-400 hover:bg-blue-50" onClick={() => selectAddress(result)} data-testid={`address-result-button-${index}`}><p className="font-medium text-slate-900">{result.display_name}</p></button>)}</div> : null}
                  <div className="rounded-3xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700" data-testid="selected-address-card"><p className="font-semibold text-slate-900">Selected address</p><p>{selectedAddress.address}</p></div>
                </CardContent>
              </Card>
              <MeasurementWorkspace center={selectedAddress.center} points={polygonPoints} onAddPoint={(point) => setPolygonPoints((current) => [...current, point])} onUndo={() => setPolygonPoints((current) => current.slice(0, -1))} onClear={() => setPolygonPoints([])} onMetricsChange={setMeasurementStats} />
              <div className="flex flex-wrap items-center gap-3">
                <Button className="rounded-full bg-orange-600 px-6 hover:bg-orange-700" onClick={saveMeasurement} disabled={saving} data-testid="save-measurement-button">{saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}Save measurement</Button>
                <Button variant="outline" className="rounded-full" onClick={() => setStep(1)} data-testid="back-to-profile-button">Back to profile</Button>
              </div>
            </div>
          ) : null}

          {step === 3 ? (
            <div className="grid gap-6 xl:grid-cols-[0.85fr_1.15fr]">
              <Card className="rounded-[2rem] border-slate-200 bg-white shadow-sm">
                <CardContent className="space-y-6 p-6 md:p-8">
                  <div className="space-y-3">
                    <p className="eyebrow">Step 3</p>
                    <h2 className="text-4xl font-semibold text-slate-900">Create the quote request and choose the homeowner package.</h2>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-1">
                    <div className="rounded-3xl border border-slate-200 bg-slate-50 p-4"><p className="text-xs uppercase tracking-[0.2em] text-slate-500">Area</p><p className="mt-2 text-4xl font-semibold text-slate-900" data-testid="final-area-stat">{measurement?.area_sqft?.toFixed(0) || measurementStats.areaSqft.toFixed(0)} sq ft</p></div>
                    <div className="rounded-3xl border border-slate-200 bg-slate-50 p-4"><p className="text-xs uppercase tracking-[0.2em] text-slate-500">Perimeter</p><p className="mt-2 text-4xl font-semibold text-slate-900" data-testid="final-perimeter-stat">{measurement?.perimeter_ft?.toFixed(0) || measurementStats.perimeterFt.toFixed(0)} ft</p></div>
                    <div className="rounded-3xl border border-slate-200 bg-slate-50 p-4"><p className="text-xs uppercase tracking-[0.2em] text-slate-500">Confidence mode</p><p className="mt-2 text-lg font-medium text-slate-900" data-testid="final-confidence-stat">Manual outline + transparent review</p></div>
                  </div>
                  <div className="space-y-3">
                    <p className="text-sm font-semibold text-slate-900">Choose homeowner package</p>
                    <div className="grid gap-3">
                      {plans?.homeowner_packages?.map((pkg, index) => <button key={pkg.id} type="button" className={`rounded-3xl border p-4 text-left transition-colors ${selectedPackage === pkg.id ? "border-orange-300 bg-orange-50" : "border-slate-200 bg-white"}`} onClick={() => setSelectedPackage(pkg.id)} data-testid={`package-select-button-${index}`}><div className="flex items-center justify-between gap-3"><div><p className="font-semibold text-slate-900">{pkg.label}</p><p className="text-sm text-slate-600">{pkg.highlight}</p></div><p className="text-2xl font-semibold text-slate-900">${pkg.price}</p></div></button>)}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-3">
                    <Button className="rounded-full bg-slate-900 px-6 hover:bg-slate-800" onClick={createQuoteRequest} disabled={saving} data-testid="create-quote-request-button">{saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}Create quote request</Button>
                    <Button variant="outline" className="rounded-full" onClick={() => setStep(2)} data-testid="back-to-measurement-button">Back to measurement</Button>
                  </div>
                </CardContent>
              </Card>
              <Card className="rounded-[2rem] border-slate-200 bg-white shadow-sm">
                <CardContent className="space-y-6 p-6 md:p-8">
                  <div className="flex items-center justify-between gap-3">
                    <div><p className="eyebrow">Matched contractors</p><h3 className="text-3xl font-semibold text-slate-900">Preview the routed introductions</h3></div>
                    <Badge className="rounded-full bg-blue-50 text-blue-700" data-testid="quote-status-badge">{quote ? quote.status : "Create the quote request"}</Badge>
                  </div>
                  {quote?.matches?.length ? <div className="grid gap-4">{quote.matches.map((match, index) => <div key={match.contractor_id} className="rounded-3xl border border-slate-200 bg-slate-50 p-5" data-testid={`quote-match-card-${index}`}><div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between"><div><p className="text-xl font-semibold text-slate-900" data-testid={`quote-match-name-${index}`}>{match.contractor_name}</p><p className="text-sm text-slate-600">{match.specialty}</p></div><div className="text-right"><p className="text-xs uppercase tracking-[0.2em] text-slate-500">Match score</p><p className="text-3xl font-semibold text-slate-900" data-testid={`quote-match-score-${index}`}>{match.match_score}</p></div></div><div className="mt-4 grid gap-3 text-sm text-slate-600 md:grid-cols-2"><p>Region: {match.region}</p><p>Messaging ready: {match.message_ready ? "Yes" : "Pending"}</p></div></div>)}</div> : <div className="rounded-3xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center text-slate-600" data-testid="quote-empty-state">Create the quote request to preview matched contractors.</div>}
                  <div className="rounded-3xl border border-orange-200 bg-orange-50 p-5">
                    <div className="flex items-center gap-3 text-orange-700"><ShieldCheck className="h-5 w-5" /><p className="text-sm font-semibold uppercase tracking-[0.2em]">Unlock introductions</p></div>
                    <p className="mt-2 text-base leading-7 text-slate-700" data-testid="quote-payment-summary">After payment, the match is unlocked in your profile and you can start the first message to a contractor.</p>
                    <Button className="mt-4 rounded-full bg-orange-600 px-6 hover:bg-orange-700" onClick={startCheckout} disabled={!quote} data-testid="quote-start-checkout-button">Pay & unlock matches</Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          ) : null}
        </div>
      </section>
    </div>
  );
}