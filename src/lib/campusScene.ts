import {
  BoxGeometry,
  CanvasTexture,
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  DirectionalLight,
  Group,
  HemisphereLight,
  InstancedMesh,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  SphereGeometry,
  SRGBColorSpace,
  TubeGeometry,
  Vector3,
  WebGLRenderer,
  type BufferGeometry,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

const NAVY = "#1f2f7a";
const BLUE = "#2563eb";
const SKY = "#6ea3ff";
const GOLD = "#ffd25f";
const WHITE = "#ffffff";

// In the same order as the building colours in CampusScene.tsx.
const PAINTS = [
  { wall: "#5f9bff", deck: "#8dbbfa" },
  { wall: "#f5806f", deck: "#f9aa9c" },
  { wall: "#3dbbaa", deck: "#7dd3c5" },
  { wall: "#927fee", deck: "#b3a6f7" },
  { wall: "#f5b84a", deck: "#fbd07f" },
  { wall: "#f284b8", deck: "#f8a8cf" },
];
const GRASS = "#8ccb92";
const SOIL = "#5aa872";
const ROAD = "#7f8bab";
const PATH = "#e6d8b4";

const FOV = 26;
// Half the size of the whole model as seen from the start angle. components/campus.png
// is drawn from that angle in this shape, so swapping it for the model isn't visible.
const HALF_WIDTH = 8.9;
const HALF_HEIGHT = 6.4;
const MIDDLE = 0.3;
const START_TURN = -0.785;
const START_TILT = 0.56;

type Add = (
  geometry: BufferGeometry,
  color: string,
  x: number,
  y: number,
  z: number
) => Mesh<BufferGeometry, MeshStandardMaterial>;

/** A group with a function that adds meshes to it, one material per colour. */
function model() {
  const group = new Group();
  const materials = new Map<string, MeshStandardMaterial>();
  const add: Add = (geometry, color, x, y, z) => {
    let material = materials.get(color);
    if (!material) {
      material = new MeshStandardMaterial({ color, roughness: 0.5 });
      materials.set(color, material);
    }
    const mesh = new Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  };
  return { group, add };
}

const block = (width: number, height: number, depth: number, radius = 0.05) =>
  new RoundedBoxGeometry(width, height, depth, 3, Math.min(radius, height / 3));

function buildTemple() {
  const { group: temple, add } = model();
  const slab = (width: number, height: number) => block(width, height, width);

  add(slab(2.9, 0.2), BLUE, 0, 0.1, 0);
  add(slab(2.6, 0.2), SKY, 0, 0.3, 0);
  add(slab(2.3, 0.2), WHITE, 0, 0.5, 0);
  add(new BoxGeometry(1.05, 1.34, 1.05), GOLD, 0, 1.27, 0);

  const column = new CylinderGeometry(0.13, 0.16, 1.24, 40);
  const foot = slab(0.4, 0.09);
  const head = slab(0.42, 0.11);
  for (const x of [-0.86, 0, 0.86]) {
    for (const z of [-0.86, 0, 0.86]) {
      if (!x && !z) continue;
      add(column, WHITE, x, 1.25, z);
      add(foot, WHITE, x, 0.64, z);
      add(head, WHITE, x, 1.89, z);
    }
  }
  add(slab(2.3, 0.24), BLUE, 0, 2.06, 0);

  // The graduation cap and its tassel.
  const top = 2.27;
  const edge = 1.55;
  add(slab(3, 0.17), NAVY, 0, top, 0);
  add(new CylinderGeometry(0.13, 0.13, 0.1, 40), GOLD, 0, top + 0.12, 0);
  const cord = new CatmullRomCurve3(
    [
      new Vector3(0, top + 0.15, 0),
      new Vector3(edge * 0.5, top + 0.14, edge * 0.08),
      new Vector3(edge * 0.94, top + 0.13, edge * 0.15),
      new Vector3(edge + 0.05, top - 0.05, edge * 0.16),
      new Vector3(edge + 0.05, top - 0.6, edge * 0.16),
    ],
    false,
    "catmullrom",
    0.2
  );
  add(new TubeGeometry(cord, 60, 0.045, 12), GOLD, 0, 0, 0);
  add(new SphereGeometry(0.12, 32, 24), GOLD, edge + 0.05, top - 0.62, edge * 0.16);
  add(new CylinderGeometry(0.08, 0.15, 0.34, 32), GOLD, edge + 0.05, top - 0.82, edge * 0.16);
  return temple;
}

const SIDE = 1.9;

function buildSchoolhouse({ wall, deck }: (typeof PAINTS)[number], floors: number, seed: number) {
  const { group, add } = model();
  const height = floors * 0.52 + 0.3;
  add(block(SIDE, height, SIDE), wall, 0, height / 2, 0);
  add(block(SIDE + 0.12, 0.14, SIDE + 0.12), WHITE, 0, height, 0);
  add(new BoxGeometry(SIDE - 0.24, 0.04, SIDE - 0.24), deck, 0, height + 0.07, 0);

  const columns = [-0.6, -0.2, 0.2, 0.6];
  const panes = new InstancedMesh(
    new BoxGeometry(0.24, 0.27, 0.05),
    new MeshStandardMaterial({ roughness: 0.4 }),
    floors * columns.length * 4
  );
  const place = new Object3D();
  let pane = 0;
  for (let side = 0; side < 4; side++) {
    const angle = (side * Math.PI) / 2;
    for (let floor = 0; floor < floors; floor++) {
      columns.forEach((across, column) => {
        const isDoor = floor === 0 && side < 2 && (column === 1 || column === 2);
        const out = isDoor ? 0 : SIDE / 2;
        place.position.set(
          Math.cos(angle) * across + Math.sin(angle) * out,
          0.42 + floor * 0.52,
          Math.cos(angle) * out - Math.sin(angle) * across
        );
        place.rotation.y = angle;
        place.updateMatrix();
        panes.setMatrixAt(pane, place.matrix);
        const dark = (seed + side * 3 + floor * 5 + column * 7) % 6 === 0;
        panes.setColorAt(pane, new Color(dark ? "#3b4a80" : "#ffeb9c"));
        pane++;
      });
    }
    if (side < 2) {
      const door = add(block(0.46, 0.56, 0.08, 0.02), NAVY, 0, 0.28, 0);
      door.position.set(Math.sin(angle) * (SIDE / 2), 0.28, Math.cos(angle) * (SIDE / 2));
      door.rotation.y = angle;
    }
  }
  group.add(panes);
  return group;
}

function buildBus() {
  const { group, add } = model();
  add(block(1.35, 0.5, 0.62, 0.1), "#ffc42e", 0, 0.42, 0);
  add(block(1.2, 0.08, 0.5, 0.03), "#ffe08a", 0, 0.69, 0);
  for (const x of [-0.42, -0.08, 0.26]) add(new BoxGeometry(0.26, 0.19, 0.65), "#dcecff", x, 0.5, 0);
  add(new BoxGeometry(0.05, 0.22, 0.48), "#dcecff", 0.67, 0.5, 0);
  for (const x of [-0.4, 0.4]) {
    for (const z of [-0.28, 0.28]) {
      const wheel = add(new CylinderGeometry(0.13, 0.13, 0.1, 24), NAVY, x, 0.15, z);
      wheel.rotation.x = Math.PI / 2;
    }
  }
  return group;
}

/** The sign's lettering, in the page's own font. */
function drawSign(text: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 184;
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  const context = canvas.getContext("2d");
  if (context) {
    context.fillStyle = NAVY;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = WHITE;
    context.font = `700 112px ${getComputedStyle(document.body).fontFamily}`;
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(text, canvas.width / 2, canvas.height / 2 + 6, canvas.width - 40);
  }
  return texture;
}

/** The school gate, standing open across the path. */
function buildGate() {
  const { group, add } = model();
  for (const side of [-1, 1]) {
    add(block(0.42, 0.16, 0.42), SKY, side * 1.55, 0.08, 0);
    add(block(0.32, 1.5, 0.32), WHITE, side * 1.55, 0.8, 0);
    add(new SphereGeometry(0.15, 24, 18), GOLD, side * 1.55, 2.3, 0);

    // One half of the gate, swung in towards the temple.
    const { group: leaf, add: addBar } = model();
    for (const y of [0.22, 0.85]) addBar(new BoxGeometry(0.85, 0.06, 0.05), NAVY, 0.42, y, 0);
    for (let i = 0; i < 5; i++) {
      addBar(new CylinderGeometry(0.025, 0.025, 0.95, 10), NAVY, 0.05 + i * 0.19, 0.55, 0);
    }
    leaf.position.set(side * 1.38, 0, 0);
    leaf.rotation.y = side > 0 ? Math.PI * 0.6 : Math.PI * 0.4;
    group.add(leaf);
  }
  add(block(3.6, 0.72, 0.26), GOLD, 0, 1.8, 0);
  const face = new MeshStandardMaterial({ map: drawSign("Athenaeum School"), roughness: 0.6 });
  for (const back of [false, true]) {
    const sign = new Mesh(new PlaneGeometry(3.45, 0.62), face);
    sign.position.set(0, 1.8, back ? -0.135 : 0.135);
    if (back) sign.rotation.y = Math.PI;
    group.add(sign);
  }
  return group;
}

/** The temple in the middle of the lawn, with a building for each class around it. */
function buildCampus() {
  const { group: campus, add } = model();
  add(block(10.6, 0.5, 12.2, 0.12), SOIL, 0, -0.32, 0.8);
  add(block(10.6, 0.12, 12.2, 0.04), GRASS, 0, -0.04, 0.8);
  add(new BoxGeometry(10.6, 0.04, 1.5), ROAD, 0, 0.02, 6);
  for (let x = -4.7; x <= 4.8; x += 1.05) add(new BoxGeometry(0.5, 0.02, 0.08), WHITE, x, 0.045, 6);

  add(block(4.9, 0.06, 4.9), PATH, 0, 0.03, 0);
  const walk = add(new BoxGeometry(2.1, 0.04, 3.4), PATH, 3.3, 0.03, 3.3);
  walk.rotation.y = Math.PI / 4;

  const temple = buildTemple();
  temple.scale.setScalar(1.42);
  temple.position.y = 0.05;
  campus.add(temple);

  const spot = 3.95;
  const plots = [
    [0, -spot, 5],
    [spot, -spot, 4],
    [spot, 0, 3],
    [-spot, 0, 5],
    [-spot, spot, 4],
    [0, spot, 3],
  ];
  plots.forEach(([x, z, floors], i) => {
    const house = buildSchoolhouse(PAINTS[i], floors, i);
    house.position.set(x, 0.02, z);
    campus.add(house);
  });

  const trees = [
    [4.75, 1.65], [1.65, 4.75], [-2, 4.7], [4.7, -2],
    [-4.6, -2], [-2, -4.6], [-4.3, -4.3], [-3.2, -4.5], [-4.6, -3.1], [2, -4.7], [-4.7, 2],
  ];
  trees.forEach(([x, z], i) => {
    const size = 0.36 + (i % 3) * 0.06;
    add(new CylinderGeometry(0.06, 0.08, 0.5, 12), "#a06a42", x, 0.25, z);
    add(new SphereGeometry(size, 24, 18), "#2fae6b", x, 0.4 + size, z);
    add(new SphereGeometry(size * 0.6, 20, 14), "#5fcf8f", x - size * 0.35, 0.62 + size, z + size * 0.35);
  });

  const gate = buildGate();
  gate.position.set(3.8, 0.03, 3.8);
  gate.rotation.y = Math.PI / 4;
  campus.add(gate);

  const bus = buildBus();
  bus.position.set(-1.6, 0.04, 6);
  campus.add(bus);
  // Turn around the middle of the ground, which the road makes longer at one side.
  for (const part of campus.children) part.position.z -= 0.8;
  return { campus, bus };
}

/** Draws the campus in 3D inside `holder`. Returns a function that removes it. */
export function showCampus(holder: HTMLElement, { still }: { still: boolean }) {
  const renderer = new WebGLRenderer({ antialias: true, alpha: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;

  const scene = new Scene();
  const { campus, bus } = buildCampus();
  scene.add(campus);
  scene.add(new HemisphereLight("#ffffff", "#b9c6ee", 2));
  const sun = new DirectionalLight("#fff4e0", 2.7);
  sun.position.set(-7, 14, 9);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.radius = 4;
  sun.shadow.normalBias = 0.04;
  Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, near: 1, far: 40 });
  scene.add(sun);
  const side = new DirectionalLight("#ffffff", 0.9);
  side.position.set(5, 3, 2);
  scene.add(side);

  const camera = new PerspectiveCamera(FOV, 1, 1, 120);
  const canvas = renderer.domElement;
  canvas.style.cssText = "display:block;width:100%;height:100%;cursor:grab;touch-action:pan-y";
  holder.append(canvas);

  let turn = START_TURN;
  let tilt = START_TILT;
  let dragging = false;
  const opened = performance.now();

  const draw = () => {
    campus.rotation.y = turn;
    if (!still) {
      // Drives the length of the road, shrinking away at each end.
      const along = (((performance.now() - opened) / 12000 + 0.36) % 1) * 9.8 - 4.9;
      bus.position.x = along * 0.92;
      bus.scale.setScalar(Math.max(0.001, Math.min(1, (4.9 - Math.abs(along)) * 2)));
    }
    const slope = Math.tan((FOV / 2) * (Math.PI / 180));
    const distance = Math.max(HALF_HEIGHT, HALF_WIDTH / camera.aspect) / slope;
    camera.position.set(0, MIDDLE + Math.sin(tilt) * distance, Math.cos(tilt) * distance);
    camera.lookAt(0, MIDDLE, 0);
    renderer.render(scene, camera);
  };

  const resize = new ResizeObserver(() => {
    const { clientWidth: width, clientHeight: height } = holder;
    if (!width || !height) return;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height, false);
    draw();
  });
  resize.observe(holder);
  if (!still) renderer.setAnimationLoop(draw);

  canvas.addEventListener("pointerdown", (event) => {
    dragging = true;
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener("pointermove", (event) => {
    if (!dragging) return;
    turn += event.movementX * 0.01;
    if (event.pointerType === "mouse") {
      tilt = Math.min(1.35, Math.max(0.1, tilt + event.movementY * 0.007));
    }
    draw();
  });
  const release = () => {
    dragging = false;
  };
  canvas.addEventListener("pointerup", release);
  canvas.addEventListener("pointercancel", release);

  return () => {
    resize.disconnect();
    renderer.setAnimationLoop(null);
    scene.traverse((object) => {
      if (object instanceof InstancedMesh) object.dispose();
      if (object instanceof Mesh) {
        object.geometry.dispose();
        object.material.map?.dispose();
        object.material.dispose();
      }
    });
    sun.dispose();
    renderer.dispose();
    canvas.remove();
  };
}
