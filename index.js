const { Command } = require('commander');
const fs = require('fs');

const program = new Command();

program
  .requiredOption('-h, --host <address>', 'адреса сервера')
  .requiredOption('-p, --port <number>', 'порт сервера')
  .requiredOption('-c, --photos <path>', 'директорія для фото');

program.helpOption('--help', 'показати довідку');
program.parse();

const { host, port, photos } = program.opts();

fs.mkdirSync(photos, { recursive: true });

console.log(`host=${host} port=${port} photos=${photos}`);