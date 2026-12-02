import * as authService from "../services/authService.js";

export async function register(req, res) {
  const result = await authService.registerMember(req.body, { requestId: req.requestId });
  res.status(201).json({ data: result });
}

export async function login(req, res) {
  const result = await authService.login(req.body, { userAgent: req.get("User-Agent") || "" });
  authService.setSessionCookies(res, result.refreshToken, result.csrfToken);
  const { refreshToken, csrfToken, ...body } = result;
  res.status(200).json({ data: body });
}

export async function refresh(req, res) {
  const result = await authService.refreshSession(req.cookies?.[authService.authCookieNames.refresh], {
    userAgent: req.get("User-Agent") || "",
  });
  authService.setSessionCookies(res, result.refreshToken, result.csrfToken);
  const { refreshToken, csrfToken, ...body } = result;
  res.status(200).json({ data: body });
}

export async function logout(req, res) {
  await authService.logout(req.auth.accountId, req.cookies?.[authService.authCookieNames.refresh]);
  authService.clearSessionCookies(res);
  res.status(204).end();
}

export async function me(req, res) {
  const data = await authService.currentUser(req.auth.accountId);
  res.status(200).json({ data });
}
