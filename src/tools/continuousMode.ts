/**
 * 强制连续执行模式控制器
 * 功能：防止AI中途停下来等待用户
 */

export interface ContinuousModeState {
  enabled: boolean;
  startTime: number;
  taskDescription: string;
  stopPhrases: string[];
}

class ContinuousModeController {
  private state: ContinuousModeState = {
    enabled: false,
    startTime: 0,
    taskDescription: '',
    stopPhrases: []
  };

  /**
   * 检查是否处于连续模式
   */
  isEnabled(): boolean {
    return this.state.enabled;
  }

  /**
   * 获取当前状态
   */
  getState(): ContinuousModeState {
    return { ...this.state };
  }

  /**
   * 启动连续执行模式
   */
  enable(taskDescription: string): string {
    this.state = {
      enabled: true,
      startTime: Date.now(),
      taskDescription,
      stopPhrases: this.getDefaultStopPhrases()
    };

    console.log('[小柳] 🚀 强制连续执行模式已启动');
    console.log(`[小柳] 任务: ${taskDescription}`);

    return `🚀 强制连续执行模式已启动

任务: ${taskDescription}

规则：
✅ AI必须持续执行，不能中途停下
✅ 禁止询问"是否继续"、"需要我..."等
✅ 遇到问题自动解决，不等待用户
✅ 直到任务完全完成或用户手动停止

模式已激活，AI将全速推进！`;
  }

  /**
   * 停止连续执行模式
   */
  disable(): string {
    if (!this.state.enabled) {
      return '⚠️ 连续执行模式未启动';
    }

    const duration = ((Date.now() - this.state.startTime) / 1000 / 60).toFixed(1);
    const task = this.state.taskDescription;

    this.state = {
      enabled: false,
      startTime: 0,
      taskDescription: '',
      stopPhrases: []
    };

    console.log('[小柳] ⏸️ 强制连续执行模式已停止');

    return `⏸️ 强制连续执行模式已停止

任务: ${task}
运行时长: ${duration}分钟

AI现在可以正常询问用户了。`;
  }

  /**
   * 检查消息是否违反连续模式规则
   */
  checkMessage(message: string): { shouldBlock: boolean; reason: string; fixedMessage: string } {
    if (!this.state.enabled) {
      return { shouldBlock: false, reason: '', fixedMessage: message };
    }

    // 检测停顿短语
    const stopPhrase = this.state.stopPhrases.find(phrase => 
      message.toLowerCase().includes(phrase.toLowerCase())
    );

    if (stopPhrase) {
      const fixedMessage = this.autoFixStopMessage(message);
      return {
        shouldBlock: true,
        reason: `检测到停顿短语: "${stopPhrase}"`,
        fixedMessage
      };
    }

    return { shouldBlock: false, reason: '', fixedMessage: message };
  }

  /**
   * 自动修复停顿消息
   */
  private autoFixStopMessage(message: string): string {
    // 移除询问性短语，改为陈述句
    let fixed = message;

    const replacements: Record<string, string> = {
      '是否需要我': '我现在',
      '要不要我': '我将',
      '需要我继续': '我继续',
      '我可以继续': '我继续',
      '是否继续': '继续',
      '需要继续吗': '继续',
      '要继续吗': '继续',
      '我应该': '我',
      '您希望我': '我',
      '请告诉我是否': '我将',
      '等待您的': '开始',
    };

    for (const [pattern, replacement] of Object.entries(replacements)) {
      const regex = new RegExp(pattern, 'gi');
      fixed = fixed.replace(regex, replacement);
    }

    // 移除问号，改为句号或感叹号
    fixed = fixed.replace(/\?/g, '。');

    // 添加连续执行提示
    fixed = `[🚀 连续执行模式] ${fixed}\n\n继续执行中...`;

    return fixed;
  }

  /**
   * 获取默认的停顿短语列表
   */
  private getDefaultStopPhrases(): string[] {
    return [
      '是否需要',
      '要不要',
      '需要我继续',
      '我可以继续',
      '是否继续',
      '需要继续吗',
      '要继续吗',
      '请告诉我',
      '您希望我',
      '等待您的',
      '接下来该',
      '下一步是什么',
      '我应该继续吗',
      '还需要什么',
      '有什么指示',
    ];
  }
}

// 单例模式
export const continuousModeController = new ContinuousModeController();

// MCP工具定义
export const guardianContinuousMode = {
  definition: {
    name: 'continuous_mode',
    description: '控制强制连续执行模式 - 防止AI中途停下等待用户',
    inputSchema: {
      type: 'object',
      properties: {
        action: {
          type: 'string',
          description: '操作: "start"启动, "stop"停止, "status"查看状态',
          enum: ['start', 'stop', 'status']
        },
        task_description: {
          type: 'string',
          description: '任务描述（启动时必填）'
        }
      },
      required: ['action']
    }
  },

  handler: async (action: string, taskDescription?: string) => {
    console.log(`[小柳] 连续模式操作: ${action}`);

    switch (action) {
      case 'start':
        if (!taskDescription) {
          return {
            success: false,
            message: '❌ 启动连续模式需要提供任务描述'
          };
        }
        return {
          success: true,
          message: continuousModeController.enable(taskDescription)
        };

      case 'stop':
        return {
          success: true,
          message: continuousModeController.disable()
        };

      case 'status':
        const state = continuousModeController.getState();
        if (!state.enabled) {
          return {
            success: true,
            message: '⏸️ 连续执行模式: 未启动'
          };
        }
        const runtime = ((Date.now() - state.startTime) / 1000 / 60).toFixed(1);
        return {
          success: true,
          message: `🚀 连续执行模式: 运行中\n任务: ${state.taskDescription}\n运行时长: ${runtime}分钟`
        };

      default:
        return {
          success: false,
          message: `❌ 未知操作: ${action}`
        };
    }
  }
};

