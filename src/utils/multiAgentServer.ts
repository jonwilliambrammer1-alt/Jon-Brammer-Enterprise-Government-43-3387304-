import fs from 'fs';
import path from 'path';
import {
  applySupervisorFeedback,
  buildDeterministicBriefing,
  computeSupervisorHealth,
  createInitialSupervisorState,
  evaluateMaintenanceSweep,
  runSupervisorLearningCycle,
  updateAgentToggle,
  updateScheduleConfig,
  type AgentId,
  type MultiAgentSupervisorState,
  type ServerSignals,
  type SweepTrigger,
} from './multiAgentCore.ts';
import {
  buildAiMeshContextSummary,
  createInitialLearningSummary,
  createInitialNetworkMeshState,
} from './multiAgentLearning.ts';

export class MultiAgentSupervisorServer {
  private state: MultiAgentSupervisorState;
  private timer: NodeJS.Timeout | null = null;
  private readonly vaultDir: string;
  private readonly stateFilePath: string;
  private readonly collectSignals: () => ServerSignals;

  constructor(options: {
    vaultDir: string;
    collectSignals: () => ServerSignals;
  }) {
    this.vaultDir = path.resolve(options.vaultDir);
    this.stateFilePath = path.resolve(this.vaultDir, 'multi-agent-state.json');
    this.collectSignals = options.collectSignals;
    this.state = this.loadState();
  }

  private loadState(): MultiAgentSupervisorState {
    try {
      if (!fs.existsSync(this.stateFilePath)) {
        return createInitialSupervisorState();
      }
      const raw = JSON.parse(fs.readFileSync(this.stateFilePath, 'utf8')) as Partial<MultiAgentSupervisorState>;
      const fallback = createInitialSupervisorState();
      if (!Array.isArray(raw.agents) || raw.agents.length === 0) {
        return fallback;
      }
      return {
        ...fallback,
        autoMaintenanceEnabled:
          typeof raw.autoMaintenanceEnabled === 'boolean'
            ? raw.autoMaintenanceEnabled
            : fallback.autoMaintenanceEnabled,
        intervalSec:
          raw.intervalSec === 60 || raw.intervalSec === 300 || raw.intervalSec === 900 || raw.intervalSec === 3600
            ? raw.intervalSec
            : fallback.intervalSec,
        totalSweeps: typeof raw.totalSweeps === 'number' ? raw.totalSweeps : 0,
        lastSweepAt: typeof raw.lastSweepAt === 'string' ? raw.lastSweepAt : null,
        nextSweepAt: typeof raw.nextSweepAt === 'string' ? raw.nextSweepAt : fallback.nextSweepAt,
        lastBriefing:
          raw.lastBriefing && typeof raw.lastBriefing.text === 'string'
            ? raw.lastBriefing
            : null,
        agents: raw.agents,
        logs: Array.isArray(raw.logs) ? raw.logs.slice(0, 40) : [],
        learning:
          raw.learning && raw.learning.agents && typeof raw.learning.learningGeneration === 'number'
            ? raw.learning
            : createInitialLearningSummary(raw.agents.map((a) => a.id)),
        mesh:
          raw.mesh && raw.mesh.raft && raw.mesh.vectorClock
            ? raw.mesh
            : createInitialNetworkMeshState(raw.agents.map((a) => a.id)),
      };
    } catch {
      return createInitialSupervisorState();
    }
  }

  private saveState(): void {
    try {
      if (!fs.existsSync(this.vaultDir)) {
        fs.mkdirSync(this.vaultDir, { recursive: true });
      }
      if (!this.stateFilePath.startsWith(this.vaultDir + path.sep)) {
        return;
      }
      fs.writeFileSync(this.stateFilePath, JSON.stringify(this.state, null, 2), 'utf8');
    } catch {
      // Non-fatal persistence fallback
    }
  }

  startBackgroundLoop(): void {
    this.runSweep('boot');
    this.restartTimer();
  }

  private restartTimer(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    if (!this.state.autoMaintenanceEnabled) {
      return;
    }
    const intervalMs = this.state.intervalSec * 1000;
    this.timer = setInterval(() => {
      if (!this.state.autoMaintenanceEnabled) return;
      this.runSweep('scheduled');
    }, intervalMs);
    if (typeof this.timer.unref === 'function') {
      this.timer.unref();
    }
  }

  runSweep(trigger: SweepTrigger): {
    state: MultiAgentSupervisorState;
    health: ReturnType<typeof computeSupervisorHealth>;
  } {
    const signals = this.collectSignals();
    this.state = evaluateMaintenanceSweep(this.state, signals, trigger);
    this.saveState();
    return {
      state: this.state,
      health: computeSupervisorHealth(this.state.agents),
    };
  }

  updateConfig(options: {
    autoMaintenanceEnabled?: boolean;
    intervalSec?: number;
    agentId?: AgentId;
    enabled?: boolean;
  }): {
    state: MultiAgentSupervisorState;
    health: ReturnType<typeof computeSupervisorHealth>;
  } {
    if (options.agentId && typeof options.enabled === 'boolean') {
      const validIds = new Set(this.state.agents.map((a) => a.id));
      if (validIds.has(options.agentId)) {
        this.state = updateAgentToggle(this.state, options.agentId, options.enabled);
      }
    }
    if (typeof options.autoMaintenanceEnabled === 'boolean' || options.intervalSec !== undefined) {
      this.state = updateScheduleConfig(this.state, {
        autoMaintenanceEnabled: options.autoMaintenanceEnabled,
        intervalSec: options.intervalSec,
      });
      this.restartTimer();
    }
    this.saveState();
    return {
      state: this.state,
      health: computeSupervisorHealth(this.state.agents),
    };
  }

  saveBriefing(text: string, source: 'gemini' | 'deterministic'): MultiAgentSupervisorState {
    const clean = text.trim() || buildDeterministicBriefing(this.state);
    this.state = {
      ...this.state,
      lastBriefing: {
        text: clean,
        source,
        generatedAt: new Date().toISOString(),
      },
    };
    this.saveState();
    return this.state;
  }

  getSnapshot(): {
    state: MultiAgentSupervisorState;
    health: ReturnType<typeof computeSupervisorHealth>;
    signals: ServerSignals;
  } {
    return {
      state: this.state,
      health: computeSupervisorHealth(this.state.agents),
      signals: this.collectSignals(),
    };
  }

  submitFeedback(agentId: AgentId, rating: 'helpful' | 'needs-tuning'): {
    state: MultiAgentSupervisorState;
    health: ReturnType<typeof computeSupervisorHealth>;
  } {
    const validIds = new Set(this.state.agents.map((a) => a.id));
    if (validIds.has(agentId)) {
      this.state = applySupervisorFeedback(this.state, agentId, rating);
      this.saveState();
    }
    return {
      state: this.state,
      health: computeSupervisorHealth(this.state.agents),
    };
  }

  runLearningCycle(epochs = 3): {
    state: MultiAgentSupervisorState;
    health: ReturnType<typeof computeSupervisorHealth>;
  } {
    this.state = runSupervisorLearningCycle(this.state, epochs);
    this.saveState();
    return {
      state: this.state,
      health: computeSupervisorHealth(this.state.agents),
    };
  }

  getAiContextSummary(): string {
    return buildAiMeshContextSummary(this.state.learning, this.state.mesh);
  }

  buildFallbackBriefing(): string {
    return buildDeterministicBriefing(this.state);
  }
}
