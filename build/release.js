import chalk from 'chalk';
import { versionBump } from 'bumpp';
import { execaSync } from 'execa';
import ora from 'ora';

const CURRENT_BRANCH = 'master';
const log = console.log;
const showCurrentBranch = () => {
  return execaSync('git', ['branch', '--show-current']).stdout;
};
const checkGitTreeClean = () => {
  const { stdout } = execaSync('git', ['status', '--porcelain']);
  const infos = stdout.split('\n');
  if (infos.length && !!stdout) {
    infos.unshift('Git working directory is not clean.');
    infos.forEach(info => log(chalk.red('ERR!'), info.trim()));
    process.exit(1);
  }
};
const currentBranch = showCurrentBranch();
if (currentBranch !== CURRENT_BRANCH) {
  log(chalk.red('ERR!'), `请先切换到「${CURRENT_BRANCH}」分支再进行发布操作`);
  process.exit(1);
}
checkGitTreeClean();
versionBump({
  tag: false,
  push: false,
  commit: 'chore: update pkg version %s',
}).then(data => {
  const { newVersion } = data;
  const spinner = ora({
    text: '📦 发布中...',
    color: 'blue',
  }).start();
  execaSync('yarn', ['changelog']);
  execaSync('yarn', ['build']);
  spinner.text = '🔨 提交代码...';
  spinner.color = 'green';
  execaSync('git', ['add', '-A']);
  execaSync('git', ['commit', '-m', `chore(release): ${newVersion}`]);
  execaSync('git', ['pull', '--rebase']);
  execaSync('git', ['push']);
  spinner.succeed(`🎉 v${newVersion}发布成功!`);
});
