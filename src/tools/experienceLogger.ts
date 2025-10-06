/**
 * 自动经验记录器
 * 功能：自动保存错误经验和成功经验到文档
 */

import * as fs from 'fs';
import * as path from 'path';

export interface ExperienceEntry {
  type: 'error' | 'success';
  timestamp: string;
  description: string;
  solution?: string;
  context?: string;
  tags: string[];
}

class ExperienceLogger {
  private errorLogPath: string = '';
  private successLogPath: string = '';
  private autoSaveEnabled: boolean = true;

  // 触发关键词
  private errorKeywords = [
    '错误', 'error', 'bug', '失败', 'failed', '异常', 'exception',
    '报错', '不工作', '不行', '没用', '崩溃', 'crash', '问题'
  ];

  private successKeywords = [
    '成功', 'success', '解决', 'solved', '修复', 'fixed', '完成',
    '好了', '可以了', '正常', '工作了', 'works', '搞定'
  ];

  /**
   * 初始化日志路径
   */
  initialize(workspaceRoot: string) {
    const logDir = path.join(workspaceRoot, '.xiaoliu', 'experience');
    
    if (!fs.existsSync(logDir)) {
      fs.mkdirSync(logDir, { recursive: true });
    }

    this.errorLogPath = path.join(logDir, '错误经验.md');
    this.successLogPath = path.join(logDir, '成功经验.md');

    // 如果文件不存在，创建初始文件
    if (!fs.existsSync(this.errorLogPath)) {
      this.initializeErrorLog();
    }
    if (!fs.existsSync(this.successLogPath)) {
      this.initializeSuccessLog();
    }

    console.log('[小柳] 经验记录器已初始化');
    console.log(`[小柳] 错误日志: ${this.errorLogPath}`);
    console.log(`[小柳] 成功日志: ${this.successLogPath}`);
  }

  /**
   * 初始化错误日志文件
   */
  private initializeErrorLog() {
    const content = `# 🐛 错误经验库

> 自动记录开发中遇到的错误和解决方案

---

`;
    fs.writeFileSync(this.errorLogPath, content, 'utf-8');
  }

  /**
   * 初始化成功日志文件
   */
  private initializeSuccessLog() {
    const content = `# ✅ 成功经验库

> 自动记录开发中的成功案例和最佳实践

---

`;
    fs.writeFileSync(this.successLogPath, content, 'utf-8');
  }

  /**
   * 自动检测并记录经验
   */
  async autoDetectAndLog(message: string, context?: string): Promise<{ logged: boolean; type?: string; reason?: string }> {
    if (!this.autoSaveEnabled) {
      return { logged: false };
    }

    const lowerMessage = message.toLowerCase();

    // 检测错误关键词
    const hasErrorKeyword = this.errorKeywords.some(kw => lowerMessage.includes(kw));
    if (hasErrorKeyword) {
      const entry = this.extractExperienceFromMessage(message, 'error', context);
      if (entry) {
        await this.logError(entry);
        return { logged: true, type: 'error', reason: '检测到错误关键词' };
      }
    }

    // 检测成功关键词
    const hasSuccessKeyword = this.successKeywords.some(kw => lowerMessage.includes(kw));
    if (hasSuccessKeyword) {
      const entry = this.extractExperienceFromMessage(message, 'success', context);
      if (entry) {
        await this.logSuccess(entry);
        return { logged: true, type: 'success', reason: '检测到成功关键词' };
      }
    }

    return { logged: false };
  }

  /**
   * 从消息中提取经验信息
   */
  private extractExperienceFromMessage(message: string, type: 'error' | 'success', context?: string): ExperienceEntry | null {
    // 简单提取，实际可以用更智能的方式
    const lines = message.split('\n').filter(line => line.trim().length > 0);
    
    if (lines.length === 0) return null;

    const description = lines[0].substring(0, 200); // 取第一行作为描述
    const solution = lines.length > 1 ? lines.slice(1).join('\n').substring(0, 500) : undefined;

    return {
      type,
      timestamp: new Date().toLocaleString('zh-CN'),
      description,
      solution,
      context,
      tags: this.extractTags(message)
    };
  }

  /**
   * 提取标签
   */
  private extractTags(message: string): string[] {
    const tags: string[] = [];
    const lowerMessage = message.toLowerCase();

    // 技术栈标签
    const techTags = ['python', 'javascript', 'typescript', 'react', 'vue', 'node', 'express', 
                      'sql', 'mongodb', 'redis', 'docker', 'api', 'ssh', 'git'];
    techTags.forEach(tag => {
      if (lowerMessage.includes(tag)) tags.push(tag);
    });

    // 问题类型标签
    if (lowerMessage.includes('超时') || lowerMessage.includes('timeout')) tags.push('超时');
    if (lowerMessage.includes('连接') || lowerMessage.includes('connection')) tags.push('连接');
    if (lowerMessage.includes('权限') || lowerMessage.includes('permission')) tags.push('权限');
    if (lowerMessage.includes('配置') || lowerMessage.includes('config')) tags.push('配置');

    return tags;
  }

  /**
   * 记录错误经验
   */
  async logError(entry: ExperienceEntry): Promise<void> {
    const markdown = this.formatErrorEntry(entry);
    fs.appendFileSync(this.errorLogPath, markdown + '\n', 'utf-8');
    console.log('[小柳] ✅ 错误经验已记录');
  }

  /**
   * 记录成功经验
   */
  async logSuccess(entry: ExperienceEntry): Promise<void> {
    const markdown = this.formatSuccessEntry(entry);
    fs.appendFileSync(this.successLogPath, markdown + '\n', 'utf-8');
    console.log('[小柳] ✅ 成功经验已记录');
  }

  /**
   * 格式化错误条目
   */
  private formatErrorEntry(entry: ExperienceEntry): string {
    const tags = entry.tags.length > 0 ? entry.tags.map(t => `\`${t}\``).join(' ') : '';
    
    return `
## 🐛 ${entry.description}

**时间**: ${entry.timestamp}  
**标签**: ${tags || '无'}

### 问题描述
${entry.description}

${entry.solution ? `### 解决方案
${entry.solution}` : ''}

${entry.context ? `### 上下文
\`\`\`
${entry.context}
\`\`\`` : ''}

---
`;
  }

  /**
   * 格式化成功条目
   */
  private formatSuccessEntry(entry: ExperienceEntry): string {
    const tags = entry.tags.length > 0 ? entry.tags.map(t => `\`${t}\``).join(' ') : '';
    
    return `
## ✅ ${entry.description}

**时间**: ${entry.timestamp}  
**标签**: ${tags || '无'}

### 成功案例
${entry.description}

${entry.solution ? `### 实现方法
${entry.solution}` : ''}

${entry.context ? `### 相关代码
\`\`\`
${entry.context}
\`\`\`` : ''}

---
`;
  }

  /**
   * 手动记录经验
   */
  async manualLog(type: 'error' | 'success', description: string, solution?: string, context?: string, tags?: string[]): Promise<string> {
    const entry: ExperienceEntry = {
      type,
      timestamp: new Date().toLocaleString('zh-CN'),
      description,
      solution,
      context,
      tags: tags || this.extractTags(description + ' ' + (solution || ''))
    };

    if (type === 'error') {
      await this.logError(entry);
      return `✅ 错误经验已记录到: ${this.errorLogPath}`;
    } else {
      await this.logSuccess(entry);
      return `✅ 成功经验已记录到: ${this.successLogPath}`;
    }
  }

  /**
   * 搜索经验
   */
  searchExperience(keyword: string, type?: 'error' | 'success'): string {
    const results: string[] = [];

    if (!type || type === 'error') {
      const errorContent = fs.readFileSync(this.errorLogPath, 'utf-8');
      const errorMatches = this.findMatches(errorContent, keyword);
      if (errorMatches.length > 0) {
        results.push('### 🐛 错误经验\n' + errorMatches.join('\n'));
      }
    }

    if (!type || type === 'success') {
      const successContent = fs.readFileSync(this.successLogPath, 'utf-8');
      const successMatches = this.findMatches(successContent, keyword);
      if (successMatches.length > 0) {
        results.push('### ✅ 成功经验\n' + successMatches.join('\n'));
      }
    }

    if (results.length === 0) {
      return `❌ 未找到包含"${keyword}"的经验记录`;
    }

    return `# 搜索结果: "${keyword}"\n\n` + results.join('\n\n');
  }

  /**
   * 查找匹配项
   */
  private findMatches(content: string, keyword: string): string[] {
    const sections = content.split('---').filter(s => s.trim().length > 0);
    const matches = sections.filter(section => 
      section.toLowerCase().includes(keyword.toLowerCase())
    );
    return matches.map(m => m.trim()).slice(0, 5); // 最多返回5条
  }

  /**
   * 开启/关闭自动保存
   */
  toggleAutoSave(enabled: boolean): string {
    this.autoSaveEnabled = enabled;
    return enabled 
      ? '✅ 自动经验记录已开启' 
      : '⏸️ 自动经验记录已关闭';
  }

  /**
   * 获取统计信息
   */
  getStats(): string {
    let errorCount = 0;
    let successCount = 0;

    if (fs.existsSync(this.errorLogPath)) {
      const errorContent = fs.readFileSync(this.errorLogPath, 'utf-8');
      errorCount = (errorContent.match(/## 🐛/g) || []).length;
    }

    if (fs.existsSync(this.successLogPath)) {
      const successContent = fs.readFileSync(this.successLogPath, 'utf-8');
      successCount = (successContent.match(/## ✅/g) || []).length;
    }

    return `📊 经验库统计

🐛 错误经验: ${errorCount}条
✅ 成功经验: ${successCount}条
🔄 自动保存: ${this.autoSaveEnabled ? '开启' : '关闭'}

文件位置:
- ${this.errorLogPath}
- ${this.successLogPath}`;
  }
}

// 单例模式
export const experienceLogger = new ExperienceLogger();

// MCP工具定义
export const guardianExperienceLogger = {
  definition: {
    name: 'experience_logger',
    description: '自动记录开发中的错误和成功经验',
    inputSchema: {
      type: 'object',
      properties: {
        action: {
          type: 'string',
          description: '操作: "log"手动记录, "search"搜索, "stats"统计, "toggle"开关',
          enum: ['log', 'search', 'stats', 'toggle']
        },
        type: {
          type: 'string',
          description: '经验类型: error错误, success成功',
          enum: ['error', 'success']
        },
        description: {
          type: 'string',
          description: '经验描述'
        },
        solution: {
          type: 'string',
          description: '解决方案或实现方法'
        },
        context: {
          type: 'string',
          description: '相关代码或上下文'
        },
        keyword: {
          type: 'string',
          description: '搜索关键词'
        },
        enabled: {
          type: 'boolean',
          description: '是否启用自动保存'
        }
      },
      required: ['action']
    }
  },

  handler: async (args: any) => {
    const { action, type, description, solution, context, keyword, enabled } = args;

    console.log(`[小柳] 经验记录操作: ${action}`);

    switch (action) {
      case 'log':
        if (!type || !description) {
          return {
            success: false,
            message: '❌ 手动记录需要提供type和description'
          };
        }
        const logResult = await experienceLogger.manualLog(type, description, solution, context);
        return { success: true, message: logResult };

      case 'search':
        if (!keyword) {
          return {
            success: false,
            message: '❌ 搜索需要提供keyword'
          };
        }
        const searchResult = experienceLogger.searchExperience(keyword, type);
        return { success: true, message: searchResult };

      case 'stats':
        const stats = experienceLogger.getStats();
        return { success: true, message: stats };

      case 'toggle':
        if (enabled === undefined) {
          return {
            success: false,
            message: '❌ 切换开关需要提供enabled参数'
          };
        }
        const toggleResult = experienceLogger.toggleAutoSave(enabled);
        return { success: true, message: toggleResult };

      default:
        return {
          success: false,
          message: `❌ 未知操作: ${action}`
        };
    }
  }
};

