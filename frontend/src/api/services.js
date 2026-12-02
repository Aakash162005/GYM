import { http } from "./http.js";

const get = (path, params) => http.get(path, { params }).then((response) => response.data);
const post = (path, body, headers = {}) =>
  http.post(path, body, { headers }).then((response) => response.data);
const patch = (path, body) => http.patch(path, body).then((response) => response.data);

export const authApi = {
  register: (body) => post("/auth/register", body),
  login: (body) => post("/auth/login", body),
  me: () => get("/auth/me"),
  refresh: () => http.post("/auth/refresh", null, { csrf: true }).then((response) => response.data),
  logout: () => http.post("/auth/logout", null, { csrf: true }).then((response) => response.data),
};

export const publicApi = {
  gym: () => get("/public/gym"),
  plans: (params = { page: 1, limit: 50, sort: "pricePaise:asc" }) =>
    get("/public/membership-plans", params),
};

export const registrationApi = {
  submit: (body, key) =>
    post("/registrations", body, { "Idempotency-Key": key }),
  get: (id) => get(`/registrations/${id}`),
};

export const paymentApi = {
  createOrder: (registrationId, key) =>
    post("/payments/razorpay/orders", { registrationId }, { "Idempotency-Key": key }),
  memberPayments: (params) => get("/member/payments", params),
  adminPayments: (params) => get("/admin/payments", params),
  recordOffline: (paymentId, body, key) =>
    post(`/admin/payments/${paymentId}/transactions`, body, { "Idempotency-Key": key }),
};

export const memberApi = {
  profile: () => get("/member/profile"),
  updateProfile: (body) => patch("/member/profile", body),
  memberships: (params) => get("/member/memberships", params),
  setWhatsappConsent: (body) => patch("/member/whatsapp-consent", body),
};

export const adminApi = {
  summary: (params) => get("/admin/dashboard/summary", params),
  registrations: (params) => get("/admin/registrations", params),
  approveRegistration: (id, body = {}) => post(`/admin/registrations/${id}/approve`, body),
  rejectRegistration: (id, body) => post(`/admin/registrations/${id}/reject`, body),
  members: (params) => get("/admin/members", params),
  plans: (params) => get("/admin/membership-plans", params),
  createPlan: (body) => post("/admin/membership-plans", body),
  updatePlan: (id, body) => patch(`/admin/membership-plans/${id}`, body),
  archivePlan: (id) => post(`/admin/membership-plans/${id}/archive`),
  membershipReport: (params) => get("/admin/reports/memberships", params),
  paymentReport: (params) => get("/admin/reports/payments", params),
};
