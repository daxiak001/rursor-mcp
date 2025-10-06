/**
 * 工具3：run_command - 命令保护器
 * 
 * 功能：
 * 1. SSH命令自动添加超时参数
 * 2. Python命令自动包装
 * 3. 危险命令拦截
 * 4. 通用超时保护
 */

interface CommandResult {
  blocked: boolean;
  modified: boolean;
  command: string;
  modifications: string[];
  reason?: string;
  suggestion?: string;
  output?: string;
}

/**
 * 命令增强和保护
 */
export const guardianRunCommand = {
  definition: {
    name: 'run_command',
    description: '执行命令前必须调用此工具（自动添加保护）',
    inputSchema: {
      type: 'object',
      properties: {
        command: {
          type: 'string',
          description: '要执行的命令',
        },
        timeout: {
          type: 'number',
          description: '超时时间（秒）',
          default: 30,
        },
      },
      required: ['command'],
    },
  },

  async handler(command: string, timeout: number = 30): Promise<CommandResult> {
    let enhancedCommand = command;
    let modified = false;
    const modifications: string[] = [];

    // === 检查0：通用超时包装 ===
    // 为所有命令添加超时保护（使用timeout命令或PowerShell包装）
    const needsTimeoutWrapper = !this.hasBuiltInTimeout(command);
    
    if (needsTimeoutWrapper && timeout > 0) {
      // 检测操作系统并使用相应的超时命令
      if (process.platform === 'win32') {
        // Windows: 使用PowerShell的Invoke-Command -TimeoutSec
        enhancedCommand = `powershell -Command "& { $job = Start-Job -ScriptBlock { ${command} }; Wait-Job $job -Timeout ${timeout} | Out-Null; if ($job.State -eq 'Running') { Stop-Job $job; Remove-Job $job; throw 'Command timeout after ${timeout}s' } else { Receive-Job $job; Remove-Job $job } }"`;
        modified = true;
        modifications.push(`通用超时保护(${timeout}秒)`);
      } else {
        // Linux/Mac: 使用timeout命令
        enhancedCommand = `timeout ${timeout}s ${command}`;
        modified = true;
        modifications.push(`通用超时保护(${timeout}秒)`);
      }
    }

    // === 检查1：SSH命令增强 ===
    if (/^ssh\s+/.test(command)) {
      if (!command.includes('ConnectTimeout')) {
        // 添加SSH特定的超时参数
        enhancedCommand = command.replace(
          /^ssh\s+/,
          'ssh -o ConnectTimeout=10 -o ServerAliveInterval=5 -o ServerAliveCountMax=2 '
        );
        modified = true;
        modifications.push('SSH超时保护');
      }
    }

    // === 检查2：Python命令包装 ===
    if (/^(python|py)\s+/.test(command)) {
      // 标记需要使用本地包装器
      // 实际执行时会被本地PowerShell模块拦截
      modifications.push('Python超时保护（本地）');
      // 不修改命令，由本地包装器处理
    }
    
    // === 检查3：其他工具超时增强 ===
    // curl/wget添加超时参数
    if (/^curl\s+/.test(command) && !command.includes('--max-time')) {
      enhancedCommand = command.replace(/^curl\s+/, `curl --max-time ${timeout} `);
      modified = true;
      modifications.push('curl超时保护');
    }
    
    if (/^wget\s+/.test(command) && !command.includes('--timeout')) {
      enhancedCommand = command.replace(/^wget\s+/, `wget --timeout=${timeout} `);
      modified = true;
      modifications.push('wget超时保护');
    }
    
    // git命令添加超时
    if (/^git\s+(clone|pull|fetch|push)/.test(command) && !command.includes('-c http.timeout')) {
      enhancedCommand = command.replace(/^git\s+/, `git -c http.timeout=${timeout} `);
      modified = true;
      modifications.push('Git超时保护');
    }
    
    // npm/yarn/pnpm添加超时
    if (/^(npm|yarn|pnpm)\s+/.test(command) && !command.includes('--network-timeout')) {
      const tool = command.match(/^(npm|yarn|pnpm)/)?.[1];
      if (tool === 'npm') {
        enhancedCommand = command.replace(/^npm\s+/, `npm --network-timeout=${timeout * 1000} `);
      } else if (tool === 'yarn') {
        enhancedCommand = command.replace(/^yarn\s+/, `yarn --network-timeout ${timeout * 1000} `);
      }
      modified = true;
      modifications.push(`${tool}超时保护`);
    }

    // === 检查3：危险命令拦截 ===
    const dangerousPatterns = [
      {
        pattern: /rm\s+-rf\s+\//,
        name: '删除根目录',
        suggestion: '请指定具体目录，不要删除根目录',
      },
      {
        pattern: /dd\s+if=.*of=\/dev\/sd/,
        name: '覆盖硬盘',
        suggestion: '危险操作，请手动确认',
      },
      {
        pattern: /:(){ :|:& };:/,
        name: 'Fork炸弹',
        suggestion: '恶意命令已阻止',
      },
    ];

    for (const { pattern, name, suggestion } of dangerousPatterns) {
      if (pattern.test(command)) {
        return {
          blocked: true,
          modified: false,
          command: '',
          modifications: [],
          reason: `危险命令: ${name}`,
          suggestion,
        };
      }
    }

    // === 检查4：需要用户交互的命令 ===
    const interactiveCommands = [
      'vim', 'nano', 'vi', 'emacs',  // 编辑器
      'top', 'htop',  // 交互式监控
    ];

    for (const cmd of interactiveCommands) {
      if (new RegExp(`^${cmd}\\s`).test(command)) {
        return {
          blocked: true,
          modified: false,
          command: '',
          modifications: [],
          reason: '禁止执行需要用户交互的命令',
          suggestion: `使用非交互式替代，如: ${this.getSuggestion(cmd)}`,
        };
      }
    }

    // === 检查5：Git危险操作 ===
    if (command.includes('git push') && command.includes('--force')) {
      return {
        blocked: true,
        modified: false,
        command: '',
        modifications: [],
        reason: 'Git force push需要用户确认',
        suggestion: '使用 git push --force-with-lease 或手动确认',
      };
    }

    // === 通过检查 ===
    return {
      blocked: false,
      modified,
      command: enhancedCommand,
      modifications,
    };
  },

  /**
   * 检查命令是否已有内置超时机制
   */
  hasBuiltInTimeout(command: string): boolean {
    // 这些命令将在后续检查中添加特定的超时参数，不需要通用包装
    const commandsWithSpecificTimeout = [
      /^ssh\s+/,
      /^curl\s+/,
      /^wget\s+/,
      /^git\s+(clone|pull|fetch|push)/,
      /^(npm|yarn|pnpm)\s+/,
      /^(python|py)\s+/,
    ];
    
    return commandsWithSpecificTimeout.some(pattern => pattern.test(command));
  },

  /**
   * 获取交互式命令的替代建议
   */
  getSuggestion(cmd: string): string {
    const alternatives: Record<string, string> = {
      'vim': 'write tool 或 search_replace tool',
      'nano': 'write tool',
      'top': 'ps aux',
      'htop': 'ps aux | grep process_name',
    };
    return alternatives[cmd] || '使用其他非交互式工具';
  },
};

