/**
 * Extension point for social sign-in (not enabled yet, see docs/DECISIONS.md).
 * To enable Google: implement this port in `google-oauth.provider.ts`, add
 * `GET /auth/oauth/:provider` (redirect to `authorizationUrl`) and
 * `GET /auth/oauth/:provider/callback` (exchange → find-or-create user → `SessionIssuer.start`),
 * and a `UserIdentity(provider, subject, userId)` table.
 */
export interface OAuthProfile {
  provider: string;
  subject: string;
  email: string;
  emailVerified: boolean;
  name: string;
}

export interface OAuthProvider {
  readonly id: string;
  authorizationUrl(state: string, codeVerifier: string): string;
  exchange(code: string, codeVerifier: string): Promise<OAuthProfile>;
}

export const OAUTH_PROVIDERS = Symbol('OAuthProviders');
