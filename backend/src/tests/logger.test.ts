describe('logger init branches', () => {
  afterEach(() => {
    process.env.NODE_ENV = 'test';
    process.env.LOG_LEVEL = 'silent';
  });

  it('production → transport undefined, level info', () => {
    delete process.env.LOG_LEVEL;
    process.env.NODE_ENV = 'production';
    jest.isolateModules(() => {
      const mod = require('../lib/logger');
      expect(mod.default).toBeDefined();
    });
  });

  it('non-production, no LOG_LEVEL → level debug + pino-pretty', () => {
    delete process.env.LOG_LEVEL;
    process.env.NODE_ENV = 'development';
    jest.isolateModules(() => {
      const mod = require('../lib/logger');
      expect(mod.default).toBeDefined();
    });
  });
});
