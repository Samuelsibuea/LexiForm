process.env.USE_PERSISTENCE = process.env.USE_PERSISTENCE || 'true';
process.env.DB_PATH = process.env.DB_PATH || ':memory:';
process.env.NODE_ENV = 'test';
process.env.LOG_LEVEL = 'silent';
process.env['JWT_SECRET'] = process.env['JWT_SECRET'] || 'test-jwt-secret';
process.env.LTI_CONSUMER_KEY = 'test-key';
process.env['LTI_SHARED_SECRET'] = process.env['LTI_SHARED_SECRET'] || 'test-lti-secret';
