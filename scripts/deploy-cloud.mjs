import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const projects = [
  {
    dir: '/home/alec/projetos/crud-member-manager',
    project: 'crud-member-manager',
    tag: 'member-manager',
    title: 'Members CRUD',
  },
  {
    dir: '/home/alec/projetos/crud-project-list',
    project: 'crud-project-list',
    tag: 'mfe-project-list',
    title: 'Projects CRUD',
  },
  {
    dir: '/home/alec/projetos/apicenter-tags',
    project: 'apicenter-tags',
    tag: 'mfe-crud-tags',
    title: 'Tags CRUD',
  },
  {
    dir: '/home/alec/projetos/apicenter-gateway',
    project: 'apicenter-gateway',
    tag: 'apicenter-gateway-list',
    title: 'API Gateway',
  },
  {
    dir: '/home/alec/projetos/crud-angular',
    project: 'crud-angular',
    tag: 'posts-crud',
    title: 'Posts + Laboratório',
  },
];

const shell = {
  dir: '/home/alec/projetos/MicroFrontend',
  project: 'micro-frontend',
};

function run(args, cwd) {
  return execFileSync('npx', ['--yes', 'vercel', ...args], {
    cwd,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
}

function link(directory, project) {
  run(['link', '--yes', '--project', project], directory);
}

function deploy(directory) {
  const output = run(['deploy', '--prod', '--yes'], directory);
  const production = output.match(/Production:\s*(https:\/\/[^\s]+)/i);
  if (production) {
    return production[1];
  }
  const urls = output.match(/https:\/\/[a-z0-9-]+\.vercel\.app/gi);
  if (!urls || urls.length === 0) {
    throw new Error(`Nao foi possivel extrair a URL do deploy em ${directory}`);
  }
  return urls[urls.length - 1];
}

const registry = [];

for (const project of projects) {
  process.stdout.write(`Deploying ${project.tag} (${project.project})...\n`);
  link(project.dir, project.project);
  const url = deploy(project.dir);
  process.stdout.write(`  ${url}\n`);
  registry.push({ tag: project.tag, title: project.title, url: `${url}/main.js` });
}

const registryPath = resolve('/home/alec/projetos/MicroFrontend/public/microfrontends.cloud.json');
writeFileSync(registryPath, `${JSON.stringify(registry, null, 2)}\n`);
process.stdout.write(`Registry cloud escrito em ${registryPath}\n`);

process.stdout.write(`Deploying shell (${shell.project})...\n`);
link(shell.dir, shell.project);
const shellUrl = deploy(shell.dir);
process.stdout.write(`Shell: ${shellUrl}\n`);
