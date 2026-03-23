import { Plugin } from 'obsidian';
import { PixelAgentsView, VIEW_TYPE_PIXEL_AGENTS } from './src/view';

export default class PixelAgentsPlugin extends Plugin {
  async onload(): Promise<void> {
    // Resolve asset path relative to plugin directory
    const basePath = this.app.vault.adapter.getResourcePath(
      `${this.manifest.dir}/assets`
    );

    this.registerView(VIEW_TYPE_PIXEL_AGENTS, (leaf) =>
      new PixelAgentsView(leaf, basePath),
    );

    // Ribbon icon
    this.addRibbonIcon('monitor', 'Pixel Agents', () => {
      this.activateView();
    });

    // Command palette
    this.addCommand({
      id: 'open-pixel-agents',
      name: 'Open Pixel Agents',
      callback: () => this.activateView(),
    });
  }

  async onunload(): Promise<void> {
    this.app.workspace.detachLeavesOfType(VIEW_TYPE_PIXEL_AGENTS);
  }

  private async activateView(): Promise<void> {
    const existing = this.app.workspace.getLeavesOfType(VIEW_TYPE_PIXEL_AGENTS);
    if (existing.length > 0) {
      this.app.workspace.revealLeaf(existing[0]);
      return;
    }

    const leaf = this.app.workspace.getRightLeaf(false);
    if (leaf) {
      await leaf.setViewState({
        type: VIEW_TYPE_PIXEL_AGENTS,
        active: true,
      });
      this.app.workspace.revealLeaf(leaf);
    }
  }
}
