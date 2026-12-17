'use strict';
// Runs against the browser's real mesh builders, with no DOM or graphics driver.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '../dist/daily-fit');
const read = name => fs.readFileSync(path.join(root, name), 'utf8');
const looks = JSON.parse(read('looks.json'));
const catalogue = JSON.parse(read('garment-index.json'));
const pieces = new Map(catalogue.map(piece => [piece.id, piece]));
const context = vm.createContext({ window: {} });
for (const filename of ['model.js', 'fabrics.js', 'lower.js', 'tailoring.js', 'accessories.js', 'software.js']) {
  vm.runInContext(read(filename), context, { filename });
}
const { make, software, printLayout, reference } = context.window.FitParts;
for(const {src,crop,pixels} of printLayout.entries){
  assert.ok(fs.existsSync(path.join(root,'../assets',src+'.jpg')),src);
  const [x,y,w,h]=crop;
  const width=pixels?900:320;
  assert.ok(x>=0&&y>=0&&w>0&&h>0&&x+w<=width&&y+h<=width*1.5,src);
}
for(const p of catalogue)assert.ok(reference(p),p.name+' needs a source');
const {width:sheetWidth,height:sheetHeight}=printLayout;
context.window.FitParts.printSheet={width:sheetWidth,height:sheetHeight,
  data:new Uint8ClampedArray(sheetWidth*sheetHeight*4).fill(128)};
const stride = 15; // position, normal, tint, finish, pattern, secondary colour, pick ID
const body = 0, base = 255;
let maxTriangles = 0;
function verify(label, mesh, expected, solo = false) {
  const { vertices, indices, ids, min, max } = mesh;
  assert.deepEqual(Array.from(ids), expected, label + ': picking order');
  assert.ok(vertices.length && vertices.length % stride === 0, label + ': vertex layout');
  assert.ok(indices.length && indices.length % 3 === 0, label + ': triangle layout');
  assert.ok(vertices.every(Number.isFinite), label + ': non-finite vertex data');
  assert.ok(min.every((axis, i) => Number.isFinite(axis) && Number.isFinite(max[i]) && max[i] > axis),
    label + ': invalid bounds');
  const count = vertices.length / stride;
  const seen = new Set();
  let mapped=0;
  for(let j=0;j<vertices.length;j+=stride){
    if(vertices[j+10]!==7)continue;
    for(let c=11;c<14;c++){
      if(vertices[j+c]<0||vertices[j+c]>1)assert.fail(label+' UV or coverage outside [0,1]');
    }
    if(vertices[j+13]>.5)mapped++;
  }
  if(solo&&expected[0]==='9730')assert.ok(mapped>1100,'Missing skull or sleeve artwork');
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i], b = indices[i + 1], c = indices[i + 2];
    if (a >= count || b >= count || c >= count) assert.fail(label + ': vertex out of bounds at ' + i);
    const code = vertices[a * stride + 14];
    if (code !== vertices[b * stride + 14] || code !== vertices[c * stride + 14]) {
      assert.fail(label + ': inconsistent pick IDs at ' + i);
    }
    seen.add(code);
  }
  const wanted = expected.map((_, i) => i + 1);
  if (!solo) wanted.push(body, base);
  assert.deepEqual(seen, new Set(wanted), label + ': missing or misassigned mesh');
  maxTriangles = Math.max(maxTriangles, indices.length / 3);
}

for (const look of looks) {
  const items = look.items.map(id => {
    assert.ok(pieces.has(id), look.id + ': unknown piece ' + id);
    return pieces.get(id);
  });
  verify(look.id, make(items, look), look.items);
}

// Read the actual fallback renderer's depth-tested pick buffer. Any layer may
// be obscured in a full look, but every isolated garment must be pickable.
const width = 96, height = 96;
const ctx = {
  createImageData: (w,h) => ({ width: w, height: h, data: new Uint8ClampedArray(w*h*4) }),
  putImageData() {}
};
const renderer = software({ width, height, getContext: () => ctx });
for (const piece of catalogue) {
  const look = looks.find(l => l.id === piece.representativeLook);
  if (piece.id === '9764g') assert.equal(look, undefined);
  else assert.ok(look?.items.includes(piece.id), piece.id + ': invalid reference look');
  const mesh = make([piece], look, piece.id);
  verify(piece.name, mesh, [piece.id], true);
  const center = mesh.min.map((v, i) => (v + mesh.max[i]) / 2);
  const span = 1.33 * Math.max(...mesh.min.map((v, i) => mesh.max[i] - v));
  renderer.render(mesh, { center, span, yaw: .3, pitch: .12, highlight: 0 }, true);
  let pixels = 0;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    if (renderer.pick(x, y) === 1) pixels++;
  }
  assert.ok(pixels > 0, piece.name + ': no pickable surface');
}
const beanieLook = looks.find(l => l.items.includes('9764b'));
const mix = {id:'mix-lime', custom:true, items:beanieLook.items.map(id=>id==='9764b'?'9764g':id)};
verify(mix.id, make(mix.items.map(id=>pieces.get(id)), mix), mix.items);
console.log('Passed ' + looks.length + ' 3D looks and ' + catalogue.length +
  ' standalone garment renders. Peak triangles per scene: ' + maxTriangles + '.');
