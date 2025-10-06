/**
 * MCP Server 性能基准测试
 */

const { guardianRespondToUser } = require('./build/tools/respondToUser.js');
const { guardianWriteFile } = require('./build/tools/writeFile.js');
const { guardianRunCommand } = require('./build/tools/runCommand.js');
const { guardianCompleteTask } = require('./build/tools/completeTask.js');

async function benchmark(name, fn, iterations = 1000) {
  console.log(`\n测试: ${name}`);
  console.log(`迭代次数: ${iterations}`);
  
  const startTime = Date.now();
  
  for (let i = 0; i < iterations; i++) {
    await fn();
  }
  
  const endTime = Date.now();
  const totalDuration = endTime - startTime;
  const avgDuration = totalDuration / iterations;
  
  console.log(`总耗时: ${totalDuration}ms`);
  console.log(`平均耗时: ${avgDuration.toFixed(2)}ms`);
  console.log(`吞吐量: ${(1000 / avgDuration).toFixed(2)} ops/s`);
  
  return { totalDuration, avgDuration };
}

async function main() {
  console.log('='.repeat(60));
  console.log('小柳MCP Server - 性能基准测试');
  console.log('='.repeat(60));
  
  // 测试1: respondToUser
  await benchmark(
    'respondToUser - 简单消息',
    () => guardianRespondToUser.handler('文件已创建完成。'),
    1000
  );
  
  await benchmark(
    'respondToUser - 需要拦截',
    () => guardianRespondToUser.handler('是否需要创建文件？'),
    1000
  );
  
  // 测试2: writeFile
  await benchmark(
    'writeFile - 普通代码',
    () => guardianWriteFile.handler('test.py', 'def hello(): pass'),
    500
  );
  
  await benchmark(
    'writeFile - 包含硬编码',
    () => guardianWriteFile.handler('config.py', 'password = "123456"'),
    500
  );
  
  // 测试3: runCommand
  await benchmark(
    'runCommand - SSH命令',
    () => guardianRunCommand.handler('ssh root@server ls', 30),
    500
  );
  
  await benchmark(
    'runCommand - 普通命令',
    () => guardianRunCommand.handler('ls -la', 30),
    500
  );
  
  // 测试4: completeTask
  await benchmark(
    'completeTask - 有效任务',
    () => guardianCompleteTask.handler(
      '创建了login.py文件，实现用户登录',
      '运行结果：测试通过\nExit code: 0'
    ),
    500
  );
  
  console.log('\n' + '='.repeat(60));
  console.log('性能测试完成！');
  console.log('='.repeat(60));
}

main().catch(console.error);


