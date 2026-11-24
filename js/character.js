import * as THREE from 'three';

// A procedural ceramic mannequin with a hand-written walk cycle.
// No model files: every part is a primitive, every motion is maths.

const capsule = (r, len, mat) => {
  const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 6, 14), mat);
  m.castShadow = true;
  return m;
};
const joint = (r, mat) => {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), mat);
  m.castShadow = true;
  return m;
};

const lerp = (a, b, t) => a + (b - a) * t;
const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));

export class Mannequin {
  constructor(accent = '#5cf2ff') {
    this.root = new THREE.Group();
    this.pickables = [];

    const shell = new THREE.MeshPhysicalMaterial({
      color: '#ece7de', roughness: 0.32, metalness: 0.0, clearcoat: 0.8, clearcoatRoughness: 0.25, sheen: 0.4,
    });
    const dark = new THREE.MeshStandardMaterial({ color: '#17171b', roughness: 0.35, metalness: 0.8 });
    this.glowMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(accent).multiplyScalar(2.2), toneMapped: false });

    const add = (parent, mesh, pick = true) => { parent.add(mesh); if (pick) this.pickables.push(mesh); return mesh; };

    // hips
    this.hips = new THREE.Group();
    this.hips.position.y = 0.95;
    this.root.add(this.hips);
    const pelvis = add(this.hips, capsule(0.13, 0.12, shell));
    pelvis.rotation.z = Math.PI / 2;
    pelvis.scale.set(1, 1, 0.8);

    // spine & chest
    this.spine = new THREE.Group();
    this.spine.position.y = 0.06;
    this.hips.add(this.spine);
    add(this.spine, joint(0.08, dark)).position.y = 0.06;
    this.chest = new THREE.Group();
    this.chest.position.y = 0.1;
    this.spine.add(this.chest);
    const torso = add(this.chest, capsule(0.165, 0.24, shell));
    torso.position.y = 0.2;
    torso.scale.set(1.12, 1, 0.72);
    // chest light
    const core = add(this.chest, new THREE.Mesh(new THREE.CircleGeometry(0.035, 24), this.glowMat), false);
    core.position.set(0, 0.27, 0.125);

    // neck & head
    this.neck = new THREE.Group();
    this.neck.position.y = 0.47;
    this.chest.add(this.neck);
    add(this.neck, capsule(0.045, 0.06, dark)).position.y = 0.04;
    this.head = new THREE.Group();
    this.head.position.y = 0.12;
    this.neck.add(this.head);
    const skull = add(this.head, joint(0.125, shell));
    skull.scale.set(0.92, 1.12, 1);
    skull.position.y = 0.08;
    // visor
    const visor = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.022, 0.11, 4, 12),
      this.glowMat,
    );
    visor.rotation.z = Math.PI / 2;
    visor.position.set(0, 0.1, 0.112);
    visor.scale.set(1, 1, 0.6);
    this.head.add(visor);

    // arms
    const makeArm = (side) => {
      const shoulder = new THREE.Group();
      shoulder.position.set(side * 0.235, 0.39, 0);
      this.chest.add(shoulder);
      add(shoulder, joint(0.065, dark));
      const upper = add(shoulder, capsule(0.052, 0.2, shell));
      upper.position.y = -0.15;
      const elbow = new THREE.Group();
      elbow.position.y = -0.3;
      shoulder.add(elbow);
      add(elbow, joint(0.045, dark));
      const fore = add(elbow, capsule(0.045, 0.19, shell));
      fore.position.y = -0.13;
      const hand = add(elbow, joint(0.055, shell));
      hand.position.y = -0.29;
      hand.scale.set(0.8, 1.15, 0.6);
      return { shoulder, elbow };
    };
    this.armL = makeArm(1);
    this.armR = makeArm(-1);

    // legs
    const makeLeg = (side) => {
      const hip = new THREE.Group();
      hip.position.set(side * 0.1, -0.03, 0);
      this.hips.add(hip);
      add(hip, joint(0.075, dark));
      const thigh = add(hip, capsule(0.072, 0.28, shell));
      thigh.position.y = -0.21;
      const knee = new THREE.Group();
      knee.position.y = -0.43;
      hip.add(knee);
      add(knee, joint(0.058, dark));
      const shin = add(knee, capsule(0.058, 0.28, shell));
      shin.position.y = -0.2;
      const ankle = new THREE.Group();
      ankle.position.y = -0.42;
      knee.add(ankle);
      const foot = add(ankle, new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.06, 0.24), dark));
      foot.castShadow = true;
      foot.position.set(0, -0.02, 0.05);
      return { hip, knee, ankle };
    };
    this.legL = makeLeg(1);
    this.legR = makeLeg(-1);

    // state
    this.phase = 0;
    this.walk = 0;
    this.yaw = Math.PI;
    this.headYaw = 0;
    this.headPitch = 0;
    this.waveT = 0;
    this.present = 0;
    this.presentSide = 1;
    this.time = 0;
    this.root.rotation.y = this.yaw;
  }

  wave() { this.waveT = 2.4; }

  // speed: metres/second, dist: metres travelled this frame
  update(dt, { speed, dist, yaw, look, present = 0, presentSide = 1 }) {
    this.time += dt;
    const t = this.time;

    // facing — shortest-angle damping
    let d = yaw - this.yaw;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    this.yaw += d * (1 - Math.exp(-7 * dt));
    this.root.rotation.y = this.yaw;

    const walkTarget = Math.min(1, speed / 1.6);
    this.walk = damp(this.walk, walkTarget, 6, dt);
    const w = this.walk;
    this.phase += dist * (Math.PI * 2 / 1.45);
    const p = this.phase;

    // legs
    const leg = (L, ph) => {
      const s = Math.sin(ph);
      const c = Math.cos(ph);
      L.hip.rotation.x = -s * 0.55 * w;
      L.knee.rotation.x = w * (0.08 + 0.95 * Math.pow(Math.max(0, c), 1.6));
      L.ankle.rotation.x = -L.hip.rotation.x * 0.35 - L.knee.rotation.x * 0.45 + w * 0.1 * Math.max(0, -s);
    };
    leg(this.legL, p);
    leg(this.legR, p + Math.PI);

    // torso
    const breathe = Math.sin(t * 1.6) * 0.012 * (1 - w);
    this.hips.position.y = 0.95 - 0.025 * w + Math.abs(Math.cos(p)) * 0.035 * w;
    this.hips.rotation.y = Math.sin(p) * 0.12 * w;
    this.hips.rotation.z = Math.cos(p) * 0.03 * w;
    this.spine.rotation.x = 0.07 * w + breathe;
    this.spine.rotation.y = -Math.sin(p) * 0.18 * w;
    this.chest.scale.setScalar(1 + breathe * 0.6);

    // arms: walk swing, idle hang, present & wave overlays
    const arm = (A, side, ph) => {
      const s = Math.sin(ph);
      A.shoulder.rotation.x = s * 0.5 * w + Math.sin(t * 1.6 + side) * 0.02 * (1 - w);
      A.shoulder.rotation.z = side * (0.09 + 0.03 * w);
      A.shoulder.rotation.y = 0;
      A.elbow.rotation.x = -(0.25 + 0.35 * w + 0.15 * Math.max(0, -s) * w);
      A.elbow.rotation.z = 0;
    };
    arm(this.armL, 1, p);
    arm(this.armR, -1, p + Math.PI);

    // "presenting" the exhibit: open palm toward the frame
    this.present = damp(this.present, present, 4, dt);
    if (this.present > 0.001) {
      const A = presentSide > 0 ? this.armL : this.armR;
      const k = this.present;
      const sway = Math.sin(t * 2) * 0.05;
      A.shoulder.rotation.x = lerp(A.shoulder.rotation.x, -1.05 + sway, k);
      A.shoulder.rotation.z = lerp(A.shoulder.rotation.z, (presentSide > 0 ? 1 : -1) * 0.55, k);
      A.elbow.rotation.x = lerp(A.elbow.rotation.x, -0.35, k);
    }

    // wave (right arm)
    if (this.waveT > 0) {
      this.waveT -= dt;
      const life = this.waveT;
      const k = Math.min(1, Math.min(life, 2.4 - life) * 4);
      const A = this.armR;
      A.shoulder.rotation.x = lerp(A.shoulder.rotation.x, -0.25, k);
      A.shoulder.rotation.z = lerp(A.shoulder.rotation.z, -2.55, k);
      A.elbow.rotation.x = lerp(A.elbow.rotation.x, 0, k);
      A.elbow.rotation.z = lerp(A.elbow.rotation.z, Math.sin(t * 11) * 0.45 - 0.2, k);
    }

    // head look
    const hy = THREE.MathUtils.clamp(look.yaw, -1.1, 1.1);
    const hp = THREE.MathUtils.clamp(look.pitch, -0.5, 0.45);
    this.headYaw = damp(this.headYaw, hy, 5, dt);
    this.headPitch = damp(this.headPitch, hp, 5, dt);
    this.neck.rotation.y = this.headYaw * 0.35;
    this.head.rotation.y = this.headYaw * 0.65;
    this.neck.rotation.x = this.headPitch * 0.3;
    this.head.rotation.x = this.headPitch * 0.7 + Math.sin(t * 1.1) * 0.015;
    this.head.rotation.z = Math.sin(t * 0.7) * 0.03 * (1 - w);

    // visor pulse
    const pulse = 1.8 + Math.sin(t * 3) * 0.4;
    this.glowMat.color.copy(this.baseGlow || (this.baseGlow = this.glowMat.color.clone().multiplyScalar(1 / 2.2))).multiplyScalar(pulse);
  }

  setAccent(hex) {
    this.baseGlow = new THREE.Color(hex);
  }
}
