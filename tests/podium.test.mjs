import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';

const raw = readFileSync(new URL('../public/podium-rigs.bin', import.meta.url));
const data = JSON.parse(gunzipSync(raw).toString('utf8'));

test('podium-rigs.bin contains all eight menu roster drivers with valid finite meshes', () => {
  assert.deepEqual(Object.keys(data.models).sort(), ['amara', 'dante', 'elena', 'erik', 'luca', 'maya', 'priya', 'tane']);
  for (const [name, rig] of Object.entries(data.models)) {
    assert.ok(rig.nodes.length >= 23, `${name} bone count`);
    assert.equal(rig.nodes[0].parent, -1, `${name} root parent`);
    for (const part of rig.parts) {
      assert.equal(part.p.length % 3, 0);
      assert.equal(part.n.length, part.p.length);
      assert.equal(part.uv.length, (part.p.length / 3) * 2);
      assert.equal(part.j.length, (part.p.length / 3) * 4);
      assert.equal(part.w.length, part.j.length);
      assert.ok(part.p.every(Number.isFinite));
      assert.ok(part.n.every(Number.isFinite));
      assert.ok(part.j.every(bi => bi >= 0 && bi < rig.nodes.length));
      for (let v = 0; v < part.p.length / 3; v++) {
        const sum = part.w[v * 4] + part.w[v * 4 + 1] + part.w[v * 4 + 2] + part.w[v * 4 + 3];
        assert.ok(Math.abs(sum - 1) < 0.02, `${name}/${part.mat} v${v} weight sum=${sum}`);
      }
    }
    assert.ok(Math.abs(rig.metrics.mesh_min_y) < 0.005, `${name} feet grounded`);
    // Verify bone parent links strictly match expected anatomy (catches index shifts from reordering!)
    const byName = Object.fromEntries(rig.nodes.map(n => [n.name, n]));
    const parentName = bn => (byName[bn].parent >= 0 ? rig.nodes[byName[bn].parent].name : null);
    assert.equal(parentName('upperarm_l'), 'clavicle_l', `${name} upperarm_l parent`);
    assert.equal(parentName('upperarm_r'), 'clavicle_r', `${name} upperarm_r parent`);
    assert.equal(parentName('thigh_l'), 'pelvis', `${name} thigh_l parent`);
    assert.equal(parentName('foot_r'), 'calf_r', `${name} foot_r parent`);
    if (byName.ponytail_01) {
      assert.equal(parentName('ponytail_01'), 'head', `${name} ponytail_01 parent`);
      assert.equal(parentName('ponytail_02'), 'ponytail_01', `${name} ponytail_02 parent`);
    }
    // Verify front chest UV maps cleanly to u ≈ 0.50 (reads left-to-right on camera side!)
    const suit = rig.parts.find(pt => pt.mat === 'suit');
    let foundFront = false;
    for (let v = 0; v < suit.p.length / 3; v++) {
      const x = suit.p[v * 3], z = suit.p[v * 3 + 2], u = suit.uv[v * 2], vv = suit.uv[v * 2 + 1];
      if (vv > 0.70 && vv < 0.79 && Math.abs(x) < 0.015 && z > 0.08) {
        assert.ok(Math.abs(u - 0.5) < 0.06, `${name} front chest u=${u} should be near 0.5`);
        foundFront = true;
        break;
      }
    }
    assert.ok(foundFront, `${name} found front chest sample`);
  }
});

test('male and female builds have realistic height, shoulder, waist, and hip differentiation', () => {
  const {maya, elena, luca, dante} = data.models;
  // Real-life height ordering: Maya 1.65 < Elena 1.70 < Luca 1.81 < Dante 1.88
  assert.ok(maya.height < elena.height && elena.height < luca.height && luca.height < dante.height);
  assert.ok(dante.height - maya.height >= 0.22, 'Dante should be >= 22 cm taller than Maya');

  // Waist-to-hip width ratio clearly hourglass on female (<0.68), straight on male (>0.84)
  const {amara, priya} = data.models;
  for (const f of [amara, priya]) {
    assert.ok(f.metrics.torso_hip_w > Math.max(maya.metrics.torso_hip_w, elena.metrics.torso_hip_w) * 1.1, 'new female rigs are curvier');
  }
  for (const f of [maya, elena, amara, priya]) {
    const whr = f.metrics.torso_waist_w / f.metrics.torso_hip_w;
    assert.ok(whr < 0.68, `female WHR should be < 0.68, got ${whr}`);
    assert.ok(f.parts.some(pt => pt.mat === 'hair'), 'female rigs include ponytail hair');
  }
  for (const m of [luca, dante]) {
    const whr = m.metrics.torso_waist_w / m.metrics.torso_hip_w;
    assert.ok(whr > 0.84, `male WHR should be > 0.84, got ${whr}`);
    assert.ok(m.metrics.torso_shoulder_w > maya.metrics.torso_shoulder_w * 1.25, 'male shoulders distinctly wider');
    assert.ok(m.metrics.torso_shoulder_w > m.metrics.torso_hip_w * 1.15, 'male V-taper');
  }
});

test('every sex has all three podium rank animations with matching track lengths', () => {
  for (const name of ['maya', 'elena']) {
    assert.deepEqual(Object.keys(data.models[name].clips).sort(), ['f_p1', 'f_p2', 'f_p3']);
  }
  for (const name of ['luca', 'dante']) {
    assert.deepEqual(Object.keys(data.models[name].clips).sort(), ['m_p1', 'm_p2', 'm_p3']);
  }
  for (const rig of Object.values(data.models)) {
    for (const [ck, clip] of Object.entries(rig.clips)) {
      assert.ok(clip.dur >= 2 && clip.t.length >= 9, ck);
      for (const [bi, isQ, vals] of clip.tracks) {
        assert.ok(bi >= 0 && bi < rig.nodes.length);
        assert.equal(vals.length, clip.t.length * (isQ ? 4 : 3));
      }
    }
  }
});
