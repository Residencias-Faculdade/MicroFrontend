import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const projects = [
  {
    dir: '/home/alec/projetos/crud-member-manager',
    tag: 'member-manager',
    title: 'Members CRUD',
  },
  {
    dir: '/home/alec/projetos/crud-project-list',
    tag: 'mfe-project-list',
    title: 'Projects CRUD',
  },
  {
    dir: '/home/alec/projetos/apicenter-tags',
    tag: 'mfe-crud-tags',
    title: 'Tags CRUD',
  },
  {
    dir: '/home/alec/projetos/apicenter-gateway',
    tag: 'apicenter-gateway-list',
    title: 'API Gateway',
  },
  {
    dir: '/home/alec/projetos/crud-angular',
    tag: 'posts-crud',
    title: 'Posts + Laboratório',
  },
];

function deploy(directory) {
  const output = execFileSync(
    'npx',
    ['--yes', 'vercel', 'deploy', '--prod', '--yes'],
    { cwd: directory, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
  );
  const match = output.match(/https:\/\/[a-z0-9-]+\.vercel\.app/gi);
  if (!match || match.length === 0) {
    throw new Error(`Nao foi possivel extrair a URL do deploy em ${directory}`);
  }
  return match[match.length - 1];
}

const registry = [];

for (const project of projects) {
  process.stdout.write(`Deploying ${project.tag}...\n`);
  const url = deploy(project.dir);
  process.stdout.write(`  ${url}\n`);
  registry.push({ tag: project.tag, title: project.title, url: `${url}/main.js` });
}

const registryPath = resolve('/home/alec/projetos/MicroFrontend/public/microfrontends.cloud.json');
writeFileSync(registryPath, `${JSON.stringify(registry, null, 2)}\n`);
process.stdout.write(`Registry cloud escrito em ${registryPath}\n`);

process.stdout.write('Deploying shell...\n');
const shellUrl = deploy('/home/alec/projetos/MicroFrontend');
process.stdout.write(`Shell: ${shellUrl}\n`);
