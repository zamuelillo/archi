/* Vigila lo copiado de Modular (motor, Requisitos, escritorio…): todo cambio hecho aquí queda anotado para poder llevarlo allí.
     node herramientas/origen.mjs comprobar
     node herramientas/origen.mjs anotar <fichero> "<motivo>" [--no-llevar]
     node herramientas/origen.mjs parche > modular.patch      (en Modular: git apply modular.patch)
   origen.json guarda la huella ORIGINAL de cada fichero; no se actualiza al cambiarlo, solo al volver a copiar desde Modular. */
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const SECCION = '## Cambios hechos aquí';
const ARBOL_VACIO = '4b825dc642cb6eb9a060e54bf8d69288fbee4904';

const huella = (raiz, f) => { const r = path.join(raiz, f); return fs.existsSync(r) ? createHash('sha256').update(fs.readFileSync(r)).digest('hex') : null; };
const lineaMd = f => `- \`${f}\` (`;
const vigilado = (origen, f) => f in origen.ficheros || origen.carpetas.some(c => f.startsWith(c + '/'));
const enCarpeta = (raiz, c) => fs.existsSync(path.join(raiz, c)) ? fs.readdirSync(path.join(raiz, c), { recursive: true, withFileTypes: true })
  .filter(d => d.isFile()).map(d => path.relative(raiz, path.join(d.parentPath, d.name)).split(path.sep).join('/')) : [];

export function comprobar(raiz, origen, md) {
  const anotados = new Map(origen.cambios.map(c => [c.fichero, c])), avisos = [];
  const todos = new Set([...Object.keys(origen.ficheros), ...origen.carpetas.flatMap(c => enCarpeta(raiz, c)), ...anotados.keys()]);
  for (const f of [...todos].sort()) {
    const ahora = huella(raiz, f), original = origen.ficheros[f] ?? null, c = anotados.get(f);
    if (ahora === original) continue;
    if (!c || c.sha256 !== ahora) avisos.push(`${f}: ${ahora === null ? 'borrado' : original === null ? 'añadido' : 'cambiado'} sin anotar. Usa: node herramientas/origen.mjs anotar ${f} "<motivo>"`);
    else if (!md.includes(lineaMd(f))) avisos.push(`${f}: el cambio falta en MOTOR-ORIGEN.md`);
  }
  return avisos;
}

export function anotar(raiz, origen, md, fichero, motivo, { llevar = true } = {}) {
  if (!vigilado(origen, fichero)) throw new Error(`${fichero} no es de lo copiado de Modular`);
  if (!String(motivo || '').trim()) throw new Error('Falta el motivo');
  const sha256 = huella(raiz, fichero);
  if (sha256 === (origen.ficheros[fichero] ?? null)) throw new Error(`${fichero} no ha cambiado`);
  const cambios = [...origen.cambios.filter(c => c.fichero !== fichero), { fichero, sha256, motivo: motivo.trim(), llevar }];
  const linea = `${lineaMd(fichero)}${llevar ? 'llevar a Modular' : 'propio de este repositorio'}): ${motivo.trim()}`;
  const base = md.includes(SECCION) ? md : `${md.trimEnd()}\n\n${SECCION}\n`;
  const i = base.indexOf(SECCION), sig = base.indexOf('\n## ', i + SECCION.length), fin = sig < 0 ? base.length : sig;
  return { origen: { ...origen, cambios }, md: `${base.slice(0, fin).trimEnd()}\n${linea}\n${base.slice(fin)}` };
}

/* Lo que hay que llevar a Modular, desde el commit que trajo cada fichero (o desde nada si es nuevo). */
export function parche(raiz, origen) {
  const git = (...a) => execFileSync('git', a, { cwd: raiz, encoding: 'utf8', maxBuffer: 1 << 28 });
  return origen.cambios.filter(c => c.llevar && huella(raiz, c.fichero) !== (origen.ficheros[c.fichero] ?? null)).map(c => {
    const alta = c.fichero in origen.ficheros ? git('log', '--diff-filter=A', '--format=%H', '--', c.fichero).trim().split('\n').pop() : ARBOL_VACIO;
    return git('diff', '--binary', alta, '--', c.fichero);
  }).join('');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const raiz = path.resolve(import.meta.dirname, '..'), fJson = path.join(raiz, 'herramientas/origen.json'), fMd = path.join(raiz, 'MOTOR-ORIGEN.md');
  const origen = JSON.parse(fs.readFileSync(fJson, 'utf8')), md = fs.readFileSync(fMd, 'utf8');
  const [orden, ...args] = process.argv.slice(2);
  try {
    if (orden === 'comprobar') { const a = comprobar(raiz, origen, md); console.log(a.join('\n') || 'Todo cuadra.'); process.exitCode = a.length ? 1 : 0; }
    else if (orden === 'anotar') {
      const [fichero, motivo] = args.filter(a => a !== '--no-llevar');
      const r = anotar(raiz, origen, md, fichero || '', motivo, { llevar: !args.includes('--no-llevar') });
      fs.writeFileSync(fJson, JSON.stringify(r.origen, null, 1) + '\n'); fs.writeFileSync(fMd, r.md);
    } else if (orden === 'parche') process.stdout.write(parche(raiz, origen));
    else { console.error('Órdenes: comprobar | anotar <fichero> "<motivo>" [--no-llevar] | parche'); process.exitCode = 2; }
  } catch (e) { console.error(e.message); process.exitCode = 1; }
}
