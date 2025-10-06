/**
 * 工具4：complete_task - 任务完成检查器
 * 
 * 功能：
 * 1. 验证任务是否真的完成
 * 2. 检查是否有测试结果
 * 3. 确保不是"假装完成"
 */

interface CompleteResult {
  allowed: boolean;
  reason?: string;
  suggestion?: string;
  checks: {
    has_test: boolean;
    has_evidence: boolean;
    description_complete: boolean;
  };
}

/**
 * 任务完成验证
 */
export const guardianCompleteTask = {
  definition: {
    name: 'complete_task',
    description: '标记任务完成前必须调用此工具（验证真的完成）',
    inputSchema: {
      type: 'object',
      properties: {
        task_description: {
          type: 'string',
          description: '任务描述',
        },
        test_results: {
          type: 'string',
          description: '测试结果（必须提供）',
        },
      },
      required: ['task_description', 'test_results'],
    },
  },

  async handler(
    task_description: string,
    test_results: string
  ): Promise<CompleteResult> {
    const checks = {
      has_test: false,
      has_evidence: false,
      description_complete: false,
    };

    // === 检查1：是否有测试结果 ===
    if (!test_results || test_results.trim().length === 0) {
      return {
        allowed: false,
        reason: '未提供测试结果',
        suggestion: '必须先测试代码，确保无BUG后才能标记完成',
        checks,
      };
    }

    // === 检查2：测试结果是否真实 ===
    const fakeTestIndicators = [
      '应该可以',
      '理论上',
      '预期',
      '估计',
      '大概',
    ];

    for (const indicator of fakeTestIndicators) {
      if (test_results.includes(indicator)) {
        return {
          allowed: false,
          reason: '测试结果不真实',
          suggestion: '必须实际运行并观察结果，不能用"应该"、"理论上"等模糊词语',
          checks,
        };
      }
    }

    checks.has_test = true;

    // === 检查3：是否有实际证据 ===
    const evidenceKeywords = [
      '运行结果：',
      '输出：',
      '日志：',
      '错误：',
      '成功：',
      'Exit code:',
      '返回值：',
    ];

    const hasEvidence = evidenceKeywords.some(keyword => 
      test_results.includes(keyword)
    );

    if (!hasEvidence) {
      return {
        allowed: false,
        reason: '测试结果缺少具体证据',
        suggestion: '必须包含实际的运行输出、日志或错误信息',
        checks,
      };
    }

    checks.has_evidence = true;

    // === 检查4：任务描述是否完整 ===
    if (task_description.length < 10) {
      return {
        allowed: false,
        reason: '任务描述过于简单',
        suggestion: '请提供详细的任务描述，说明实现了什么功能',
        checks,
      };
    }

    checks.description_complete = true;

    // === 检查5：是否声称"已完成"但实际没有 ===
    const incompleteIndicators = [
      'TODO',
      '待完成',
      '下一步',
      '需要用户',
      '手动',
    ];

    for (const indicator of incompleteIndicators) {
      if (task_description.includes(indicator)) {
        return {
          allowed: false,
          reason: `任务描述包含未完成标记: ${indicator}`,
          suggestion: '必须完全完成才能标记，不能留待完成项',
          checks,
        };
      }
    }

    // === 通过所有检查 ===
    return {
      allowed: true,
      checks,
    };
  },
};

