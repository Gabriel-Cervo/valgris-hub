/**
 * Comprime a geometria dos modelos KayKit (`public/models/kaykit/**.gltf` + `.bin`) com Meshopt.
 * Mantém o formato `.gltf` + `.bin` e a textura compartilhada `hexagons_medieval.png` como arquivo
 * separado (ela é a mesma em todos os modelos e fica uma vez só no cache).
 * O `useGLTF` do drei já decodifica Meshopt, então nenhum caminho do catálogo muda.
 *
 *   npm run optimize:models        (idempotente: pula modelos já comprimidos)
 */
import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions';
import { dedup, prune, quantize, reorder } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';

const root = fileURLToPath(new URL('../public/models/kaykit', import.meta.url));

function listGltf(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) return listGltf(full);
    return name.endsWith('.gltf') ? [full] : [];
  });
}

function binSize(gltfPath: string): number {
  const bin = gltfPath.replace(/\.gltf$/, '.bin');
  try {
    return statSync(bin).size;
  } catch {
    return 0;
  }
}

await MeshoptDecoder.ready;
await MeshoptEncoder.ready;

const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });

let before = 0;
let after = 0;
let done = 0;
let skipped = 0;

for (const file of listGltf(root)) {
  const doc = await io.read(file);
  if (doc.getRoot().listExtensionsUsed().some((ext) => ext.extensionName === 'EXT_meshopt_compression')) {
    skipped += 1;
    continue;
  }
  before += statSync(file).size + binSize(file);

  await doc.transform(dedup(), prune(), reorder({ encoder: MeshoptEncoder }), quantize());
  doc
    .createExtension(EXTMeshoptCompression)
    .setRequired(true)
    .setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });

  await io.write(file, doc);
  after += statSync(file).size + binSize(file);
  done += 1;
}

const mb = (n: number) => `${(n / 1024 / 1024).toFixed(1)} MB`;
console.log(
  `Modelos: ${done} comprimidos, ${skipped} já estavam. ${done ? `${mb(before)} -> ${mb(after)} (${Math.round((1 - after / before) * 100)}% menor).` : ''}`
);
