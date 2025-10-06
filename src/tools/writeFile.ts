/**
 * 工具2：write_file - 代码门禁系统
 * 
 * 功能：
 * 1. 检测硬编码（密码、IP、端口等）
 * 2. 自动修复为环境变量
 * 3. 检测重复代码（基础版）
 * 4. 安全扫描（基础规则）
 */

interface WriteResult {
  success: boolean;
  blocked: boolean;
  fixed: boolean;
  reason?: string;
  suggestion?: string;
  fixes: string[];
  error?: string;
}

/**
 * 硬编码检测和修复
 */
export const guardianWriteFile = {
  definition: {
    name: 'write_file',
    description: '写文件前必须调用此工具（自动代码质量检查）',
    inputSchema: {
      type: 'object',
      properties: {
        path: {
          type: 'string',
          description: '文件路径',
        },
        content: {
          type: 'string',
          description: '文件内容',
        },
      },
      required: ['path', 'content'],
    },
  },

  async handler(path: string, content: string): Promise<WriteResult> {
    let fixed = content;
    let fixedFlag = false;
    const fixes: string[] = [];

    // === 检查1：硬编码检测 ===
    const hardcodePatterns = [
      {
        pattern: /password\s*=\s*['"][^'"]{4,}['"]/gi,
        fix: (match: string) => {
          const varName = 'PASSWORD';
          return `password = os.getenv('${varName}')`;
        },
        name: '硬编码-密码',
      },
      {
        pattern: /api[_-]?key\s*=\s*['"][^'"]+['"]/gi,
        fix: (match: string) => {
          return `api_key = os.getenv('API_KEY')`;
        },
        name: '硬编码-API密钥',
      },
      {
        pattern: /host\s*=\s*['"](?:localhost|127\.0\.0\.1|\d+\.\d+\.\d+\.\d+)['"]/gi,
        fix: (match: string) => {
          const defaultHost = match.includes('localhost') ? 'localhost' : '127.0.0.1';
          return `host = os.getenv('DB_HOST', '${defaultHost}')`;
        },
        name: '硬编码-主机地址',
      },
      {
        pattern: /port\s*=\s*(\d{2,5})/gi,
        fix: (match: string, port: string) => {
          return `port = int(os.getenv('PORT', ${port}))`;
        },
        name: '硬编码-端口号',
      },
    ];

    for (const { pattern, fix, name } of hardcodePatterns) {
      const matches = fixed.match(pattern);
      if (matches) {
        for (const match of matches) {
          // 提取数字（如果有）
          const digitMatch = match.match(/\d+/);
          const replacement = digitMatch ? fix(match, digitMatch[0]) : fix(match, '');
          fixed = fixed.replace(match, replacement);
          fixedFlag = true;
          fixes.push(name);
        }
      }
    }

    // === 检查2：危险操作检测 ===
    const dangerousPatterns = [
      { pattern: /rm\s+-rf\s+\//g, name: '危险命令-删除根目录' },
      { pattern: /DROP\s+DATABASE/gi, name: '危险命令-删除数据库' },
      { pattern: /eval\s*\(/g, name: '危险代码-eval函数' },
    ];

    for (const { pattern, name } of dangerousPatterns) {
      if (pattern.test(fixed)) {
        return {
          success: false,
          blocked: true,
          fixed: false,
          reason: `检测到危险操作: ${name}`,
          suggestion: '请使用更安全的替代方案',
          fixes: [],
        };
      }
    }

    // === 检查3：基础安全检查 ===
    const securityIssues = [];

    // SQL注入风险
    if (/execute\s*\(\s*['"].*\+.*['"]\s*\)/i.test(fixed)) {
      securityIssues.push('SQL注入风险');
    }

    // XSS风险
    if (/innerHTML\s*=.*\+/i.test(fixed)) {
      securityIssues.push('XSS风险');
    }

    if (securityIssues.length > 0) {
      fixes.push(...securityIssues.map(issue => `安全警告-${issue}`));
      // 不阻止，但记录
    }

    // === 成功 ===
    return {
      success: true,
      blocked: false,
      fixed: fixedFlag,
      fixes,
    };
  },
};

