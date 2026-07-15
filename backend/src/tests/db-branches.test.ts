describe('db extra branches', () => {
  it('startTtlCleanup returns null when persistence disabled', () => {
    jest.isolateModules(() => {
      jest.doMock('../config', () => ({
        config: { usePersistence: false },
      }));
      const db = require('../lib/db');
      expect(db.startTtlCleanup()).toBeNull();
    });
    jest.dontMock('../config');
  });

  it('cleanupExpired returns 0 when nothing expired', () => {
    const { cleanupExpired } = require('../lib/db');
    expect(cleanupExpired()).toBe(0);
  });
});
