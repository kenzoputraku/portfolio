import * as THREE from 'three';
import { TextGeometry } from 'three/examples/jsm/geometries/TextGeometry.js';
import { FontLoader } from 'three/examples/jsm/loaders/FontLoader.js';
import helvetiker from 'three/examples/fonts/helvetiker_bold.typeface.json';
import { destinations, type DestinationId } from './destinations';

const font = new FontLoader().parse(helvetiker);

function titleGeometry(title: string) {
  const geometry = new TextGeometry(title, {
    font, size: 10, height: 2.6, curveSegments: 4,
    bevelEnabled: true, bevelSize: .4, bevelThickness: .32, bevelSegments: 1,
  });
  // Keep faces white and shade the beveled edges for contrast against clouds.
  const normal = geometry.getAttribute('normal');
  const colors = new Float32Array(normal.count * 3);
  const white = new THREE.Color(0xffffff), rim = new THREE.Color(0x204668), side = new THREE.Color(0x102842);
  for (let i = 0; i < normal.count; i++) {
    const z = normal.getZ(i);
    (z > .99 ? white : z > .1 ? rim : side).toArray(colors, i * 3);
  }
  geometry.clearGroups();
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.rotateX(-.22).rotateY(-.14).center();
  return geometry;
}

export function createIslandLabels(layer: HTMLDivElement) {
  const scene = new THREE.Scene();
  const view = new THREE.OrthographicCamera(0, 1, 1, 0, .1, 200);
  view.position.z = 100;
  const material = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  const titles = destinations.map(({ id, title, position, radius }) => {
    const mesh = new THREE.Mesh(titleGeometry(title), material);
    scene.add(mesh);
    const size = mesh.geometry.boundingBox!.getSize(new THREE.Vector3());
    const button = layer.querySelector<HTMLButtonElement>(`[data-destination="${id}"]`)!;
    const center = new THREE.Vector3(...position);
    function section(r: number, lower: number, upper: number) {
      return {
        bounds: new THREE.Box3(
          center.clone().add(new THREE.Vector3(-r, lower, -r)),
          center.clone().add(new THREE.Vector3(r, upper, r)),
        ),
        screen: new THREE.Box2(),
      };
    }
    // Keep the empty space on either side of a tapered island available for labels.
    const sections = [
      section(radius * .82, 0, 14),
      section(radius, -radius * 1.28, 4),
      section(radius * .5, -radius * 2.1, -radius * 1.28),
    ];
    return { id, mesh, size, button, center, sections, label: new THREE.Box2(), distance: 0, x: 0, top: 0 };
  });
  const projection = new THREE.Matrix4(), box = new THREE.Box3(), anchor = new THREE.Vector3();
  const occupied: THREE.Box2[] = [];
  const dragonBounds = new THREE.Box2();

  function resize(width: number, height: number) {
    view.right = width;
    view.top = height;
    view.updateProjectionMatrix();
  }

  function render(renderer: THREE.WebGLRenderer, camera: THREE.PerspectiveCamera, flying: boolean, target: DestinationId | null, dragon?: THREE.Vector3) {
    if (layer.hidden) return;
    const width = view.right, height = view.top, mobile = width <= 760;
    occupied.length = 0;
    projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    if (dragon) {
      anchor.copy(dragon).applyMatrix4(projection);
      const x = (1 + anchor.x) * width / 2, y = (1 - anchor.y) * height / 2;
      const scale = height * camera.projectionMatrix.elements[5] / (2 * Math.max(1, camera.position.distanceTo(dragon)));
      dragonBounds.min.set(x - 7 * scale, y - 3 * scale);
      dragonBounds.max.set(x + 7 * scale, y + 3 * scale);
      occupied.push(dragonBounds);
    }
    for (const item of titles) {
      item.distance = camera.position.distanceTo(item.center);
      item.mesh.visible = false;
      anchor.copy(item.center).applyMatrix4(projection);
      item.x = (1 + anchor.x) * width / 2;
      item.top = Infinity;
      if (anchor.z < -1 || anchor.z > 1) continue;
      for (const { bounds, screen } of item.sections) {
        box.copy(bounds).applyMatrix4(projection);
        screen.min.set((1 + box.min.x) * width / 2, (1 - box.max.y) * height / 2);
        screen.max.set((1 + box.max.x) * width / 2, (1 - box.min.y) * height / 2);
        item.top = Math.min(item.top, screen.min.y);
        occupied.push(screen);
      }
    }

    // Give the guided destination and nearer islands first choice of free space.
    titles.sort((a, b) => Number(b.id === target) - Number(a.id === target) || a.distance - b.distance);
    for (const item of titles) {
      const { label, top, x, mesh, size, distance, button } = item;
      if (!Number.isFinite(top) || distance > 480 || (!flying && mobile)) continue;
      const scale = THREE.MathUtils.clamp(350 / distance, 1.6, 2.4) * (mobile ? .8 : 1);
      const w = size.x * scale, h = size.y * scale;
      const y = top - 8 - h / 2;
      label.min.set(x - w / 2 - 6, y - h / 2 - 5);
      label.max.set(x + w / 2 + 6, y + h / 2 + 5);
      if (label.min.y < (mobile ? 85 : 102) || label.max.y > height - (mobile ? 184 : 90) ||
          (!flying && x <= width / 2)) continue;

      // Slide a little around an adjacent island's edge, keeping the crystal under the word.
      for (const obstacle of occupied) {
        if (!label.intersectsBox(obstacle)) continue;
        const shift = x < (obstacle.min.x + obstacle.max.x) / 2
          ? obstacle.min.x - label.max.x - 1 : obstacle.max.x - label.min.x + 1;
        label.min.x += shift;
        label.max.x += shift;
      }
      const centerX = (label.min.x + label.max.x) / 2;
      if (Math.abs(centerX - x) > w * .25 || label.min.x < 6 || label.max.x > width - 6 ||
          occupied.some(rect => label.intersectsBox(rect))) continue;
      if (flying && label.min.y < (mobile ? 130 : 150) && Math.abs(centerX - width / 2) < w / 2 + 155) continue;
      occupied.push(label);

      mesh.visible = true;
      mesh.position.set(centerX, height - y, 0);
      mesh.scale.setScalar(scale);
      button.style.transform = `translate(${label.min.x}px, ${label.min.y}px)`;
      button.style.width = `${w + 12}px`;
      button.style.height = `${h + 10}px`;
      button.classList.toggle('is-target', item.id === target);
    }
    for (const { button, mesh } of titles) button.style.visibility = mesh.visible ? 'visible' : 'hidden';
    if (!titles.some(item => item.mesh.visible)) return;

    // A separate pass keeps the text sharp and unaffected by the world's bloom.
    const autoClear = renderer.autoClear;
    renderer.autoClear = false;
    renderer.clearDepth();
    renderer.render(scene, view);
    renderer.autoClear = autoClear;
  }

  function dispose() {
    for (const { mesh, button } of titles) {
      mesh.geometry.dispose();
      button.style.visibility = 'hidden';
    }
    material.dispose();
  }

  return { resize, render, dispose };
}
