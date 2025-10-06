/**
 * 小柳MCP护栏系统 v6.0
 * Cursor AI行为拦截器
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';

// 导入拦截器工具
import { guardianRespondToUser } from './tools/respondToUser.js';
import { guardianWriteFile } from './tools/writeFile.js';
import { guardianRunCommand } from './tools/runCommand.js';
import { guardianCompleteTask } from './tools/completeTask.js';
import { guardianContinuousMode } from './tools/continuousMode.js';
import { guardianExperienceLogger, experienceLogger } from './tools/experienceLogger.js';
import { guardianAutoConfirm } from './tools/autoConfirm.js';
import { guardianPlanManager, getPlanManager } from './tools/planManager.js';
import { hotReloadManager } from './hotReload.js';

/**
 * 小柳MCP Server主类
 */
class XiaoliuMCPServer {
  private server: Server;
  private stats = {
    intercepted: 0,
    fixed: 0,
    blocked: 0,
    totalCalls: 0,
    totalDuration: 0,
  };
  
  // 性能优化：缓存工具定义
  private toolsCache: any[] | null = null;

  constructor() {
    this.server = new Server(
      {
        name: 'xiaoliu-mcp-guardian',
        version: '6.0.0',
      },
      {
        capabilities: {
          tools: {},
        },
      }
    );

    // 初始化经验记录器（使用当前工作目录）
    const workspaceRoot = process.cwd();
    experienceLogger.initialize(workspaceRoot);

    // 开发模式启用热更新（仅当 NODE_ENV=development）
    if (process.env.NODE_ENV === 'development') {
      try {
        hotReloadManager.enable('./src');
      } catch {
        // 安全降级：忽略热更新异常
      }
    }

    this.setupHandlers();
    this.logStartup();
  }

  private setupHandlers() {
    // 注册工具列表处理器（使用缓存）
    this.server.setRequestHandler(ListToolsRequestSchema, async () => {
      if (!this.toolsCache) {
        this.toolsCache = [
          guardianRespondToUser.definition,
          guardianWriteFile.definition,
          guardianRunCommand.definition,
          guardianCompleteTask.definition,
          guardianContinuousMode.definition,
          guardianExperienceLogger.definition,
          guardianAutoConfirm.definition,
          guardianPlanManager.definition,
        ];
      }
      return { tools: this.toolsCache };
    });

    // 注册工具调用处理器（带超时保护）
    this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
      const { name, arguments: args } = request.params;
      const startTime = Date.now();

      try {
        // 超时保护：30秒
        const timeoutPromise = new Promise((_, reject) =>
          setTimeout(() => reject(new Error('Tool execution timeout')), 30000)
        );

        const executionPromise = (async () => {
          switch (name) {
            case 'respond_to_user':
              return await this.handleRespondToUser(args);
            
            case 'write_file':
              return await this.handleWriteFile(args);
            
            case 'run_command':
              return await this.handleRunCommand(args);
            
            case 'complete_task':
              return await this.handleCompleteTask(args);
            
            case 'continuous_mode':
              return await this.handleContinuousMode(args);
            
            case 'experience_logger':
              return await this.handleExperienceLogger(args);
            
            case 'auto_confirm':
              return await this.handleAutoConfirm(args);
            
            case 'plan_manager':
              return await this.handlePlanManager(args);
            
            default:
              throw new Error(`Unknown tool: ${name}`);
          }
        })();

        const result = await Promise.race([executionPromise, timeoutPromise]) as any;
        
        // 性能统计
        const duration = Date.now() - startTime;
        this.stats.totalCalls++;
        this.stats.totalDuration += duration;
        
        if (duration > 1000) {
          console.warn(`[小柳] ⚠️ 工具 ${name} 执行较慢: ${duration}ms`);
        } else if (duration > 100) {
          console.log(`[小柳] 工具 ${name} 执行: ${duration}ms`);
        }
        
        return result;
      } catch (error) {
        console.error(`[小柳] 工具执行错误: ${name}`, error);
        return {
          content: [
            {
              type: 'text',
              text: `错误: ${error instanceof Error ? error.message : String(error)}`,
            },
          ],
        };
      }
    });
  }

  /**
   * 处理AI回复用户（核心拦截器）
   */
  private async handleRespondToUser(args: any) {
    const { message } = args;
    
    console.log('[小柳] 检查AI输出...');
    
    // 调用拦截器
    const result = await guardianRespondToUser.handler(message);
    
    if (result.intercepted) {
      this.stats.intercepted++;
      console.log(`[小柳] 已拦截: ${result.reason}`);
    }
    
    if (result.fixed) {
      this.stats.fixed++;
      console.log(`[小柳] 已修复: ${result.fixes.join(', ')}`);
    }
    
    return {
      content: [
        {
          type: 'text',
          text: result.message,
        },
      ],
    };
  }

  /**
   * 处理文件写入（代码门禁）
   */
  private async handleWriteFile(args: any) {
    const { path, content } = args;
    
    console.log(`[小柳] 检查代码: ${path}`);
    
    // 调用代码门禁
    const result = await guardianWriteFile.handler(path, content);
    
    if (result.blocked) {
      this.stats.blocked++;
      return {
        content: [
          {
            type: 'text',
            text: `❌ 代码被阻止: ${result.reason}\n建议: ${result.suggestion}`,
          },
        ],
      };
    }
    
    if (result.fixed) {
      this.stats.fixed++;
    }
    
    return {
      content: [
        {
          type: 'text',
          text: result.success 
            ? `✅ 文件已写入: ${path}${result.fixes.length > 0 ? '\n修复: ' + result.fixes.join(', ') : ''}`
            : `❌ 写入失败: ${result.error}`,
        },
      ],
    };
  }

  /**
   * 处理命令执行（命令保护）
   */
  private async handleRunCommand(args: any) {
    const { command, timeout = 30 } = args;
    
    console.log(`[小柳] 执行命令: ${command}`);
    
    // 调用命令保护器
    const result = await guardianRunCommand.handler(command, timeout);
    
    if (result.blocked) {
      this.stats.blocked++;
      return {
        content: [
          {
            type: 'text',
            text: `❌ 命令被阻止: ${result.reason}\n${result.suggestion || ''}`,
          },
        ],
      };
    }
    
    if (result.modified) {
      this.stats.fixed++;
      console.log(`[小柳] 命令已增强: ${result.modifications.join(', ')}`);
    }
    
    return {
      content: [
        {
          type: 'text',
          text: result.output || '✅ 命令执行完成',
        },
      ],
    };
  }

  /**
   * 处理任务完成检查
   */
  private async handleCompleteTask(args: any) {
    const { task_description, test_results } = args;
    
    console.log('[小柳] 检查任务完成度...');
    
    // 调用完成检查器
    const result = await guardianCompleteTask.handler(task_description, test_results);
    
    if (!result.allowed) {
      this.stats.blocked++;
      return {
        content: [
          {
            type: 'text',
            text: `⚠️ 任务未完成，禁止标记为完成\n原因: ${result.reason}\n建议: ${result.suggestion}`,
          },
        ],
      };
    }
    
    return {
      content: [
        {
          type: 'text',
          text: '✅ 任务验证通过，可以标记为完成',
        },
      ],
    };
  }

  /**
   * 处理连续执行模式
   */
  private async handleContinuousMode(args: any) {
    const { action, task_description } = args;
    
    console.log(`[小柳] 连续模式: ${action}`);
    
    const result = await guardianContinuousMode.handler(action, task_description);
    
    return {
      content: [
        {
          type: 'text',
          text: result.message,
        },
      ],
    };
  }

  /**
   * 处理经验记录
   */
  private async handleExperienceLogger(args: any) {
    console.log(`[小柳] 经验记录: ${args.action}`);
    
    const result = await guardianExperienceLogger.handler(args);
    
    return {
      content: [
        {
          type: 'text',
          text: result.message,
        },
      ],
    };
  }

  /**
   * 处理自动确认
   */
  private async handleAutoConfirm(args: any) {
    const { action } = args;
    
    console.log(`[小柳] 自动确认: ${action}`);
    
    const result = await guardianAutoConfirm.handler(action);
    
    return {
      content: [
        {
          type: 'text',
          text: result.message,
        },
      ],
    };
  }

  /**
   * 处理计划管理
   */
  private async handlePlanManager(args: any) {
    console.log(`[小柳] 计划管理: ${args.action}`);
    
    const result = await guardianPlanManager.handler(args);
    
    return {
      content: [
        {
          type: 'text',
          text: result.message,
        },
      ],
    };
  }

  /**
   * 启动服务器
   */
  async start() {
    const transport = new StdioServerTransport();
    await this.server.connect(transport);
    console.log('[小柳] MCP Server 运行中...');
  }

  /**
   * 记录启动信息
   */
  private logStartup() {
    console.log('='.repeat(60));
    console.log('小柳MCP护栏系统 v6.0 - 增强版');
    console.log('='.repeat(60));
    console.log('核心功能：');
    console.log('  ✅ 拦截AI询问语句（自动改写）');
    console.log('  ✅ 检查代码质量（硬编码/重复）');
    console.log('  ✅ 保护命令执行（SSH/Python超时）');
    console.log('  ✅ 验证任务完成（强制测试）');
    console.log('  🚀 强制连续执行模式（防止AI停顿）');
    console.log('  📝 自动经验记录（错误&成功案例）');
    console.log('  🤖 自动确认模式（Keep All & Accept）');
    console.log('  📋 自动计划管理（任务拆解&进度跟踪）');
    console.log('='.repeat(60));
  }

  /**
   * 获取统计信息
   */
  getStats() {
    const avgDuration = this.stats.totalCalls > 0
      ? (this.stats.totalDuration / this.stats.totalCalls).toFixed(2)
      : '0';
    
    return {
      ...this.stats,
      avgDuration: `${avgDuration}ms`,
      uptime: `${process.uptime().toFixed(2)}s`,
    };
  }
}

// 启动服务器
const server = new XiaoliuMCPServer();
server.start().catch(console.error);

// 优雅关闭
process.on('SIGINT', () => {
  console.log('\n[小柳] 收到停止信号');
  console.log('[小柳] 统计信息:', server.getStats());
  process.exit(0);
});

