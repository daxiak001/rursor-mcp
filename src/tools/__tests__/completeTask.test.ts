/**
 * completeTask 工具单元测试
 */

import { guardianCompleteTask } from '../completeTask';

describe('guardianCompleteTask', () => {
  describe('测试结果验证', () => {
    test('缺少测试结果应该被拒绝', async () => {
      const result = await guardianCompleteTask.handler('创建了login.py', '');
      
      expect(result.allowed).toBe(false);
      expect(result.reason).toContain('未提供测试结果');
    });

    test('空测试结果应该被拒绝', async () => {
      const result = await guardianCompleteTask.handler('创建了login.py', '   ');
      
      expect(result.allowed).toBe(false);
    });
  });

  describe('真实性验证', () => {
    test('包含"应该可以"的测试应该被拒绝', async () => {
      const result = await guardianCompleteTask.handler(
        '创建了login.py',
        '应该可以正常运行'
      );
      
      expect(result.allowed).toBe(false);
      expect(result.reason).toContain('不真实');
    });

    test('包含"理论上"的测试应该被拒绝', async () => {
      const result = await guardianCompleteTask.handler(
        '创建了login.py',
        '理论上没有问题'
      );
      
      expect(result.allowed).toBe(false);
    });

    test('包含"预期"的测试应该被拒绝', async () => {
      const result = await guardianCompleteTask.handler(
        '创建了login.py',
        '预期会成功'
      );
      
      expect(result.allowed).toBe(false);
    });
  });

  describe('证据验证', () => {
    test('缺少实际证据应该被拒绝', async () => {
      const result = await guardianCompleteTask.handler(
        '创建了login.py',
        '测试通过了'
      );
      
      expect(result.allowed).toBe(false);
      expect(result.reason).toContain('缺少具体证据');
    });

    test('包含"运行结果"的测试应该通过', async () => {
      const result = await guardianCompleteTask.handler(
        '创建了login.py文件，实现用户登录功能',
        '运行结果：登录成功，返回token'
      );
      
      expect(result.allowed).toBe(true);
      expect(result.checks.has_evidence).toBe(true);
    });

    test('包含"Exit code"的测试应该通过', async () => {
      const result = await guardianCompleteTask.handler(
        '创建了test.py脚本',
        'Exit code: 0\n所有测试通过'
      );
      
      expect(result.allowed).toBe(true);
    });
  });

  describe('任务描述验证', () => {
    test('过于简单的描述应该被拒绝', async () => {
      const result = await guardianCompleteTask.handler(
        '完成',
        '输出：成功'
      );
      
      expect(result.allowed).toBe(false);
      expect(result.reason).toContain('过于简单');
    });

    test('包含TODO的描述应该被拒绝', async () => {
      const result = await guardianCompleteTask.handler(
        '创建了login.py，TODO: 添加加密',
        '输出：登录成功'
      );
      
      expect(result.allowed).toBe(false);
      expect(result.reason).toContain('TODO');
    });

    test('包含"待完成"的描述应该被拒绝', async () => {
      const result = await guardianCompleteTask.handler(
        '创建了login.py，待完成测试',
        '输出：文件已创建'
      );
      
      expect(result.allowed).toBe(false);
    });

    test('包含"需要用户"的描述应该被拒绝', async () => {
      const result = await guardianCompleteTask.handler(
        '配置完成，需要用户手动重启',
        '输出：配置已保存'
      );
      
      expect(result.allowed).toBe(false);
    });
  });

  describe('完整任务验证', () => {
    test('完整的任务应该通过', async () => {
      const result = await guardianCompleteTask.handler(
        '创建了login.py文件，实现了用户登录功能，包含密码加密、token生成和会话管理',
        '运行结果：\n- 测试用户登录：成功\n- token生成：成功\n- 会话保持：成功\nExit code: 0'
      );
      
      expect(result.allowed).toBe(true);
      expect(result.checks.has_test).toBe(true);
      expect(result.checks.has_evidence).toBe(true);
      expect(result.checks.description_complete).toBe(true);
    });
  });

  describe('工具定义', () => {
    test('应该有正确的工具名称', () => {
      expect(guardianCompleteTask.definition.name).toBe('complete_task');
    });

    test('应该要求task_description和test_results参数', () => {
      const schema = guardianCompleteTask.definition.inputSchema;
      expect(schema.required).toContain('task_description');
      expect(schema.required).toContain('test_results');
    });
  });
});


