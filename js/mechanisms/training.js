import { HUES, D2R, mod } from '../kit.js';

const OBSERVATIONS = 1200;
const BATCH_SIZE = 50;
const EPOCHS = 15;
const BATCHES_PER_EPOCH = OBSERVATIONS / BATCH_SIZE;
const TOTAL_ITERATIONS = BATCHES_PER_EPOCH * EPOCHS;
const BLOCKS = OBSERVATIONS / 10;
const BLOCKS_PER_BATCH = BATCH_SIZE / 10;
const PHASES = 5;
const CYCLE = 360;
const END_THETA = TOTAL_ITERATIONS * CYCLE;
const PHASE_COLORS = [HUES.blue, HUES.blue, HUES.ochre, HUES.red, HUES.grey];
const BLOCK_SIZE = 0.17;
const BLOCK_PITCH = 0.22;
const HOPPER_X = -4.25;
const HOPPER_Y = 0.48;
const HOPPER_COLS = 10;
const BELT_Y = 0.48;
const BELT_START = -2.55;
const MODEL_X = 3.5;

function makeOrders() {
  return Array.from({ length: EPOCHS }, (_, epoch) => {
    const order = Array.from({ length: BLOCKS }, (_, i) => i);
    let seed = (0x4b1d + epoch * 0x9e3779b9) >>> 0;
    const random = () => {
      seed ^= seed << 13;
      seed ^= seed >>> 17;
      seed ^= seed << 5;
      return (seed >>> 0) / 4294967296;
    };
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    return order;
  });
}

const ORDERS = makeOrders();
const SLOTS = ORDERS.map((order) => {
  const slots = new Array(BLOCKS);
  order.forEach((id, slot) => { slots[id] = slot; });
  return slots;
});

export default {
  id: 'training',
  meta: {
    pageTitle: 'Batch Size and Epochs',
    fig: 'Fig. 03',
    caption: 'Model training · batches and epochs',
    title: 'How a <em>model learns</em> in batches',
    lede: '1,200 observations ÷ 50 per batch = 24 iterations in an epoch. Fifteen epochs make 360 iterations.',
    titleBlock: { title: 'Batch training', dwg: 'ML-TR-015' },
    alt: 'Interactive 3D model-training machine with a 120-block hopper, conveyor, model unit and epoch counter',
    layout: 'sheet',
  },
  cycle: CYCLE,
  start: 0,
  phases: [
    { name: 'Load batch', nick: 'load', list: 'Load', short: 'LOAD', key: 'Load batch', color: HUES.blue,
      text: 'Take five blocks from the hopper. Each block stands for 10 observations, so one batch has 50.' },
    { name: 'Forward pass', nick: 'predict', list: 'Forward', short: 'FORWARD', key: 'Forward pass', color: HUES.blue,
      text: 'The batch moves into the model. The model uses its current weights to make a prediction.' },
    { name: 'Compute loss', nick: 'compare', list: 'Loss', short: 'LOSS', key: 'Compute loss', color: HUES.ochre,
      text: 'The model compares its prediction with the correct answer. Loss describes the size of the error; no loss value is shown here.' },
    { name: 'Backward pass', nick: 'backward', list: 'Backward', short: 'BACKWARD', key: 'Backward pass', color: HUES.red,
      text: 'Error information travels back through the model. It shows which weights need to change.' },
    { name: 'Update weights', nick: 'update', list: 'Update', short: 'UPDATE', key: 'Update weights', color: HUES.grey,
      text: 'The model changes its weights using the backward-pass information. One dial step marks one weight update.' },
  ],
  instances: { count: 1, label: 'Training step', short: 'Iteration', offset: [0] },
  driver: {
    inputLabel: 'Training speed',
    inputHint: 'More iterations per minute. Slow it down to watch each phase.',
    input: 0.035,
    target: (x) => 10 + 1790 * x,
    inputFormat: (x) => `${Math.round(10 + 1790 * x)} iter/min`,
    inertia: 2,
    degPerSec: (iterationsPerMinute) => (iterationsPerMinute / 60) * CYCLE,
  },
  speeds: [12, 4, 1],
  speed: 12,
  gauge: {
    max: TOTAL_ITERATIONS,
    minor: 30,
    major: 60,
    label: 'WEIGHT UPDATES',
    unit: 'updates',
    value: (s) => {
      if (s.mech.finished) return TOTAL_ITERATIONS;
      const turns = s.theta / CYCLE;
      const phase = mod(s.theta, CYCLE) / CYCLE;
      return Math.min(TOTAL_ITERATIONS, Math.floor(turns) + (phase >= 0.8 ? 1 : 0));
    },
    readout: (v) => String(Math.round(v)),
  },
  chart: {
    label: 'One iteration',
    note: 'One turn processes one batch. Drag the timeline below to explore all 360 iterations.',
    markers: [],
  },
  layers: [
    { key: 'hopper', label: 'Hopper walls', on: true },
    { key: 'weights', label: 'Weights', on: true },
  ],
  view: {
    target: [-0.65, 1.85, 0],
    dir: [0.8, 0.55, 1.8],
    radius: 3.8,
    radiusFigure: 3.15,
    radiusCompact: 4.7,
    minDist: 8,
    maxDist: 60,
    box: [[-6.2, 0, -0.5], [5.0, 4.1, 0.75]],
  },
  compactCallouts: [1, 3, 5, 7, 8],

  build(kit, { state }) {
    const { THREE, part, ghost, M, lineMat, scene } = kit;
    const root = new THREE.Group();
    scene.add(root);
    const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
    const zCylinder = (r, len, seg = 28) => new THREE.CylinderGeometry(r, r, len, seg).rotateX(Math.PI / 2);

    const ground = new THREE.Line(new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-6.1, 0.08, 0), new THREE.Vector3(4.95, 0.08, 0),
    ]), lineMat);
    root.add(ground);

    const hopper = new THREE.Group();
    root.add(hopper);
    const hopperShell = ghost(box(2.42, 2.92, 0.72));
    hopperShell.position.set(HOPPER_X, 1.91, 0);
    hopper.add(hopperShell);
    const hopperBase = part(box(2.58, 0.12, 0.86), M.dark);
    hopperBase.position.set(HOPPER_X, 0.36, 0);
    hopper.add(hopperBase);
    [-1.12, 1.12].forEach((dx) => {
      const rail = part(box(0.1, 2.75, 0.74), M.steel);
      rail.position.set(HOPPER_X + dx, 1.86, 0);
      hopper.add(rail);
    });

    const blockGeometry = box(BLOCK_SIZE, BLOCK_SIZE, 0.24);
    const blockBody = new THREE.InstancedMesh(blockGeometry, M.ceramic, BLOCKS);
    blockBody.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    blockBody.frustumCulled = false;
    root.add(blockBody);
    const blockEdgeSource = new THREE.EdgesGeometry(blockGeometry).attributes.position;
    const blockVerticesPerItem = blockEdgeSource.count + 2;
    const blockEdgePositions = new Float32Array(BLOCKS * blockVerticesPerItem * 3);
    const blockEdgeGeometry = new THREE.BufferGeometry();
    blockEdgeGeometry.setAttribute('position', new THREE.BufferAttribute(blockEdgePositions, 3));
    const blockInk = new THREE.LineSegments(blockEdgeGeometry, lineMat);
    blockInk.frustumCulled = false;
    root.add(blockInk);
    const blockWorldPositions = Array.from({ length: BLOCKS }, () => new THREE.Vector3(-80, -80, -80));
    const activeBlocks = [];

    const belt = new THREE.Group();
    root.add(belt);
    const beltBed = part(box(4.95, 0.14, 0.9), M.dark);
    beltBed.position.set(-0.15, 0.27, 0);
    belt.add(beltBed);
    const rollers = [];
    for (let i = 0; i < 10; i++) {
      const roller = part(zCylinder(0.12, 0.96, 20), M.steel);
      roller.position.set(-2.4 + i * 0.5, 0.47, 0);
      const mark = new THREE.Line(new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, 0.045, 0.49), new THREE.Vector3(0, 0.105, 0.49),
      ]), lineMat);
      roller.add(mark);
      belt.add(roller);
      rollers.push(roller);
    }
    [-2.58, 2.28].forEach((x) => {
      const side = part(box(0.12, 0.22, 1.08), M.steel);
      side.position.set(x, 0.58, 0);
      belt.add(side);
    });

    const model = new THREE.Group();
    root.add(model);
    const modelShell = ghost(box(2.22, 2.3, 0.95));
    modelShell.position.set(MODEL_X, 1.63, 0);
    model.add(modelShell);
    const modelBase = part(box(2.32, 0.14, 1.04), M.dark);
    modelBase.position.set(MODEL_X, 0.42, 0);
    model.add(modelBase);
    const modelTop = part(box(2.3, 0.13, 1.0), M.steel);
    modelTop.position.set(MODEL_X, 2.79, 0);
    model.add(modelTop);
    [-1.03, 1.03].forEach((dx) => {
      const pillar = part(box(0.12, 2.28, 0.96), M.steel);
      pillar.position.set(MODEL_X + dx, 1.62, 0);
      model.add(pillar);
    });

    const weightGroup = new THREE.Group();
    root.add(weightGroup);
    const weights = [];
    for (let i = 0; i < 3; i++) {
      const weight = part(box(0.48, 0.16, 0.3), i === 1 ? M.copper : M.steel);
      weight.position.set(4.1, 2.24 - i * 0.25, 0.32);
      weightGroup.add(weight);
      weights.push(weight);
    }
    const connectionBars = [];
    for (let i = 0; i < 3; i++) {
      const bar = new THREE.Line(new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(3.35, 2.15 - i * 0.24, 0.4),
        new THREE.Vector3(3.78, 2.15 - i * 0.24, 0.4),
      ]), lineMat);
      root.add(bar);
      connectionBars.push(bar);
    }

    const dial = new THREE.Group();
    root.add(dial);
    dial.position.set(4.1, 1.2, 0.54);
    const dialFace = part(new THREE.CircleGeometry(0.38, 40), M.ceramic);
    dialFace.position.z = 0.02;
    dial.add(dialFace);
    const dialRing = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(
      Array.from({ length: 49 }, (_, k) => new THREE.Vector3(
        0.36 * Math.cos(k / 48 * Math.PI * 2),
        0.36 * Math.sin(k / 48 * Math.PI * 2),
        0.055,
      )),
    ), lineMat);
    dial.add(dialRing);
    for (let i = 0; i < 12; i++) {
      const angle = i / 12 * Math.PI * 2;
      const tick = new THREE.Line(new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0.27 * Math.cos(angle), 0.27 * Math.sin(angle), 0.07),
        new THREE.Vector3(0.32 * Math.cos(angle), 0.32 * Math.sin(angle), 0.07),
      ]), lineMat);
      dial.add(tick);
    }
    const pointer = new THREE.Group();
    pointer.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0, 0.09), new THREE.Vector3(0.24, 0, 0.09),
    ]), new THREE.LineBasicMaterial({ color: HUES.red, linewidth: 2 })));
    const pointerTip = part(new THREE.SphereGeometry(0.055, 14, 10), M.copper);
    pointerTip.position.set(0.24, 0, 0.09);
    pointer.add(pointerTip);
    dial.add(pointer);

    const epochRail = new THREE.Group();
    root.add(epochRail);
    const railLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-5.78, 0.48, 0.22), new THREE.Vector3(-5.78, 3.3, 0.22),
    ]), lineMat);
    epochRail.add(railLine);
    for (let i = 0; i < EPOCHS; i++) {
      const tick = new THREE.Line(new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(-5.9, 3.27 - i * 0.19, 0.22),
        new THREE.Vector3(-5.66, 3.27 - i * 0.19, 0.22),
      ]), lineMat);
      epochRail.add(tick);
    }
    const epochMarker = part(box(0.22, 0.12, 0.1), M.copper);
    epochRail.add(epochMarker);

    const phaseMaterials = PHASE_COLORS.map((color) => kit.toon(color));
    const phaseColors = PHASE_COLORS.map((color) => new THREE.Color(color));
    const idleBlockColor = new THREE.Color('#eef1f5');
    const temp = new THREE.Vector3();
    const lerpPoint = (a, b, t) => temp.copy(a).lerp(b, t);
    const blockMatrix = new THREE.Matrix4();
    const blockQuaternion = new THREE.Quaternion();
    const blockRotation = new THREE.Euler();
    const blockScale = new THREE.Vector3(1, 1, 1);
    const blockInkPoint = new THREE.Vector3();
    const markA = new THREE.Vector3(-0.045, 0, 0.126);
    const markB = new THREE.Vector3(0.045, 0, 0.126);
    const hiddenBlockPosition = new THREE.Vector3(-80, -80, -80);
    const blockCalloutOffset = new THREE.Vector3(0, 0.1, 0.14);
    const slotPosition = (slot, out = new THREE.Vector3()) => {
      const col = slot % HOPPER_COLS;
      const row = Math.floor(slot / HOPPER_COLS);
      return out.set(
        HOPPER_X - (HOPPER_COLS - 1) * BLOCK_PITCH / 2 + col * BLOCK_PITCH,
        HOPPER_Y + row * BLOCK_PITCH,
        0.48,
      );
    };
    const previousSlotPosition = new THREE.Vector3();
    const currentSlotPosition = new THREE.Vector3();
    const beltStart = (i, out = new THREE.Vector3()) => out.set(BELT_START + i * 0.25, BELT_Y + 0.18, 0.49);
    const modelPosition = (i, out = new THREE.Vector3()) => out.set(2.72 + i * 0.18, 1.48 + (i % 2) * 0.08, 0.49);
    const smooth = (t) => t * t * (3 - 2 * t);
    function drawBlock(id, position, rotation, color) {
      blockRotation.set(0, 0, rotation + (id % 4) * Math.PI / 2);
      blockQuaternion.setFromEuler(blockRotation);
      blockMatrix.compose(position, blockQuaternion, blockScale);
      blockBody.setMatrixAt(id, blockMatrix);
      blockBody.setColorAt(id, color);
      blockWorldPositions[id].copy(position);

      const offset = id * blockVerticesPerItem * 3;
      for (let i = 0; i < blockEdgeSource.count; i++) {
        blockInkPoint.fromBufferAttribute(blockEdgeSource, i).applyMatrix4(blockMatrix);
        const k = offset + i * 3;
        blockEdgePositions[k] = blockInkPoint.x;
        blockEdgePositions[k + 1] = blockInkPoint.y;
        blockEdgePositions[k + 2] = blockInkPoint.z;
      }
      const angle = (id % 4) * Math.PI / 2;
      markA.set(-0.045 * Math.cos(angle), -0.045 * Math.sin(angle), 0.126).applyMatrix4(blockMatrix);
      markB.set(0.045 * Math.cos(angle), 0.045 * Math.sin(angle), 0.126).applyMatrix4(blockMatrix);
      const markOffset = offset + blockEdgeSource.count * 3;
      blockEdgePositions[markOffset] = markA.x;
      blockEdgePositions[markOffset + 1] = markA.y;
      blockEdgePositions[markOffset + 2] = markA.z;
      blockEdgePositions[markOffset + 3] = markB.x;
      blockEdgePositions[markOffset + 4] = markB.y;
      blockEdgePositions[markOffset + 5] = markB.z;
    }

    function values() {
      if (state.mech.finished) return { turns: TOTAL_ITERATIONS, displayTurns: TOTAL_ITERATIONS - 0.000001 };
      const turns = Math.max(0, Math.min(TOTAL_ITERATIONS, state.theta / CYCLE));
      return { turns, displayTurns: Math.min(turns, TOTAL_ITERATIONS - 0.000001) };
    }

    function pose(theta, dt, s) {
      if (s.mech.finished || s.theta >= END_THETA) {
        s.mech.finished = true;
        s.theta = END_THETA - 0.00001;
        s.tween = null;
        s.playing = false;
        s.phi[0] = CYCLE - 0.00001;
        const playButton = document.getElementById('playBtn');
        if (playButton) {
          playButton.classList.add('paused');
          playButton.setAttribute('aria-label', 'Play');
        }
      }

      const { turns, displayTurns } = values();
      const iterationIndex = Math.floor(displayTurns);
      const epoch = Math.min(EPOCHS - 1, Math.floor(iterationIndex / BATCHES_PER_EPOCH));
      const batch = Math.min(BATCHES_PER_EPOCH - 1, iterationIndex % BATCHES_PER_EPOCH);
      const cycleFraction = s.mech.finished ? 1 : mod(s.theta / CYCLE, 1);
      const phase = s.mech.finished ? PHASES - 1 : Math.min(PHASES - 1, Math.floor(cycleFraction * PHASES));
      const phaseFraction = s.mech.finished ? 1 : mod(cycleFraction * PHASES, 1);
      const phaseProgress = smooth(phaseFraction);
      const batchStart = batch * BLOCKS_PER_BATCH;
      const batchEnd = batchStart + BLOCKS_PER_BATCH;

      activeBlocks.length = 0;
      for (let id = 0; id < BLOCKS; id++) {
        const slot = SLOTS[epoch][id];
        const active = slot >= batchStart && slot < batchEnd;
        const consumed = slot < batchStart || (s.mech.finished && !active);
        const position = blockWorldPositions[id];
        if (consumed) {
          drawBlock(id, hiddenBlockPosition, 0, idleBlockColor);
          continue;
        }

        if (!active) {
          const refill = epoch > 0 && batch === 0 && phase === 0;
          if (refill) {
            slotPosition(SLOTS[epoch - 1][id], previousSlotPosition);
            slotPosition(slot, currentSlotPosition);
            position.copy(lerpPoint(previousSlotPosition, currentSlotPosition, phaseProgress));
          } else {
            slotPosition(slot, position);
          }
          drawBlock(id, position, 0, idleBlockColor);
          continue;
        }

        const batchIndex = slot - batchStart;
        activeBlocks.push(id);
        let rotation = 0;
        if (phase === 0) {
          const sourceSlot = epoch > 0 && batch === 0 ? SLOTS[epoch - 1][id] : slot;
          slotPosition(sourceSlot, previousSlotPosition);
          beltStart(batchIndex, currentSlotPosition);
          position.copy(lerpPoint(previousSlotPosition, currentSlotPosition, phaseProgress));
        } else if (phase === 1) {
          beltStart(batchIndex, previousSlotPosition);
          modelPosition(batchIndex, currentSlotPosition);
          position.copy(lerpPoint(previousSlotPosition, currentSlotPosition, phaseProgress));
          position.y += Math.sin(Math.PI * phaseProgress) * 0.08;
        } else {
          modelPosition(batchIndex, position);
          if (phase === 3) position.y += Math.sin(phaseProgress * Math.PI * 2) * 0.04;
        }
        if (phase === 2) rotation = Math.sin(phaseProgress * Math.PI * 2) * 0.12;
        drawBlock(id, position, rotation, phaseColors[phase]);
      }
      blockBody.instanceMatrix.needsUpdate = true;
      if (blockBody.instanceColor) blockBody.instanceColor.needsUpdate = true;
      blockEdgeGeometry.attributes.position.needsUpdate = true;

      rollers.forEach((roller, i) => { roller.rotation.z = s.theta * D2R + i * 0.14; });
      weights.forEach((weight, i) => {
        weight.position.y = 2.24 - i * 0.25 + (phase === 3 ? Math.sin(phaseProgress * Math.PI * 2) * 0.07 : 0);
        weight.children[0].material = phaseMaterials[phase];
      });
      connectionBars.forEach((bar) => { bar.visible = phase === 3; });

      const updateCount = s.mech.finished
        ? TOTAL_ITERATIONS
        : Math.min(TOTAL_ITERATIONS, Math.floor(turns) + (phase === 4 ? 1 : 0));
      pointer.rotation.z = updateCount * Math.PI / 6;

      const currentEpoch = Math.min(EPOCHS, Math.floor(displayTurns / BATCHES_PER_EPOCH) + 1);
      epochMarker.position.set(-5.78, 3.27 - (currentEpoch - 1) * 0.19, 0.31);

      const timeline = document.getElementById('trainingTimeline');
      if (timeline) {
        timeline.value = s.mech.finished ? '1800' : String(Math.min(1799, Math.floor(turns * PHASES)));
        timeline.setAttribute('aria-valuetext', `Iteration ${Math.min(TOTAL_ITERATIONS, iterationIndex + 1)} of ${TOTAL_ITERATIONS}`);
      }
      const timelineValue = document.getElementById('trainingTimelineValue');
      if (timelineValue) timelineValue.textContent = `${String(Math.min(TOTAL_ITERATIONS, iterationIndex + 1)).padStart(3, '0')} / ${TOTAL_ITERATIONS}`;
    }

    const chart = document.getElementById('chart');
    if (chart) {
      const timeline = document.createElement('div');
      timeline.className = 'training-timeline';
      timeline.innerHTML = `
        <div class="timeline-heading"><label for="trainingTimeline">All 360 iterations</label><span id="trainingTimelineValue">001 / 360</span></div>
        <input id="trainingTimeline" type="range" min="0" max="${TOTAL_ITERATIONS * PHASES}" step="1" value="0" aria-label="Scrub all 360 training iterations">
        <div class="timeline-ends"><span>Start</span><span>End of epoch 15</span></div>`;
      chart.insertAdjacentElement('afterend', timeline);
      const slider = timeline.querySelector('#trainingTimeline');
      slider.addEventListener('input', () => {
        const turns = Number(slider.value) / PHASES;
        state.mech.finished = Number(slider.value) === TOTAL_ITERATIONS * PHASES;
        state.theta = state.mech.finished ? END_THETA - 0.00001 : turns * CYCLE;
        state.tween = null;
        state.playing = false;
        if (state.mech.finished) state.phi[0] = CYCLE - 0.00001;
        const playButton = document.getElementById('playBtn');
        if (playButton) {
          playButton.classList.add('paused');
          playButton.setAttribute('aria-label', 'Play');
        }
      });
    }
    document.getElementById('prevBtn')?.addEventListener('click', () => {
      state.mech.finished = false;
    });

    return {
      root,
      pose,
      setLayer(key, on) {
        if (key === 'hopper') hopper.visible = on;
        if (key === 'weights') weightGroup.visible = on;
      },
      callouts: [
        { n: 1, name: 'Hopper · 120 blocks', at: (v) => v.set(-4.25, 3.4, 0.4) },
        { n: 2, name: 'Block · 10 observations', at: (v) => {
          const id = activeBlocks.length ? activeBlocks[0] : 0;
          return v.copy(blockWorldPositions[id]).add(blockCalloutOffset);
        } },
        { n: 3, name: 'Conveyor', at: (v) => v.set(-0.1, 0.65, 0.58) },
        { n: 4, name: 'Batch · 50 observations', at: (v) => {
          const id = activeBlocks[2] ?? activeBlocks[0] ?? 0;
          return v.copy(blockWorldPositions[id]).add(blockCalloutOffset);
        } },
        { n: 5, name: 'Model', at: (v) => v.set(3.5, 2.9, 0.5) },
        { n: 6, name: 'Weights', at: (v) => weights[1].localToWorld(v.set(0.2, 0.08, 0.18)) },
        { n: 7, name: 'Weight update dial', at: (v) => dial.localToWorld(v.set(0, 0, 0.1)) },
        { n: 8, name: 'Epoch counter · 1 to 15', at: (v) => epochMarker.localToWorld(v.set(0.1, 0, 0)) },
      ],
      readouts: [
        { label: 'Epoch', value: ({ s }) => `${Math.min(EPOCHS, Math.floor(values().displayTurns / BATCHES_PER_EPOCH) + 1)} of ${EPOCHS}` },
        { label: 'Batch', value: ({ s }) => `${Math.min(BATCHES_PER_EPOCH, Math.floor(values().displayTurns) % BATCHES_PER_EPOCH + 1)} of ${BATCHES_PER_EPOCH}` },
        { label: 'Iteration', value: () => `${Math.min(TOTAL_ITERATIONS, Math.floor(values().displayTurns) + 1)} of ${TOTAL_ITERATIONS}` },
        { label: 'Observations processed', value: () => `${(state.mech.finished ? TOTAL_ITERATIONS : Math.floor(values().turns)) * BATCH_SIZE} of ${TOTAL_ITERATIONS * BATCH_SIZE}` },
      ],
    };
  },
};
