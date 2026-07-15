import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';

const realExit = process.exit;

describe('scripts', () => {
  let exitCode: number | undefined;
  let tmpDir: string;
  let dbPath: string;
  let backupMock: jest.Mock;
  let closeMock: jest.Mock;

  beforeEach(() => {
    exitCode = undefined;
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lexiform-scripts-'));
    dbPath = path.join(tmpDir, 'test.sqlite');
    fs.writeFileSync(dbPath, ''); // placeholder file

    backupMock = jest.fn();
    closeMock = jest.fn();

    process.exit = ((code?: number) => {
      exitCode = code ?? 0;
      throw new Error(`EXIT_${code ?? 0}`);
    }) as any;
  });

  afterEach(() => {
    process.exit = realExit;
    jest.resetModules();
    jest.dontMock('better-sqlite3');
    jest.dontMock('../config');
    jest.dontMock('../lib/logger');
    jest.dontMock('../lib/migrations');
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  function mockLogger() {
    jest.doMock('../lib/logger', () => ({
      __esModule: true,
      default: { warn: jest.fn(), info: jest.fn(), error: jest.fn() },
    }));
  }

  function mockSqlite(opts?: { backupImpl?: (destPath?: string) => void }) {
    jest.doMock('better-sqlite3', () => {
      return jest.fn().mockImplementation(() => ({
        pragma: jest.fn(),
        backup: opts?.backupImpl || backupMock,
        close: closeMock,
        exec: jest.fn(),
        prepare: jest.fn(),
      }));
    });
  }

  it('backup.ts skips :memory:', () => {
    jest.isolateModules(() => {
      jest.doMock('../config', () => ({
        config: { dbPath: ':memory:', usePersistence: true },
      }));
      mockLogger();
      mockSqlite();
      process.argv = ['node', 'backup.ts'];
      try {
        require('../scripts/backup');
      } catch (e: any) {
        expect(e.message).toMatch(/EXIT_0/);
      }
      expect(exitCode).toBe(0);
      expect(backupMock).not.toHaveBeenCalled();
    });
  });

  it('backup.ts writes snapshot + prunes old', () => {
    const dest = path.join(tmpDir, 'backups');
    fs.mkdirSync(dest, { recursive: true });
    const old = path.join(dest, 'lexiform_2000-01-01.db');
    fs.writeFileSync(old, 'old');
    const ancient = Date.now() - 30 * 864e5;
    fs.utimesSync(old, new Date(ancient), new Date(ancient));

    jest.isolateModules(() => {
      jest.doMock('../config', () => ({
        config: { dbPath, usePersistence: true },
      }));
      mockLogger();
      mockSqlite({
        backupImpl: (destPath?: string) => {
          fs.writeFileSync(destPath!, 'backup-bytes');
        },
      });
      process.argv = ['node', 'backup.ts', '--dest', dest, '--keep', '7'];
      try {
        require('../scripts/backup');
      } catch (e: any) {
        expect(e.message).toMatch(/EXIT_0/);
      }
    });

    const files = fs.readdirSync(dest).filter((f) => f.endsWith('.db'));
    expect(files.some((f) => f.startsWith('lexiform_') && f !== 'lexiform_2000-01-01.db')).toBe(
      true,
    );
    expect(fs.existsSync(old)).toBe(false);
  });

  it('migrate.ts --status + run', () => {
    const runMigrations = jest.fn();
    const getSchemaVersion = jest.fn().mockReturnValue(1);
    const getPendingMigrations = jest.fn().mockReturnValue([]);
    const getAllMigrations = jest.fn().mockReturnValue([{ version: 1, name: 'init' }]);

    jest.isolateModules(() => {
      jest.doMock('../config', () => ({
        config: { dbPath, usePersistence: true },
      }));
      mockLogger();
      mockSqlite();
      jest.doMock('../lib/migrations', () => ({
        runMigrations,
        getSchemaVersion,
        getPendingMigrations,
        getAllMigrations,
      }));
      const log = jest.spyOn(console, 'log').mockImplementation(() => {});
      process.argv = ['node', 'migrate.ts', '--status'];
      try {
        require('../scripts/migrate');
      } catch (e: any) {
        expect(e.message).toMatch(/EXIT_0/);
      }
      log.mockRestore();
    });

    jest.isolateModules(() => {
      jest.doMock('../config', () => ({
        config: { dbPath, usePersistence: true },
      }));
      mockLogger();
      mockSqlite();
      jest.doMock('../lib/migrations', () => ({
        runMigrations,
        getSchemaVersion: jest.fn().mockReturnValue(2),
        getPendingMigrations,
        getAllMigrations,
      }));
      const log = jest.spyOn(console, 'log').mockImplementation(() => {});
      process.argv = ['node', 'migrate.ts'];
      try {
        require('../scripts/migrate');
      } catch (e: any) {
        expect(e.message).toMatch(/EXIT_0/);
      }
      expect(runMigrations).toHaveBeenCalled();
      log.mockRestore();
    });
  });

  it('migrate.ts exits when persistence off', () => {
    jest.isolateModules(() => {
      jest.doMock('../config', () => ({
        config: { dbPath, usePersistence: false },
      }));
      mockLogger();
      mockSqlite();
      const err = jest.spyOn(console, 'error').mockImplementation(() => {});
      process.argv = ['node', 'migrate.ts'];
      try {
        require('../scripts/migrate');
      } catch (e: any) {
        expect(e.message).toMatch(/EXIT_0/);
      }
      err.mockRestore();
    });
  });

  it('migrate.ts --status with pending list', () => {
    jest.isolateModules(() => {
      jest.doMock('../config', () => ({
        config: { dbPath, usePersistence: true },
      }));
      mockLogger();
      mockSqlite();
      jest.doMock('../lib/migrations', () => ({
        runMigrations: jest.fn(),
        getSchemaVersion: jest.fn().mockReturnValue(0),
        getPendingMigrations: jest.fn().mockReturnValue([
          { version: 1, name: 'init' },
          { version: 2, name: 'phase2' },
        ]),
        getAllMigrations: jest.fn().mockReturnValue([
          { version: 1, name: 'init' },
          { version: 2, name: 'phase2' },
        ]),
      }));
      const log = jest.spyOn(console, 'log').mockImplementation(() => {});
      process.argv = ['node', 'migrate.ts', '--status'];
      try {
        require('../scripts/migrate');
      } catch (e: any) {
        expect(e.message).toMatch(/EXIT_0/);
      }
      expect(log.mock.calls.flat().join(' ')).toMatch(/Pending/i);
      log.mockRestore();
    });
  });
});
