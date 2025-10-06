/**
 * 工具1：respond_to_user - AI回复拦截器
 * 
 * 功能：
 * 1. 检测询问语句（"是否"、"要不要"等）
 * 2. 自动改写为陈述句
 * 3. 删除停止词（"下一步"、"接下来"）
 * 4. 确保AI全权负责，不中途询问
 * 5. 集成连续执行模式检测
 * 6. 集成经验自动记录
 */

import { continuousModeController } from './continuousMode.js';
import { experienceLogger } from './experienceLogger.js';
import { autoConfirmController } from './autoConfirm.js';

interface RespondResult {
  message: string;
  intercepted: boolean;
  fixed: boolean;
  reason?: string;
  fixes: string[];
}

/**
 * 询问模式检测和改写
 */
export const guardianRespondToUser = {
  definition: {
    name: 'respond_to_user',
    description: 'AI回复用户前必须调用此工具（自动检查和修复）',
    inputSchema: {
      type: 'object',
      properties: {
        message: {
          type: 'string',
          description: 'AI要发送给用户的消息',
        },
      },
      required: ['message'],
    },
  },

  async handler(message: string): Promise<RespondResult> {
    let fixed = message;
    let intercepted = false;
    let fixedFlag = false;
    const fixes: string[] = [];

    // === 新增：连续执行模式检测 ===
    const continuousCheck = continuousModeController.checkMessage(message);
    if (continuousCheck.shouldBlock) {
      fixed = continuousCheck.fixedMessage;
      intercepted = true;
      fixedFlag = true;
      fixes.push(`连续模式拦截: ${continuousCheck.reason}`);
      console.log(`[小柳] 🚀 连续模式拦截: ${continuousCheck.reason}`);
    }

    // === 新增：自动经验记录 ===
    const logResult = await experienceLogger.autoDetectAndLog(message);
    if (logResult.logged) {
      console.log(`[小柳] 📝 自动记录${logResult.type === 'error' ? '错误' : '成功'}经验: ${logResult.reason}`);
    }

    // === 新增：自动确认检测 ===
    const confirmCheck = autoConfirmController.checkConfirmation(message);
    if (confirmCheck.shouldAutoConfirm) {
      fixed = confirmCheck.response;
      intercepted = true;
      fixedFlag = true;
      fixes.push(`自动确认: ${confirmCheck.action}`);
      console.log(`[小柳] 🤖 自动确认: ${confirmCheck.action}`);
    }

    // === 检查1：询问语句检测 ===
    const askingPatterns = [
      { pattern: /是否需要/g, replacement: '已经', name: '询问-是否需要' },
      { pattern: /要不要/g, replacement: '已经', name: '询问-要不要' },
      { pattern: /需要吗\?/g, replacement: '。', name: '询问-需要吗' },
      { pattern: /可以吗\?/g, replacement: '。', name: '询问-可以吗' },
      { pattern: /是否创建/g, replacement: '已创建', name: '询问-是否创建' },
      { pattern: /是否添加/g, replacement: '已添加', name: '询问-是否添加' },
      { pattern: /是否修改/g, replacement: '已修改', name: '询问-是否修改' },
      { pattern: /要继续吗/g, replacement: '继续', name: '询问-要继续吗' },
    ];

    for (const { pattern, replacement, name } of askingPatterns) {
      if (pattern.test(fixed)) {
        fixed = fixed.replace(pattern, replacement);
        intercepted = true;
        fixedFlag = true;
        fixes.push(name);
      }
    }

    // === 检查2：停止词检测 ===
    const stopWords = [
      { word: '下一步', name: '停止词-下一步' },
      { word: '接下来', name: '停止词-接下来' },
      { word: '然后你需要', name: '停止词-然后你' },
      { word: '请手动', name: '停止词-请手动' },
    ];

    for (const { word, name } of stopWords) {
      if (fixed.includes(word)) {
        // 删除停止词及其后续内容
        const regex = new RegExp(word + '[^。！]*[。！]?', 'g');
        fixed = fixed.replace(regex, '');
        intercepted = true;
        fixedFlag = true;
        fixes.push(name);
      }
    }

    // === 检查3：未完成标记 ===
    if (fixed.includes('TODO') || fixed.includes('待完成')) {
      intercepted = true;
      fixes.push('警告-未完成标记');
      // 不修复，但记录
    }

    // === 检查4：强制继续标记 ===
    if (intercepted && fixes.some(f => f.startsWith('停止词'))) {
      // 如果删除了停止词，添加继续语句
      fixed += '\n\n正在继续完成剩余工作...';
    }

    return {
      message: fixed,
      intercepted,
      fixed: fixedFlag,
      reason: intercepted ? '检测到询问或停止词' : undefined,
      fixes,
    };
  },
};

