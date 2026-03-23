import * as fs from 'fs';
import * as path from 'path';
import { homedir } from 'os';

export interface AgentActivity {
  sessionId: string;
  projectHash: string;
  tool: string | null;
  timestamp: number;
}

type ActivityCallback = (activity: AgentActivity) => void;

export class AgentTracker {
  private watchers: fs.FSWatcher[] = [];
  private filePositions = new Map<string, number>();
  private callback: ActivityCallback;
  private scanInterval: ReturnType<typeof setInterval> | null = null;

  constructor(callback: ActivityCallback) {
    this.callback = callback;
  }

  start(): void {
    this.scanForSessions();
    // Re-scan for new sessions every 10 seconds
    this.scanInterval = setInterval(() => this.scanForSessions(), 10000);
  }

  stop(): void {
    if (this.scanInterval) {
      clearInterval(this.scanInterval);
      this.scanInterval = null;
    }
    for (const w of this.watchers) {
      try { w.close(); } catch { /* ignore */ }
    }
    this.watchers = [];
    this.filePositions.clear();
  }

  private scanForSessions(): void {
    const claudeDir = path.join(homedir(), '.claude', 'projects');
    if (!fs.existsSync(claudeDir)) return;

    try {
      const projects = fs.readdirSync(claudeDir);
      for (const proj of projects) {
        const convDir = path.join(claudeDir, proj, 'conversations');
        if (!fs.existsSync(convDir)) continue;

        try {
          const files = fs.readdirSync(convDir).filter(f => f.endsWith('.jsonl'));
          for (const file of files) {
            const fullPath = path.join(convDir, file);
            if (!this.filePositions.has(fullPath)) {
              this.watchFile(fullPath, proj, file.replace('.jsonl', ''));
            }
          }
        } catch { /* ignore permission errors */ }
      }
    } catch { /* ignore */ }
  }

  private watchFile(filePath: string, projectHash: string, sessionId: string): void {
    // Start from end of file (don't replay history)
    try {
      const stat = fs.statSync(filePath);
      this.filePositions.set(filePath, stat.size);
    } catch {
      this.filePositions.set(filePath, 0);
    }

    try {
      const watcher = fs.watch(filePath, () => {
        this.readNewLines(filePath, projectHash, sessionId);
      });
      this.watchers.push(watcher);
    } catch { /* ignore */ }
  }

  private readNewLines(filePath: string, projectHash: string, sessionId: string): void {
    try {
      const stat = fs.statSync(filePath);
      const pos = this.filePositions.get(filePath) || 0;
      if (stat.size <= pos) return;

      const fd = fs.openSync(filePath, 'r');
      const buf = Buffer.alloc(stat.size - pos);
      fs.readSync(fd, buf, 0, buf.length, pos);
      fs.closeSync(fd);
      this.filePositions.set(filePath, stat.size);

      const lines = buf.toString('utf8').split('\n').filter(l => l.trim());
      for (const line of lines) {
        try {
          const obj = JSON.parse(line);
          const tool = this.extractTool(obj);
          this.callback({
            sessionId,
            projectHash,
            tool,
            timestamp: Date.now(),
          });
        } catch { /* skip malformed lines */ }
      }
    } catch { /* ignore read errors */ }
  }

  private extractTool(obj: any): string | null {
    // Claude Code JSONL format varies — check common patterns
    if (obj.type === 'tool_use' && obj.name) return obj.name;
    if (obj.type === 'content_block_start' && obj.content_block?.type === 'tool_use') {
      return obj.content_block.name || null;
    }
    if (obj.tool_name) return obj.tool_name;
    // Assistant message with tool_use content blocks
    if (obj.message?.content) {
      for (const block of obj.message.content) {
        if (block.type === 'tool_use') return block.name;
      }
    }
    // Text response = thinking
    if (obj.type === 'text' || obj.type === 'content_block_delta') return 'thinking';
    return null;
  }
}
