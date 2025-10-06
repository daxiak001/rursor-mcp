/**
 * 计划管理器
 * 功能：自动生成、跟踪、验证开发计划
 */

import * as fs from 'fs';
import * as path from 'path';

// ==================== 类型定义 ====================

export interface Step {
  id: number;
  name: string;
  estimatedTime: number;  // 分钟
  actualTime?: number;
  status: 'pending' | 'in_progress' | 'completed' | 'partial';
  startTime?: Date;
  endTime?: Date;
  testResult?: string;
  files?: string[];
  required?: boolean;
  detectedWork?: boolean;  // 是否是检测到的已完成工作
  dependencies?: number[];  // 依赖的步骤ID
}

export interface Issue {
  description: string;
  timestamp: Date;
  solution?: string;
  duration?: number;  // 解决用时（分钟）
}

export interface Plan {
  id: string;
  task: string;
  steps: Step[];
  acceptanceCriteria: string[];
  status: 'pending' | 'in_progress' | 'completed' | 'failed';
  createdAt: Date;
  completedAt?: Date;
  estimatedTime: number;
  actualTime?: number;
  issues: Issue[];
  mode?: 'normal' | 'takeover';  // 正常创建 or 中途接管
  detectedWork?: any;  // 检测到的已有工作
}

export interface WorkspaceAnalysis {
  files: FileInfo[];
  completed: DetectedWork[];
  partial: DetectedWork[];
  notStarted: string[];
}

export interface FileInfo {
  path: string;
  content: string;
  createdTime?: Date;
  modifiedTime?: Date;
}

export interface DetectedWork {
  step: string;
  status: 'completed' | 'partial';
  files: string[];
  confidence: number;  // 0-1，检测置信度
  detectedAt: Date;
}

// ==================== 计划管理器类 ====================

export class PlanManager {
  private currentPlan: Plan | null = null;
  private planDir: string = '';
  
  constructor(workspaceRoot: string) {
    this.planDir = path.join(workspaceRoot, '.xiaoliu', 'plans');
    this.ensurePlanDir();
  }
  
  /**
   * 确保计划目录存在
   */
  private ensurePlanDir(): void {
    if (!fs.existsSync(this.planDir)) {
      fs.mkdirSync(this.planDir, { recursive: true });
    }
  }
  
  /**
   * 创建新计划
   */
  async createPlan(taskDescription: string): Promise<Plan> {
    console.log('[计划] 📋 创建开发计划...');
    
    // 1. 分析任务
    const steps = this.breakdownTask(taskDescription);
    const acceptanceCriteria = this.defineAcceptance(taskDescription);
    const estimatedTime = steps.reduce((sum, s) => sum + s.estimatedTime, 0);
    
    // 2. 创建计划对象
    const plan: Plan = {
      id: `PLAN-${Date.now()}`,
      task: taskDescription,
      steps: steps,
      acceptanceCriteria: acceptanceCriteria,
      status: 'pending',
      createdAt: new Date(),
      estimatedTime: estimatedTime,
      issues: [],
      mode: 'normal'
    };
    
    this.currentPlan = plan;
    
    // 3. 保存计划文件
    await this.savePlan(plan);
    
    console.log(`[计划] ✅ 计划已创建，共 ${steps.length} 个步骤`);
    console.log(`[计划] ⏱️ 预计总时间：${estimatedTime} 分钟`);
    
    return plan;
  }
  
  /**
   * 中途接管 - 检测已有工作并生成补充计划
   */
  async takeoverInProgress(
    taskDescription: string, 
    workspaceRoot: string
  ): Promise<Plan> {
    console.log('[计划] 🔍 中途接管模式启动...');
    
    // 1. 扫描工作区
    const analysis = await this.analyzeWorkspace(workspaceRoot);
    
    console.log(`[计划] 已检测到 ${analysis.completed.length} 个完成步骤`);
    console.log(`[计划] 已检测到 ${analysis.partial.length} 个部分完成步骤`);
    
    // 2. 生成原始步骤
    const allSteps = this.breakdownTask(taskDescription);
    
    // 3. 标记已完成的步骤
    const stepsWithStatus = this.matchDetectedWork(allSteps, analysis);
    
    // 4. 生成补充步骤（为已完成但未测试的步骤添加测试）
    const supplementarySteps = this.generateSupplementarySteps(stepsWithStatus);
    
    // 5. 合并步骤
    const finalSteps = [...supplementarySteps, ...stepsWithStatus];
    
    // 6. 创建计划
    const plan: Plan = {
      id: `PLAN-${Date.now()}`,
      task: taskDescription,
      steps: finalSteps,
      acceptanceCriteria: this.defineAcceptance(taskDescription),
      status: 'in_progress',
      createdAt: new Date(),
      estimatedTime: finalSteps.reduce((sum, s) => sum + s.estimatedTime, 0),
      issues: [],
      mode: 'takeover',
      detectedWork: analysis
    };
    
    this.currentPlan = plan;
    await this.savePlan(plan);
    
    console.log(`[计划] ✅ 补充计划已生成`);
    console.log(`[计划] 📊 总步骤：${finalSteps.length}`);
    console.log(`[计划] 🔧 补充步骤：${supplementarySteps.length}`);
    
    return plan;
  }
  
  /**
   * 任务拆解
   */
  private breakdownTask(task: string): Step[] {
    const steps: Step[] = [];
    const lowerTask = task.toLowerCase();
    
    // 关键词识别拆解
    if (lowerTask.includes('数据库') || lowerTask.includes('模型') || lowerTask.includes('表')) {
      steps.push({
        id: steps.length + 1,
        name: '创建数据库模型',
        estimatedTime: 15,
        status: 'pending',
        required: true
      });
    }
    
    if (lowerTask.includes('用户') && (lowerTask.includes('注册') || lowerTask.includes('登录'))) {
      if (lowerTask.includes('注册')) {
        steps.push({
          id: steps.length + 1,
          name: '实现用户注册功能',
          estimatedTime: 20,
          status: 'pending',
          required: true
        });
      }
      if (lowerTask.includes('登录')) {
        steps.push({
          id: steps.length + 1,
          name: '实现用户登录功能',
          estimatedTime: 20,
          status: 'pending',
          required: true
        });
      }
    }
    
    if (lowerTask.includes('权限') || lowerTask.includes('角色')) {
      steps.push({
        id: steps.length + 1,
        name: '实现权限控制',
        estimatedTime: 30,
        status: 'pending',
        required: true
      });
    }
    
    if (lowerTask.includes('api') || lowerTask.includes('接口')) {
      steps.push({
        id: steps.length + 1,
        name: '实现API接口',
        estimatedTime: 30,
        status: 'pending',
        required: true
      });
    }
    
    // 必须包含测试步骤
    steps.push({
      id: steps.length + 1,
      name: '编写测试用例',
      estimatedTime: Math.max(20, steps.length * 5),
      status: 'pending',
      required: true
    });
    
    steps.push({
      id: steps.length + 1,
      name: '手动验证功能',
      estimatedTime: 15,
      status: 'pending',
      required: true
    });
    
    return steps;
  }
  
  /**
   * 定义验收标准
   */
  private defineAcceptance(task: string): string[] {
    const criteria: string[] = [];
    
    criteria.push('所有步骤执行完成');
    criteria.push('所有测试通过');
    criteria.push('手动验证成功');
    criteria.push('代码质量检查通过');
    
    if (task.toLowerCase().includes('文档')) {
      criteria.push('文档编写完成');
    }
    
    return criteria;
  }
  
  /**
   * 分析工作区
   */
  private async analyzeWorkspace(workspaceRoot: string): Promise<WorkspaceAnalysis> {
    const files: FileInfo[] = [];
    const completed: DetectedWork[] = [];
    const partial: DetectedWork[] = [];
    
    // 扫描常见目录
    const dirsToScan = ['src', 'models', 'routes', 'controllers', 'services', '.'];
    
    for (const dir of dirsToScan) {
      const fullPath = path.join(workspaceRoot, dir);
      if (fs.existsSync(fullPath)) {
        await this.scanDirectory(fullPath, files);
      }
    }
    
    // 分析文件识别已完成工作
    for (const file of files) {
      const detectedWork = this.analyzeFile(file);
      if (detectedWork) {
        if (detectedWork.status === 'completed') {
          completed.push(detectedWork);
        } else {
          partial.push(detectedWork);
        }
      }
    }
    
    return {
      files,
      completed,
      partial,
      notStarted: []
    };
  }
  
  /**
   * 扫描目录
   */
  private async scanDirectory(dir: string, files: FileInfo[]): Promise<void> {
    try {
      const items = fs.readdirSync(dir);
      
      for (const item of items) {
        const fullPath = path.join(dir, item);
        const stat = fs.statSync(fullPath);
        
        if (stat.isFile() && (item.endsWith('.py') || item.endsWith('.js') || item.endsWith('.ts'))) {
          const content = fs.readFileSync(fullPath, 'utf-8');
          files.push({
            path: fullPath,
            content,
            createdTime: stat.birthtime,
            modifiedTime: stat.mtime
          });
        } else if (stat.isDirectory() && !item.startsWith('.') && item !== 'node_modules') {
          await this.scanDirectory(fullPath, files);
        }
      }
    } catch (error) {
      // 忽略无法访问的目录
    }
  }
  
  /**
   * 分析文件识别工作
   */
  private analyzeFile(file: FileInfo): DetectedWork | null {
    const content = file.content;
    const lowerPath = file.path.toLowerCase();
    
    // 数据库模型
    if (lowerPath.includes('model') && (content.includes('class') || content.includes('schema'))) {
      return {
        step: '创建数据库模型',
        status: 'completed',
        files: [file.path],
        confidence: 0.9,
        detectedAt: new Date()
      };
    }
    
    // 用户注册
    if (content.includes('register') && content.includes('def ')) {
      const isComplete = content.includes('password') && content.includes('email');
      return {
        step: '实现用户注册功能',
        status: isComplete ? 'completed' : 'partial',
        files: [file.path],
        confidence: isComplete ? 0.85 : 0.6,
        detectedAt: new Date()
      };
    }
    
    // 用户登录
    if (content.includes('login') && content.includes('def ')) {
      const isComplete = content.includes('password') && content.includes('session');
      return {
        step: '实现用户登录功能',
        status: isComplete ? 'completed' : 'partial',
        files: [file.path],
        confidence: isComplete ? 0.85 : 0.6,
        detectedAt: new Date()
      };
    }
    
    return null;
  }
  
  /**
   * 匹配检测到的工作
   */
  private matchDetectedWork(steps: Step[], analysis: WorkspaceAnalysis): Step[] {
    return steps.map(step => {
      const match = [...analysis.completed, ...analysis.partial].find(
        w => w.step === step.name
      );
      
      if (match) {
        return {
          ...step,
          status: match.status,
          detectedWork: true,
          files: match.files
        };
      }
      
      return step;
    });
  }
  
  /**
   * 生成补充步骤
   */
  private generateSupplementarySteps(steps: Step[]): Step[] {
    const supplementary: Step[] = [];
    
    for (const step of steps) {
      if ((step.status === 'completed' || step.status === 'partial') && step.detectedWork) {
        // 为检测到的已完成工作添加测试步骤
        supplementary.push({
          id: 1000 + supplementary.length,  // 使用高ID避免冲突
          name: `补充测试：${step.name}`,
          estimatedTime: 10,
          status: 'pending',
          required: true,
          dependencies: [step.id]
        });
      }
    }
    
    return supplementary;
  }
  
  /**
   * 开始步骤
   */
  async startStep(stepId: number): Promise<void> {
    if (!this.currentPlan) {
      throw new Error('没有活跃的计划');
    }
    
    const step = this.currentPlan.steps.find(s => s.id === stepId);
    if (!step) {
      throw new Error(`步骤 ${stepId} 不存在`);
    }
    
    step.status = 'in_progress';
    step.startTime = new Date();
    
    if (this.currentPlan.status === 'pending') {
      this.currentPlan.status = 'in_progress';
    }
    
    await this.savePlan(this.currentPlan);
    
    console.log(`[计划] 🔄 开始步骤 ${stepId}: ${step.name}`);
  }
  
  /**
   * 完成步骤
   */
  async completeStep(stepId: number, testResult: string): Promise<void> {
    if (!this.currentPlan) {
      throw new Error('没有活跃的计划');
    }
    
    const step = this.currentPlan.steps.find(s => s.id === stepId);
    if (!step) {
      throw new Error(`步骤 ${stepId} 不存在`);
    }
    
    // 必须提供测试结果
    if (!testResult || testResult.trim() === '') {
      throw new Error('步骤完成必须提供测试结果');
    }
    
    step.status = 'completed';
    step.endTime = new Date();
    step.testResult = testResult;
    
    if (step.startTime) {
      step.actualTime = Math.round((step.endTime.getTime() - step.startTime.getTime()) / 60000);
    }
    
    await this.savePlan(this.currentPlan);
    
    console.log(`[计划] ✅ 完成步骤 ${stepId}: ${step.name} (${step.actualTime}分钟)`);
    
    // 检查计划是否完成
    this.checkPlanCompletion();
  }
  
  /**
   * 记录问题
   */
  async logIssue(description: string, solution?: string): Promise<void> {
    if (!this.currentPlan) {
      throw new Error('没有活跃的计划');
    }
    
    const issue: Issue = {
      description,
      timestamp: new Date(),
      solution
    };
    
    this.currentPlan.issues.push(issue);
    await this.savePlan(this.currentPlan);
    
    console.log(`[计划] ⚠️ 记录问题: ${description}`);
  }
  
  /**
   * 检查计划完成
   */
  private checkPlanCompletion(): void {
    if (!this.currentPlan) return;
    
    const allCompleted = this.currentPlan.steps.every(s => s.status === 'completed');
    
    if (allCompleted) {
      this.currentPlan.status = 'completed';
      this.currentPlan.completedAt = new Date();
      
      const totalTime = this.currentPlan.steps.reduce((sum, s) => sum + (s.actualTime || 0), 0);
      this.currentPlan.actualTime = totalTime;
      
      console.log('[计划] 🎉 计划已完成！');
      console.log(`[计划] ⏱️ 总耗时：${totalTime} 分钟`);
    }
  }
  
  /**
   * 保存计划文件
   */
  private async savePlan(plan: Plan): Promise<void> {
    const filename = `${plan.id}.md`;
    const filepath = path.join(this.planDir, filename);
    
    const content = this.generatePlanMarkdown(plan);
    fs.writeFileSync(filepath, content, 'utf-8');
  }
  
  /**
   * 生成计划Markdown
   */
  private generatePlanMarkdown(plan: Plan): string {
    const completedSteps = plan.steps.filter(s => s.status === 'completed').length;
    const totalSteps = plan.steps.length;
    const progress = totalSteps > 0 ? Math.round((completedSteps / totalSteps) * 100) : 0;
    
    let md = `# 开发计划：${plan.task}\n\n`;
    md += `**计划ID**: ${plan.id}\n`;
    md += `**创建时间**: ${plan.createdAt.toLocaleString('zh-CN')}\n`;
    md += `**当前状态**: ${this.getStatusIcon(plan.status)} ${this.getStatusText(plan.status)}\n`;
    
    if (plan.mode === 'takeover') {
      md += `**模式**: 🔍 中途接管\n`;
    }
    
    md += `\n---\n\n`;
    
    // 任务概述
    md += `## 📋 任务概述\n\n`;
    md += `**任务描述**: ${plan.task}\n\n`;
    md += `**验收标准**:\n`;
    for (const criteria of plan.acceptanceCriteria) {
      const checked = plan.status === 'completed' ? 'x' : ' ';
      md += `- [${checked}] ${criteria}\n`;
    }
    md += `\n---\n\n`;
    
    // 执行计划
    md += `## 🗓️ 执行计划\n\n`;
    
    for (const step of plan.steps) {
      const icon = this.getStepIcon(step.status);
      const statusText = this.getStepStatusText(step.status);
      
      md += `### 步骤${step.id}: ${step.name} [${icon} ${statusText}]\n`;
      
      if (step.detectedWork) {
        md += `- **检测到已有工作** ✓\n`;
      }
      
      md += `- **预计时间**: ${step.estimatedTime}分钟\n`;
      
      if (step.actualTime) {
        md += `- **实际时间**: ${step.actualTime}分钟\n`;
      }
      
      if (step.startTime) {
        md += `- **开始时间**: ${step.startTime.toLocaleString('zh-CN')}\n`;
      }
      
      if (step.endTime) {
        md += `- **完成时间**: ${step.endTime.toLocaleString('zh-CN')}\n`;
      }
      
      if (step.testResult) {
        md += `- **测试结果**: ${step.testResult}\n`;
      }
      
      if (step.files && step.files.length > 0) {
        md += `- **文件**: ${step.files.join(', ')}\n`;
      }
      
      md += `\n`;
    }
    
    md += `---\n\n`;
    
    // 进度统计
    md += `## 📊 进度统计\n\n`;
    md += `- **总步骤**: ${totalSteps}\n`;
    md += `- **已完成**: ${completedSteps} (${progress}%)\n`;
    md += `- **进行中**: ${plan.steps.filter(s => s.status === 'in_progress').length}\n`;
    md += `- **待开始**: ${plan.steps.filter(s => s.status === 'pending').length}\n`;
    md += `- **遇到问题**: ${plan.issues.length}\n`;
    
    md += `\n---\n\n`;
    
    // 问题记录
    if (plan.issues.length > 0) {
      md += `## ⚠️ 问题记录\n\n`;
      
      plan.issues.forEach((issue, index) => {
        md += `### 问题${index + 1}: ${issue.description}\n`;
        md += `- **时间**: ${issue.timestamp.toLocaleString('zh-CN')}\n`;
        
        if (issue.solution) {
          md += `- **解决方案**: ${issue.solution}\n`;
        }
        
        if (issue.duration) {
          md += `- **用时**: ${issue.duration}分钟\n`;
        }
        
        md += `\n`;
      });
    }
    
    return md;
  }
  
  /**
   * 获取状态图标
   */
  private getStatusIcon(status: string): string {
    const icons: Record<string, string> = {
      'pending': '⏳',
      'in_progress': '🟡',
      'completed': '✅',
      'failed': '❌',
      'partial': '🔄'
    };
    return icons[status] || '❓';
  }
  
  /**
   * 获取状态文本
   */
  private getStatusText(status: string): string {
    const texts: Record<string, string> = {
      'pending': '待开始',
      'in_progress': '进行中',
      'completed': '已完成',
      'failed': '失败',
      'partial': '部分完成'
    };
    return texts[status] || '未知';
  }
  
  /**
   * 获取步骤图标
   */
  private getStepIcon(status: string): string {
    return this.getStatusIcon(status);
  }
  
  /**
   * 获取步骤状态文本
   */
  private getStepStatusText(status: string): string {
    return this.getStatusText(status);
  }
  
  /**
   * 获取当前计划
   */
  getCurrentPlan(): Plan | null {
    return this.currentPlan;
  }
  
  /**
   * 是否有活跃计划
   */
  hasActivePlan(): boolean {
    return this.currentPlan !== null && this.currentPlan.status !== 'completed';
  }
  
  /**
   * 所有步骤是否完成
   */
  allStepsComplete(): boolean {
    if (!this.currentPlan) return false;
    return this.currentPlan.steps.every(s => s.status === 'completed');
  }
  
  /**
   * 获取统计信息
   */
  getStats(): string {
    if (!this.currentPlan) {
      return '⏸️ 无活跃计划';
    }
    
    const total = this.currentPlan.steps.length;
    const completed = this.currentPlan.steps.filter(s => s.status === 'completed').length;
    const progress = Math.round((completed / total) * 100);
    
    return `📊 计划进度: ${completed}/${total} (${progress}%)`;
  }
}

// 单例
let planManagerInstance: PlanManager | null = null;

export function getPlanManager(workspaceRoot: string): PlanManager {
  if (!planManagerInstance) {
    planManagerInstance = new PlanManager(workspaceRoot);
  }
  return planManagerInstance;
}

// MCP工具定义
export const guardianPlanManager = {
  definition: {
    name: 'plan_manager',
    description: '自动计划管理 - 生成、跟踪、验证开发计划',
    inputSchema: {
      type: 'object',
      properties: {
        action: {
          type: 'string',
          description: '操作: create创建, takeover中途接管, start_step开始步骤, complete_step完成步骤, log_issue记录问题, status状态',
          enum: ['create', 'takeover', 'start_step', 'complete_step', 'log_issue', 'status']
        },
        task: {
          type: 'string',
          description: '任务描述（create/takeover时必填）'
        },
        step_id: {
          type: 'number',
          description: '步骤ID（start_step/complete_step时必填）'
        },
        test_result: {
          type: 'string',
          description: '测试结果（complete_step时必填）'
        },
        issue_description: {
          type: 'string',
          description: '问题描述（log_issue时必填）'
        },
        issue_solution: {
          type: 'string',
          description: '问题解决方案（log_issue时可选）'
        },
        workspace_root: {
          type: 'string',
          description: '工作区根目录'
        }
      },
      required: ['action']
    }
  },

  handler: async (args: any) => {
    const { action, task, step_id, test_result, issue_description, issue_solution, workspace_root } = args;
    
    const workspaceRoot = workspace_root || process.cwd();
    const planManager = getPlanManager(workspaceRoot);
    
    console.log(`[计划管理器] 操作: ${action}`);
    
    try {
      switch (action) {
        case 'create': {
          if (!task) {
            return {
              success: false,
              message: '❌ 创建计划需要提供任务描述'
            };
          }
          
          const plan = await planManager.createPlan(task);
          
          return {
            success: true,
            message: `✅ 计划已创建

📋 计划ID: ${plan.id}
📝 任务: ${task}
📊 步骤数: ${plan.steps.length}
⏱️ 预计时间: ${plan.estimatedTime}分钟

计划文件: .xiaoliu/plans/${plan.id}.md

下一步：开始执行第一个步骤`,
            plan: plan
          };
        }
        
        case 'takeover': {
          if (!task) {
            return {
              success: false,
              message: '❌ 中途接管需要提供任务描述'
            };
          }
          
          const plan = await planManager.takeoverInProgress(task, workspaceRoot);
          const detectedCount = plan.steps.filter(s => s.detectedWork).length;
          const supplementaryCount = plan.steps.filter(s => s.name.includes('补充')).length;
          
          return {
            success: true,
            message: `✅ 中途接管完成

🔍 已检测到 ${detectedCount} 个已完成步骤
🔧 已生成 ${supplementaryCount} 个补充步骤
📊 总步骤数: ${plan.steps.length}

计划文件: .xiaoliu/plans/${plan.id}.md

优先执行补充测试步骤，然后继续剩余工作`,
            plan: plan
          };
        }
        
        case 'start_step': {
          if (step_id === undefined) {
            return {
              success: false,
              message: '❌ 需要提供步骤ID'
            };
          }
          
          await planManager.startStep(step_id);
          
          return {
            success: true,
            message: `✅ 已开始步骤 ${step_id}`
          };
        }
        
        case 'complete_step': {
          if (step_id === undefined || !test_result) {
            return {
              success: false,
              message: '❌ 完成步骤需要提供步骤ID和测试结果'
            };
          }
          
          await planManager.completeStep(step_id, test_result);
          
          const stats = planManager.getStats();
          
          return {
            success: true,
            message: `✅ 步骤 ${step_id} 已完成

${stats}

${planManager.allStepsComplete() ? '🎉 所有步骤已完成！' : '继续下一个步骤...'}`
          };
        }
        
        case 'log_issue': {
          if (!issue_description) {
            return {
              success: false,
              message: '❌ 需要提供问题描述'
            };
          }
          
          await planManager.logIssue(issue_description, issue_solution);
          
          return {
            success: true,
            message: `✅ 问题已记录

问题: ${issue_description}
${issue_solution ? `解决: ${issue_solution}` : ''}

继续执行...`
          };
        }
        
        case 'status': {
          const stats = planManager.getStats();
          const plan = planManager.getCurrentPlan();
          
          if (!plan) {
            return {
              success: true,
              message: '⏸️ 当前无活跃计划'
            };
          }
          
          return {
            success: true,
            message: `📊 计划状态

${stats}

问题数: ${plan.issues.length}
计划文件: .xiaoliu/plans/${plan.id}.md`
          };
        }
        
        default:
          return {
            success: false,
            message: `❌ 未知操作: ${action}`
          };
      }
    } catch (error) {
      return {
        success: false,
        message: `❌ 错误: ${error instanceof Error ? error.message : String(error)}`
      };
    }
  }
};

