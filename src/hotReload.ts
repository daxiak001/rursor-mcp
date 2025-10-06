/**
 * 热更新模块
 * 功能：监控文件变化，自动重新加载
 */

import * as fs from 'fs';
import * as path from 'path';

export class HotReloadManager {
  private watchers: fs.FSWatcher[] = [];
  private reloadCallbacks: Map<string, () => void> = new Map();
  private enabled: boolean = false;

  /**
   * 启用热更新
   */
  enable(sourceDir: string = './src') {
    if (this.enabled) {
      console.log('[热更新] 已经启用');
      return;
    }

    this.enabled = true;
    console.log('[热更新] 🔥 启动热更新监控...');
    console.log(`[热更新] 监控目录: ${sourceDir}`);

    // 监控源代码目录
    const watcher = fs.watch(sourceDir, { recursive: true }, (eventType, filename) => {
      if (filename && filename.endsWith('.ts')) {
        console.log(`[热更新] 📝 检测到文件变化: ${filename}`);
        this.triggerReload(filename);
      }
    });

    this.watchers.push(watcher);
    console.log('[热更新] ✅ 热更新已启用');
  }

  /**
   * 禁用热更新
   */
  disable() {
    if (!this.enabled) {
      return;
    }

    this.watchers.forEach(watcher => watcher.close());
    this.watchers = [];
    this.enabled = false;
    console.log('[热更新] ⏸️ 热更新已禁用');
  }

  /**
   * 注册重载回调
   */
  onReload(moduleName: string, callback: () => void) {
    this.reloadCallbacks.set(moduleName, callback);
  }

  /**
   * 触发重载
   */
  private triggerReload(filename: string) {
    // 清除Node.js模块缓存
    const modulePath = path.resolve(filename.replace('.ts', '.js'));
    delete require.cache[modulePath];

    // 触发回调
    this.reloadCallbacks.forEach((callback, name) => {
      try {
        console.log(`[热更新] 🔄 重新加载模块: ${name}`);
        callback();
      } catch (error) {
        console.error(`[热更新] ❌ 重载失败: ${name}`, error);
      }
    });

    console.log('[热更新] ✅ 热更新完成');
  }

  /**
   * 是否启用
   */
  isEnabled(): boolean {
    return this.enabled;
  }
}

// 单例
export const hotReloadManager = new HotReloadManager();

