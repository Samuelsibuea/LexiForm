import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { config } from '../config';

/**
 * PHASE 2 — LTI 1.3 scaffold.
 * Verifies an LMS-launched id_token (JWT). Supports HS256 (shared secret, dev)
 * or RS256 (platform public key, prod). Real LTI also requires the OIDC login
 * flow + platform registration — those are out of scope for this scaffold.
 */

export function ltiConfigured(): boolean {
  return Boolean(config.ltiConsumerKey && (config.ltiSharedSecret || process.env.LTI_PLATFORM_PUBLIC_KEY));
}

export function verifyLtiToken(token: string): Record<string, any> {
  if (!ltiConfigured()) throw new Error('LTI_NOT_CONFIGURED');
  const publicKey = process.env.LTI_PLATFORM_PUBLIC_KEY;
  if (publicKey) {
    try {
      return jwt.verify(token, publicKey, { algorithms: ['RS256'] }) as Record<string, any>;
    } catch (e: any) {
      throw new Error(`LTI_VERIFY_FAILED: ${e.message}`);
    }
  }
  // HS256 fallback using shared secret
  try {
    return jwt.verify(token, config.ltiSharedSecret, { algorithms: ['HS256'] }) as Record<string, any>;
  } catch (e: any) {
    throw new Error(`LTI_VERIFY_FAILED: ${e.message}`);
  }
}

/** Build a signed id_token for local/dev testing (HS256). Not for production. */
export function issueTestToken(claims: Record<string, any>): string {
  if (!config.ltiSharedSecret) throw new Error('LTI_SHARED_SECRET_REQUIRED');
  return jwt.sign(claims, config.ltiSharedSecret, { algorithm: 'HS256', expiresIn: '1h' });
}

export function buildLaunchParams(returnUrl: string): Record<string, string> {
  if (!ltiConfigured()) throw new Error('LTI_NOT_CONFIGURED');
  const nonce = crypto.randomBytes(16).toString('hex');
  return {
    lti_message_type: 'basic-lti-launch-request',
    lti_version: 'LTI-1.3',
    oauth_consumer_key: config.ltiConsumerKey,
    oauth_nonce: nonce,
    oauth_timestamp: String(Math.floor(Date.now() / 1000)),
    launch_presentation_return_url: returnUrl,
  };
}
