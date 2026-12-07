import { type OAuthProfile, type OAuthProvider } from './oauth-provider.port';

export interface GoogleOAuthOptions {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
}

const AUTHORIZE_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
const TOKEN_URL = 'https://oauth2.googleapis.com/token';

/**
 * Google OpenID Connect provider skeleton. Not registered in `AuthModule` until
 * GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET are configured (see docs/DECISIONS.md).
 */
export class GoogleOAuthProvider implements OAuthProvider {
  readonly id = 'google';

  constructor(private readonly options: GoogleOAuthOptions) {}

  authorizationUrl(state: string, codeChallenge: string): string {
    const params = new URLSearchParams({
      client_id: this.options.clientId,
      redirect_uri: this.options.redirectUri,
      response_type: 'code',
      scope: 'openid email profile',
      state,
      code_challenge: codeChallenge,
      code_challenge_method: 'S256',
    });
    return `${AUTHORIZE_URL}?${params.toString()}`;
  }

  async exchange(code: string, codeVerifier: string): Promise<OAuthProfile> {
    const response = await fetch(TOKEN_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        code_verifier: codeVerifier,
        client_id: this.options.clientId,
        client_secret: this.options.clientSecret,
        redirect_uri: this.options.redirectUri,
        grant_type: 'authorization_code',
      }),
    });
    if (!response.ok) throw new Error(`Google token exchange failed (${response.status})`);
    const body = (await response.json()) as { id_token?: string };
    if (!body.id_token) throw new Error('Google response has no id_token');
    const payload = JSON.parse(
      Buffer.from(body.id_token.split('.')[1] ?? '', 'base64url').toString('utf8'),
    ) as { sub: string; email: string; email_verified?: boolean; name?: string };
    return {
      provider: this.id,
      subject: payload.sub,
      email: payload.email,
      emailVerified: payload.email_verified === true,
      name: payload.name ?? payload.email,
    };
  }
}
