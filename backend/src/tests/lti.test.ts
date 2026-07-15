import * as lti from '../lib/lti';
import { config } from '../config';

describe('lib/lti', () => {
  const secret = config.ltiSharedSecret;
  const key = config.ltiConsumerKey;
  const pub = process.env.LTI_PLATFORM_PUBLIC_KEY;

  afterEach(() => {
    (config as any).ltiSharedSecret = secret;
    (config as any).ltiConsumerKey = key;
    if (pub === undefined) delete process.env.LTI_PLATFORM_PUBLIC_KEY;
    else process.env.LTI_PLATFORM_PUBLIC_KEY = pub;
  });

  it('not configured → throws', () => {
    (config as any).ltiSharedSecret = '';
    (config as any).ltiConsumerKey = '';
    delete process.env.LTI_PLATFORM_PUBLIC_KEY;
    expect(lti.ltiConfigured()).toBe(false);
    expect(() => lti.verifyLtiToken('x.y.z')).toThrow('LTI_NOT_CONFIGURED');
    expect(() => lti.buildLaunchParams('https://return')).toThrow('LTI_NOT_CONFIGURED');
  });

  it('issueTestToken requires secret', () => {
    (config as any).ltiSharedSecret = '';
    expect(() => lti.issueTestToken({ sub: '1', email: 'a@b.c' })).toThrow(
      'LTI_SHARED_SECRET_REQUIRED',
    );
  });

  it('HS256 sign + verify + verify fail', () => {
    (config as any).ltiSharedSecret = 'shared-secret';
    (config as any).ltiConsumerKey = 'consumer';
    delete process.env.LTI_PLATFORM_PUBLIC_KEY;

    const token = lti.issueTestToken({ sub: 'student-1', email: 's@x.io' });
    expect(typeof token).toBe('string');
    const claims = lti.verifyLtiToken(token);
    expect(claims.sub).toBe('student-1');

    expect(() => lti.verifyLtiToken('not.a.jwt')).toThrow(/LTI_VERIFY_FAILED/);
  });

  it('RS256 verify path throws LTI_VERIFY_FAILED', () => {
    (config as any).ltiSharedSecret = 'shared-secret';
    (config as any).ltiConsumerKey = 'consumer';
    process.env.LTI_PLATFORM_PUBLIC_KEY = 'dummy-public-key';
    expect(() => lti.verifyLtiToken('any.token.here')).toThrow(/LTI_VERIFY_FAILED/);
  });

  it('buildLaunchParams returns LTI params when configured', () => {
    (config as any).ltiSharedSecret = 'shared-secret';
    (config as any).ltiConsumerKey = 'consumer';
    delete process.env.LTI_PLATFORM_PUBLIC_KEY;
    const p = lti.buildLaunchParams('https://lms.example/return');
    expect(p.lti_message_type).toBe('basic-lti-launch-request');
    expect(p.lti_version).toBe('LTI-1.3');
    expect(p.oauth_consumer_key).toBe('consumer');
    expect(p.oauth_nonce).toBeDefined();
    expect(p.launch_presentation_return_url).toBe('https://lms.example/return');
  });
});
