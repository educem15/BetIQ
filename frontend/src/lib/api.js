import axios from "axios";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const client = axios.create({
  baseURL: API,
  withCredentials: true,
});

export const api = {
  getResearchSummary: async () => (await client.get("/research/summary")).data,
  getPlans: async () => (await client.get("/plans")).data,
  getFeaturedContractors: async () => (await client.get("/contractors/featured")).data,
  getDashboardOverview: async () => (await client.get("/dashboard/overview")).data,
  getPricingIntelligence: async () => (await client.get("/admin/pricing-intelligence")).data,
  register: async (payload) => (await client.post("/auth/register", payload)).data,
  login: async (payload) => (await client.post("/auth/login", payload)).data,
  logout: async () => (await client.post("/auth/logout")).data,
  authMe: async () => (await client.get("/auth/me")).data,
  exchangeOAuthSession: async (payload) => (await client.post("/auth/oauth/session", payload)).data,
  getAdminBootstrapStatus: async () => (await client.get("/admin/bootstrap-status")).data,
  bootstrapAdmin: async (payload) => (await client.post("/admin/bootstrap", payload)).data,
  createAnalyticsEvent: async (payload) => (await client.post("/analytics/events", payload)).data,
  createHomeownerProfile: async (payload) => (await client.post("/homeowners/profile", payload)).data,
  getHomeownerProfile: async (id) => (await client.get(`/homeowners/${id}`)).data,
  getHomeownerWorkspace: async () => (await client.get("/profile/homeowner")).data,
  saveHomeownerWorkspace: async (payload) => (await client.put("/profile/homeowner", payload)).data,
  createMeasurement: async (payload) => (await client.post("/measurements", payload)).data,
  getMeasurement: async (id) => (await client.get(`/measurements/${id}`)).data,
  createQuote: async (payload) => (await client.post("/quotes", payload)).data,
  getQuote: async (id) => (await client.get(`/quotes/${id}`)).data,
  createContractorProfile: async (payload) => (await client.post("/contractors/profile", payload)).data,
  getContractorProfile: async (id) => (await client.get(`/contractors/${id}`)).data,
  getContractorWorkspace: async () => (await client.get("/profile/contractor")).data,
  saveContractorWorkspace: async (payload) => (await client.put("/profile/contractor", payload)).data,
  listContractorApiKeys: async () => (await client.get("/contractor/api-keys")).data,
  createContractorApiKey: async () => (await client.post("/contractor/api-keys")).data,
  getEmbedWidget: async (apiKey) => (await client.get(`/embed/widget/${apiKey}`)).data,
  listConversations: async () => (await client.get("/conversations")).data,
  getConversation: async (id) => (await client.get(`/conversations/${id}`)).data,
  startConversation: async (payload) => (await client.post("/conversations", payload)).data,
  sendMessage: async (conversationId, payload) =>
    (await client.post(`/conversations/${conversationId}/messages`, payload)).data,
  addConversationFollowUp: async (conversationId, payload) =>
    (await client.post(`/conversations/${conversationId}/follow-ups`, payload)).data,
  toggleConversationFollowUp: async (conversationId, followUpId) =>
    (await client.post(`/conversations/${conversationId}/follow-ups/${followUpId}/toggle`)).data,
  getAdminOverview: async () => (await client.get("/admin/overview")).data,
  listAdminInvites: async () => (await client.get("/admin/invites")).data,
  createAdminInvite: async (payload) => (await client.post("/admin/invites", payload)).data,
  getInviteDetails: async (token) => (await client.get(`/invites/${token}`)).data,
  acceptInvite: async (payload) => (await client.post("/invites/accept", payload)).data,
  startCheckout: async (payload) =>
    (
      await client.post("/payments/checkout/session", {
        ...payload,
        origin_url: window.location.origin,
      })
    ).data,
  getCheckoutStatus: async (sessionId) =>
    (await client.get(`/payments/checkout/status/${sessionId}`)).data,
};

export { API, BACKEND_URL };