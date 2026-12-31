import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import {
  INTEGRITY_TARGETS,
  evaluateFrameworkReadiness,
  type FrameworkSnapshot,
  type IntegrityCheckResult,
} from './frameworkNetworkCore.ts';

interface BaselineFile {
  lockedAt: string;
  hashes: Record<string, string>;
}

export class FrameworkNetworkServer {
  private readonly rootDir: string;
  private readonly vaultDir: string;
  private readonly baselinePath: string;
  private readonly getEnvSignals: () => {
    geminiConfigured: boolean;
    persistentVaultKey: boolean;
  };
  private baseline: BaselineFile | null = null;

  constructor(options: {
    rootDir: string;
    vaultDir: string;
    getEnvSignals: () => { geminiConfigured: boolean; persistentVaultKey: boolean };
  }) {
    this.rootDir = path.resolve(options.rootDir);
    this.vaultDir = path.resolve(options.vaultDir);
    this.baselinePath = path.resolve(this.vaultDir, 'framework-baseline.json');
    this.getEnvSignals = options.getEnvSignals;
    this.baseline = this.loadBaseline();
  }

  private loadBaseline(): BaselineFile | null {
    try {
      if (!fs.existsSync(this.baselinePath)) return null;
      const parsed = JSON.parse(fs.readFileSync(this.baselinePath, 'utf8')) as Partial<BaselineFile>;
      if (parsed && parsed.hashes && typeof parsed.hashes === 'object') {
        return {
          lockedAt: typeof parsed.lockedAt === 'string' ? parsed.lockedAt : new Date().toISOString(),
          hashes: parsed.hashes,
        };
      }
      return null;
    } catch {
      return null;
    }
  }

  private saveBaseline(baseline: BaselineFile): void {
    try {
      if (!fs.existsSync(this.vaultDir)) {
        fs.mkdirSync(this.vaultDir, { recursive: true });
      }
      if (!this.baselinePath.startsWith(this.vaultDir + path.sep)) return;
      fs.writeFileSync(this.baselinePath, JSON.stringify(baseline, null, 2), 'utf8');
    } catch {
      // Non-fatal persistence error
    }
  }

  private scanIntegrity(forceLockBaseline = false): {
    checks: IntegrityCheckResult[];
    baselineLocked: boolean;
  } {
    const computedHashes: Record<string, string> = {};
    const checks: IntegrityCheckResult[] = INTEGRITY_TARGETS.map((target) => {
      const resolved = path.resolve(this.rootDir, target.relativePath);
      if (!resolved.startsWith(this.rootDir + path.sep)) {
        return {
          ...target,
          exists: false,
          bytes: 0,
          sha256Short: 'blocked',
          status: 'missing',
          readLatencyMs: 0,
        };
      }

      const start = performance.now();
      try {
        if (!fs.existsSync(resolved)) {
          return {
            ...target,
            exists: false,
            bytes: 0,
            sha256Short: 'missing',
            status: 'missing',
            readLatencyMs: Math.round((performance.now() - start) * 100) / 100,
          };
        }
        const buf = fs.readFileSync(resolved);
        const fullHash = crypto.createHash('sha256').update(buf).digest('hex');
        const elapsed = Math.round((performance.now() - start) * 100) / 100;
        computedHashes[target.id] = fullHash;

        const expectedHash = !forceLockBaseline ? this.baseline?.hashes?.[target.id] : undefined;
        const status: IntegrityCheckResult['status'] =
          expectedHash && expectedHash !== fullHash ? 'changed' : 'verified';

        return {
          ...target,
          exists: true,
          bytes: buf.byteLength,
          sha256Short: fullHash.slice(0, 12),
          status,
          readLatencyMs: elapsed,
        };
      } catch {
        return {
          ...target,
          exists: false,
          bytes: 0,
          sha256Short: 'error',
          status: 'missing',
          readLatencyMs: Math.round((performance.now() - start) * 100) / 100,
        };
      }
    });

    if (forceLockBaseline || !this.baseline) {
      this.baseline = {
        lockedAt: new Date().toISOString(),
        hashes: computedHashes,
      };
      this.saveBaseline(this.baseline);
    }

    return {
      checks,
      baselineLocked: Boolean(this.baseline),
    };
  }

  verify(forceLockBaseline = false): FrameworkSnapshot {
    const { checks, baselineLocked } = this.scanIntegrity(forceLockBaseline);
    const signals = this.getEnvSignals();
    return evaluateFrameworkReadiness({
      integrityChecks: checks,
      geminiConfigured: signals.geminiConfigured,
      persistentVaultKey: signals.persistentVaultKey,
      nodeUptimeSec: process.uptime(),
      baselineLocked,
    });
  }
}
