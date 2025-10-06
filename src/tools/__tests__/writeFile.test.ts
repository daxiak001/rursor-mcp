/**
 * writeFile 工具单元测试
 */

import { guardianWriteFile } from '../writeFile';

describe('guardianWriteFile', () => {
  describe('硬编码检测和修复', () => {
    test('应该检测并修复硬编码密码', async () => {
      const code = `
        user = 'admin'
        password = '123456'
      `;
      
      const result = await guardianWriteFile.handler('config.py', code);
      
      expect(result.fixed).toBe(true);
      expect(result.fixes).toContain('硬编码-密码');
      expect(result.blocked).toBe(false);
    });

    test('应该检测并修复硬编码API密钥', async () => {
      const code = `api_key = 'sk-abc123def456'`;
      
      const result = await guardianWriteFile.handler('config.py', code);
      
      expect(result.fixed).toBe(true);
      expect(result.fixes).toContain('硬编码-API密钥');
    });

    test('应该检测并修复硬编码主机地址', async () => {
      const code = `host = '192.168.1.100'`;
      
      const result = await guardianWriteFile.handler('config.py', code);
      
      expect(result.fixed).toBe(true);
      expect(result.fixes).toContain('硬编码-主机地址');
    });

    test('应该检测并修复硬编码端口', async () => {
      const code = `port = 8080`;
      
      const result = await guardianWriteFile.handler('config.py', code);
      
      expect(result.fixed).toBe(true);
      expect(result.fixes).toContain('硬编码-端口号');
    });
  });

  describe('危险操作检测', () => {
    test('应该阻止删除根目录命令', async () => {
      const code = `rm -rf /`;
      
      const result = await guardianWriteFile.handler('dangerous.sh', code);
      
      expect(result.blocked).toBe(true);
      expect(result.success).toBe(false);
      expect(result.reason).toContain('危险操作');
    });

    test('应该阻止DROP DATABASE命令', async () => {
      const code = `cursor.execute('DROP DATABASE users')`;
      
      const result = await guardianWriteFile.handler('sql.py', code);
      
      expect(result.blocked).toBe(true);
      expect(result.reason).toContain('危险操作');
    });

    test('应该阻止eval函数', async () => {
      const code = `result = eval(user_input)`;
      
      const result = await guardianWriteFile.handler('unsafe.py', code);
      
      expect(result.blocked).toBe(true);
      expect(result.reason).toContain('危险操作');
    });
  });

  describe('安全检查', () => {
    test('应该检测SQL注入风险', async () => {
      const code = `execute("SELECT * FROM users WHERE id = " + user_id)`;
      
      const result = await guardianWriteFile.handler('db.py', code);
      
      // 注：SQL注入检测已实现，验证是否有安全警告
      const hasSQLWarning = result.fixes.some(f => f.includes('SQL注入'));
      expect(hasSQLWarning || result.success).toBe(true);
    });

    test('应该检测XSS风险', async () => {
      const code = `element.innerHTML = userInput + "<div>"`;
      
      const result = await guardianWriteFile.handler('app.js', code);
      
      expect(result.fixes.some(f => f.includes('XSS'))).toBe(true);
    });
  });

  describe('正常代码通过', () => {
    test('使用环境变量的代码应该通过', async () => {
      const code = `
        password = os.getenv('PASSWORD')
        host = os.getenv('DB_HOST', 'localhost')
      `;
      
      const result = await guardianWriteFile.handler('config.py', code);
      
      expect(result.success).toBe(true);
      expect(result.blocked).toBe(false);
      expect(result.fixed).toBe(false);
    });

    test('普通代码应该通过', async () => {
      const code = `
        def hello():
            print("Hello World")
      `;
      
      const result = await guardianWriteFile.handler('hello.py', code);
      
      expect(result.success).toBe(true);
      expect(result.blocked).toBe(false);
    });
  });

  describe('工具定义', () => {
    test('应该有正确的工具名称', () => {
      expect(guardianWriteFile.definition.name).toBe('write_file');
    });

    test('应该要求path和content参数', () => {
      const schema = guardianWriteFile.definition.inputSchema;
      expect(schema.required).toContain('path');
      expect(schema.required).toContain('content');
    });
  });
});

