// Draw everything once behind the loading screen, so no shader is built and no texture is sent to the graphics card
// halfway down a run: either one freezes the picture for a moment the first time something comes into view.
export function warmUp(renderer, scene, camera) {
  const was = [];
  scene.traverse(o => {
    was.push([o, o.visible, o.frustumCulled, o.count]);
    o.visible = true; o.frustumCulled = false;
    if (o.count === 0) o.count = 1; // an empty set of instances would be skipped
  });
  renderer.render(scene, camera);
  renderer.render(scene, camera); // twice: three.js only has the lights ready for the shadow pass from the second frame on
  for (const [o, visible, culled, count] of was) { o.visible = visible; o.frustumCulled = culled; if (count !== undefined) o.count = count; }
}
