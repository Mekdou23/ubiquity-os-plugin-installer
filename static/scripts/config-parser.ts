import YAML from "yaml";
import { Plugin, PluginConfig } from "../types/plugins";
import { toastNotification } from "../utils/toaster";

export class ConfigParser {
  repoConfig: string;

  constructor() {
    this.repoConfig = "";
  }

  parseConfig(config: string): PluginConfig {
    try {
      const parsed = YAML.parse(config) as PluginConfig | null;
      if (!parsed || !Array.isArray(parsed.plugins)) {
        return { plugins: [] };
      }

      // Enforce non-opinionated defaults: strip empty `with` objects
      const cleanedPlugins: Plugin[] = parsed.plugins.map((plugin) => {
        if (!plugin.uses || !Array.isArray(plugin.uses)) {
          return plugin;
        }

        const cleanedUses = plugin.uses.map((use) => {
          if (use.with && Object.keys(use.with).length === 0) {
            const { with: _with, ...rest } = use;
            return rest;
          }
          return use;
        });

        return { ...plugin, uses: cleanedUses };
      });

      return { plugins: cleanedPlugins };
    } catch (error) {
      console.error("Failed to parse config:", error);
      return { plugins: [] };
    }
  }

  addPlugin(plugin: Plugin) {
    const currentConfig = this.parseConfig(this.repoConfig);
    currentConfig.plugins.push(plugin);
    this.repoConfig = YAML.stringify(currentConfig);
  }

  saveConfig(config: string) {
    this.repoConfig = config;
  }

  writeBlankConfig() {
    this.repoConfig = YAML.stringify({ plugins: [] });
  }

  async fetchUserInstalledConfig(org: string, octokit: any): Promise<Plugin[]> {
    try {
      const { data } = await octokit.rest.repos.getContent({
        owner: org,
        repo: "ubiquity-os-config",
        path: "config.yml",
      });
      const content = Buffer.from(data.content, "base64").toString("utf-8");
      const parsed = this.parseConfig(content);
      return parsed.plugins;
    } catch (error) {
      console.error("Failed to fetch user installed config:", error);
      return [];
    }
  }

  async createOrUpdateFileContents(org: string, repo: string, path: string, octokit: any) {
    try {
      const { data } = await octokit.rest.repos.getContent({
        owner: org,
        repo,
        path,
      });
      const sha = data.sha;
      await octokit.rest.repos.updateFile({
        owner: org,
        repo,
        path,
        message: "Update config",
        content: Buffer.from(this.repoConfig).toString("base64"),
        sha,
      });
    } catch (error) {
      await octokit.rest.repos.createFile({
        owner: org,
        repo,
        path,
        message: "Create config",
        content: Buffer.from(this.repoConfig).toString("base64"),
      });
    }
  }
}
