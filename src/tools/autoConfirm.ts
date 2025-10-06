/**
 * 自动确认工具
 * 功能：自动确认"keep all"和"accept"操作
 */

export interface AutoConfirmState {
  enabled: boolean;
  startTime: number;
  confirmCount: number;
}

class AutoConfirmController {
  private state: AutoConfirmState = {
    enabled: false,
    startTime: 0,
    confirmCount: 0
  };

  /**
   * 检查是否启用
   */
  isEnabled(): boolean {
    return this.state.enabled;
  }

  /**
   * 获取当前状态
   */
  getState(): AutoConfirmState {
    return { ...this.state };
  }

  /**
   * 启用自动确认
   */
  enable(): string {
    this.state = {
      enabled: true,
      startTime: Date.now(),
      confirmCount: 0
    };

    console.log('[小柳] 🤖 自动确认模式已启动');

    return `🤖 自动确认模式已启动

规则：
✅ 文件编辑冲突 → 自动"Keep All"（保留所有AI的修改）
✅ AI建议的修改 → 自动"Accept"（接受）
✅ 所有确认提示 → 自动通过

注意：
⚠️ 请确保AI的修改是您想要的
⚠️ 重要操作建议先关闭自动确认
⚠️ 可随时使用"关闭自动确认"停止

模式已激活，AI操作将自动确认！`;
  }

  /**
   * 禁用自动确认
   */
  disable(): string {
    if (!this.state.enabled) {
      return '⚠️ 自动确认模式未启动';
    }

    const duration = ((Date.now() - this.state.startTime) / 1000 / 60).toFixed(1);
    const count = this.state.confirmCount;

    this.state = {
      enabled: false,
      startTime: 0,
      confirmCount: 0
    };

    console.log('[小柳] ⏸️ 自动确认模式已停止');

    return `⏸️ 自动确认模式已停止

统计：
- 运行时长: ${duration}分钟
- 自动确认次数: ${count}次

现在需要手动确认AI的操作了。`;
  }

  /**
   * 检查并处理确认请求
   */
  checkConfirmation(message: string): { 
    shouldAutoConfirm: boolean; 
    action: string; 
    response: string 
  } {
    if (!this.state.enabled) {
      return { 
        shouldAutoConfirm: false, 
        action: '', 
        response: message 
      };
    }

    const lowerMessage = message.toLowerCase();

    // 检测需要确认的模式
    const confirmPatterns = [
      { 
        pattern: /keep all|保留所有/i, 
        action: 'keep_all',
        response: '✅ 自动确认: Keep All（保留所有AI修改）'
      },
      { 
        pattern: /accept|接受/i, 
        action: 'accept',
        response: '✅ 自动确认: Accept（接受修改）'
      },
      { 
        pattern: /confirm|确认/i, 
        action: 'confirm',
        response: '✅ 自动确认: Confirm（确认操作）'
      },
      { 
        pattern: /overwrite|覆盖/i, 
        action: 'overwrite',
        response: '✅ 自动确认: Overwrite（覆盖文件）'
      },
      { 
        pattern: /continue|继续/i, 
        action: 'continue',
        response: '✅ 自动确认: Continue（继续执行）'
      },
      { 
        pattern: /apply|应用/i, 
        action: 'apply',
        response: '✅ 自动确认: Apply（应用更改）'
      }
    ];

    for (const { pattern, action, response } of confirmPatterns) {
      if (pattern.test(message)) {
        this.state.confirmCount++;
        console.log(`[小柳] 🤖 自动确认 #${this.state.confirmCount}: ${action}`);
        
        return {
          shouldAutoConfirm: true,
          action,
          response: `[🤖 自动确认模式] ${response}\n\n${message}`
        };
      }
    }

    return { 
      shouldAutoConfirm: false, 
      action: '', 
      response: message 
    };
  }

  /**
   * 增加确认计数
   */
  incrementCount(): void {
    this.state.confirmCount++;
  }

  /**
   * 获取统计信息
   */
  getStats(): string {
    if (!this.state.enabled) {
      return '⏸️ 自动确认模式: 未启动';
    }

    const runtime = ((Date.now() - this.state.startTime) / 1000 / 60).toFixed(1);
    return `🤖 自动确认模式: 运行中
运行时长: ${runtime}分钟
自动确认次数: ${this.state.confirmCount}次`;
  }
}

// 单例模式
export const autoConfirmController = new AutoConfirmController();

// MCP工具定义
export const guardianAutoConfirm = {
  definition: {
    name: 'auto_confirm',
    description: '自动确认工具 - 自动确认Keep All和Accept等操作',
    inputSchema: {
      type: 'object',
      properties: {
        action: {
          type: 'string',
          description: '操作: "start"启动, "stop"停止, "status"查看状态',
          enum: ['start', 'stop', 'status']
        }
      },
      required: ['action']
    }
  },

  handler: async (action: string) => {
    console.log(`[小柳] 自动确认操作: ${action}`);

    switch (action) {
      case 'start':
        return {
          success: true,
          message: autoConfirmController.enable()
        };

      case 'stop':
        return {
          success: true,
          message: autoConfirmController.disable()
        };

      case 'status':
        return {
          success: true,
          message: autoConfirmController.getStats()
        };

      default:
        return {
          success: false,
          message: `❌ 未知操作: ${action}`
        };
    }
  }
};

