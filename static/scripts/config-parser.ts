import { Plugin, PluginConfig, PremadeConfigTemplate } from "../types/plugins";
import { parsePremadeTemplate } from "./predefined-configs/template-handler";
import YAML from "yaml";

export class ConfigParser {
  repoConfig: string;

  constructor() {
    this.repoConfig = "";
  }

  addPlugin(plugin: Plugin) {
    const parsed = this.parseConfig(this.repoConfig);
    const existingIndex = parsed.plugins.findIndex((p) => {
      if (!p.uses || !Array.isArray(p.uses)) return false;
      return p.uses.some((u) => u.plugin === plugin.uses?.[0]?.plugin);
    });

    if (existingIndex >= 0) {
      parsed.plugins[existingIndex] = plugin;
    } else {
      parsed.plugins.push(plugin);
    }

    this.repoConfig = YAML.stringify(parsed);
  }

  parseConfig(config: string): PluginConfig {
    const trimmed = config.trim();
    if (!trimmed) {
      return { plugins: [] };
    }

    let parsed: Partial<PluginConfig> | null = null;
    if (trimmed.startsWith("{")) {
      parsed = JSON.parse(trimmed) as Partial<PluginConfig>;
    } else {
      parsed = YAML.parse(trimmed) as Partial<PluginConfig>;
    }

    const plugins = Array.isArray(parsed?.plugins) ? parsed.plugins : [];
    const cleanedPlugins = plugins.map((plugin) => {
      if (!plugin || !Array.isArray(plugin.uses)) {
        return plugin;
      }
      const cleanedUses = plugin.uses.map((use) => {
        if (!use) return use;
        const { with: _with, ...rest } = use;
        if (!_with || Object.keys(_with).length === 0) {
          return rest;
        }
        return use;
      });
      return { ...plugin, uses: cleanedUses };
    });

    return { plugins: cleanedPlugins };
  }

  saveConfig(config: string) {
    this.repoConfig = config;
  }

  writeBlankConfig() {
    this.repoConfig = YAML.stringify({ plugins: [] });
  }

  fetchUserInstalledConfig(org: string, octokit: any): Promise<Plugin[]> {
    return Promise.resolve([]);
  }

  createOrUpdateFileContents(org: string, repo: string, path: string, octokit: any): Promise<void> {
    return Promise.resolve();
  }
}
