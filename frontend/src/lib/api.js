import axios from "axios";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const client = axios.create({
  baseURL: API,
});

export const api = {
  getResearchSummary: async () => (await client.get("/research/summary")).data,
  getPlans: async () => (await client.get("/plans")).data,
  getFeaturedContractors: async () => (await client.get("/contractors/featured")).data,
  getDashboardOverview: async () => (await client.get("/dashboard/overview")).data,
  getPricingIntelligence: async () => (await client.get("/admin/pricing-intelligence")).data,
  createHomeownerProfile: async (payload) => (await client.post("/homeowners/profile", payload)).data,
  getHomeownerProfile: async (id) => (await client.get(`/homeowners/${id}`)).data,
  createMeasurement: async (payload) => (await client.post("/measurements", payload)).data,
  getMeasurement: async (id) => (await client.get(`/measurements/${id}`)).data,
  createQuote: async (payload) => (await client.post("/quotes", payload)).data,
  getQuote: async (id) => (await client.get(`/quotes/${id}`)).data,
  createContractorProfile: async (payload) => (await client.post("/contractors/profile", payload)).data,
  getContractorProfile: async (id) => (await client.get(`/contractors/${id}`)).data,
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