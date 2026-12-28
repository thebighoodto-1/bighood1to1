// Background thread: builds terrain squares and grows forest so the game never stalls doing it.
import { fromGrids } from '../terrain.js';
import { createForest, packTrees } from '../trees/forest.js';
import { buildChunk } from './chunk.js';

let world, forest, sun;
onmessage = ({ data: m }) => {
  if (m.type === 'init') { world = fromGrids(m.grids); forest = createForest(world, m.osm); sun = m.sun; return; }
  if (m.type === 'terrain') {
    const chunk = buildChunk(world.height, sun, m.x, m.z, m.size, forest.cover);
    postMessage({ id: m.id, ...chunk }, [chunk.pos.buffer, chunk.nor.buffer, chunk.lit.buffer, chunk.wood.buffer]);
  } else {
    const trees = packTrees(forest.trees(m.x, m.z, m.size, m.keep));
    postMessage({ id: m.id, trees }, [trees.buffer]);
  }
};
