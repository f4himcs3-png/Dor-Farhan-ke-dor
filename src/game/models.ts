import * as THREE from 'three';
import { MaterialLibrary } from './textures';
import { GAME_CONSTANTS, ObstacleKind, PowerUpType, RoomKind } from './types';

export interface CourierRig {
  root: THREE.Group;
  body: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  frontFlapPivot: THREE.Group;
  backFlapPivot: THREE.Group;
  browL: THREE.Mesh;
  browR: THREE.Mesh;
  mouthSmile: THREE.Mesh;
  mouthOpen: THREE.Mesh;
  eyeL: THREE.Group;
  eyeR: THREE.Group;
  armL: THREE.Group;
  armR: THREE.Group;
  forearmL: THREE.Group;
  forearmR: THREE.Group;
  legL: THREE.Group;
  legR: THREE.Group;
  shinL: THREE.Group;
  shinR: THREE.Group;
  satchelPivot: THREE.Group;
  scarfL: THREE.Group;
  scarfLMid: THREE.Group;
  scarfR: THREE.Group;
  umbrella: THREE.Group;
  magnetAura: THREE.Group;
  shieldAura: THREE.Group;
  pickleAura: THREE.Group;
  shadow: THREE.Mesh;
  shadowMat: THREE.MeshBasicMaterial;
}

export interface AmmuRig {
  root: THREE.Group;
  body: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  ponytailPivot: THREE.Group;
  browL: THREE.Mesh;
  browR: THREE.Mesh;
  mouthScold: THREE.Mesh;
  armL: THREE.Group;
  armR: THREE.Group;
  forearmL: THREE.Group;
  forearmR: THREE.Group;
  legL: THREE.Group;
  legR: THREE.Group;
  palluTail: THREE.Group;
  palluSeg2: THREE.Group;
  palluSeg3: THREE.Group;
  sandalProp: THREE.Group;
  shadow: THREE.Mesh;
  shadowMat: THREE.MeshBasicMaterial;
}

/**
 * Rounded two-strap sandal + foot assembly built with capsules and rounded shapes.
 */
function createRoundedSandalFoot(
  skinMat: THREE.MeshStandardMaterial,
  soleMat: THREE.MeshStandardMaterial,
  strapMat: THREE.MeshStandardMaterial,
  scale = 1,
): THREE.Group {
  const g = new THREE.Group();
  const footCore = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.115, 6, 12), skinMat);
  footCore.rotation.x = Math.PI / 2;
  footCore.scale.set(1.06, 1.0, 0.62);
  footCore.position.set(0, 0.01, -0.055);
  footCore.castShadow = true;
  g.add(footCore);

  const sole = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.145, 6, 12), soleMat);
  sole.rotation.x = Math.PI / 2;
  sole.scale.set(1.06, 1.0, 0.28);
  sole.position.set(0, -0.022, -0.058);
  sole.castShadow = true;
  g.add(sole);

  const strapFront = new THREE.Mesh(
    new THREE.TorusGeometry(0.062, 0.012, 8, 16, Math.PI),
    strapMat,
  );
  strapFront.scale.set(1.02, 0.62, 1.0);
  strapFront.position.set(0, 0.008, -0.098);
  const strapBack = new THREE.Mesh(
    new THREE.TorusGeometry(0.064, 0.012, 8, 16, Math.PI),
    strapMat,
  );
  strapBack.scale.set(1.02, 0.72, 1.0);
  strapBack.position.set(0, 0.016, -0.025);
  g.add(strapFront, strapBack);

  g.scale.setScalar(scale);
  return g;
}

/**
 * Helper to build a lively 3D cartoon eye (white sclera, dark iris/pupil, white glint).
 * Faces -Z in local space.
 */
function createCartoonEye(
  mats: MaterialLibrary,
  radius = 0.052,
): THREE.Group {
  const g = new THREE.Group();
  const sclera = new THREE.Mesh(new THREE.SphereGeometry(radius, 14, 12), mats.eyeWhite);
  sclera.scale.set(1.0, 1.12, 0.62);
  g.add(sclera);

  const pupil = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.56, 12, 10), mats.eyeDark);
  pupil.scale.set(1.0, 1.05, 0.52);
  pupil.position.set(0, -radius * 0.05, -radius * 0.45);
  g.add(pupil);

  const glint = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.19, 8, 8), mats.eyeWhite);
  glint.position.set(-radius * 0.22, radius * 0.22, -radius * 0.72);
  g.add(glint);

  return g;
}

/**
 * Built-in 3D Farhan matched strictly to Boy_in_Teal_Kurta_T-Pose_d9dc4e80.png:
 * crisp white diamond-crochet tupi, neat dark hair & sideburns, expressive sculpted
 * boy face, short-sleeve mottled teal kurta with mandarin collar, 3 buttons & side slits
 * (no scarf, no satchel), dark charcoal cuffed trousers, and two-strap sandals.
 * Forward facing is -Z in local rig space.
 */
export function createCourierRig(mats: MaterialLibrary): CourierRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const makeLeg = (xOffset: number): { leg: THREE.Group; shin: THREE.Group } => {
    const leg = new THREE.Group();
    leg.position.set(xOffset, 0.7, 0);

    const hipJoint = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 12), mats.trousersIndigo);
    leg.add(hipJoint);

    const thigh = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.092, 0.19, 8, 16),
      mats.trousersIndigo,
    );
    thigh.position.set(0, -0.16, 0);
    thigh.castShadow = true;
    leg.add(thigh);

    const shin = new THREE.Group();
    shin.position.set(0, -0.32, 0);
    leg.add(shin);

    const kneeJoint = new THREE.Mesh(new THREE.SphereGeometry(0.086, 14, 12), mats.trousersIndigo);
    shin.add(kneeJoint);

    const lowerPant = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.079, 0.165, 8, 16),
      mats.trousersIndigo,
    );
    lowerPant.position.set(0, -0.125, 0);
    lowerPant.castShadow = true;
    shin.add(lowerPant);

    // Neat rolled ankle cuff matching the T-pose trousers
    const cuff = new THREE.Mesh(
      new THREE.CylinderGeometry(0.086, 0.084, 0.052, 18),
      mats.trousersIndigo,
    );
    cuff.position.set(0, -0.23, 0);
    shin.add(cuff);

    const ankle = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.058, 8, 12), mats.skin);
    ankle.position.set(0, -0.285, 0);
    shin.add(ankle);

    const footGroup = createRoundedSandalFoot(mats.skin, mats.sandalSole, mats.sandalLeather, 1.0);
    footGroup.position.set(0, -0.34, 0);
    shin.add(footGroup);

    return { leg, shin };
  };

  const leftLegBuilt = makeLeg(-0.125);
  const rightLegBuilt = makeLeg(0.125);
  const legL = leftLegBuilt.leg;
  const shinL = leftLegBuilt.shin;
  const legR = rightLegBuilt.leg;
  const shinR = rightLegBuilt.shin;
  body.add(legL, legR);

  const torso = new THREE.Group();
  torso.position.set(0, 0.7, 0);
  body.add(torso);

  const pelvis = new THREE.Mesh(new THREE.SphereGeometry(0.205, 18, 14), mats.trousersIndigo);
  pelvis.scale.set(1.04, 0.56, 0.78);
  torso.add(pelvis);

  // Teal mottled cotton kurta upper body
  const kurtaUpper = new THREE.Mesh(
    new THREE.CylinderGeometry(0.194, 0.214, 0.44, 24),
    mats.kurtaSaffron,
  );
  kurtaUpper.position.set(0, 0.23, 0);
  kurtaUpper.scale.set(1.08, 1, 0.78);
  kurtaUpper.castShadow = true;
  torso.add(kurtaUpper);

  const shoulderBar = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.126, 0.285, 8, 16),
    mats.kurtaSaffron,
  );
  shoulderBar.rotation.z = Math.PI / 2;
  shoulderBar.scale.set(1.0, 1.0, 0.92);
  shoulderBar.position.set(0, 0.395, 0);
  shoulderBar.castShadow = true;
  torso.add(shoulderBar);

  // Front & back lower kurta flaps on hip pivots so side-slit tails flutter dynamically
  const frontFlapPivot = new THREE.Group();
  frontFlapPivot.position.set(0, 0.04, -0.008);
  const frontFlap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.214, 0.236, 0.29, 20, 1, false, Math.PI * 0.56, Math.PI * 0.88),
    mats.kurtaSaffron,
  );
  frontFlap.scale.set(1.08, 1, 0.78);
  frontFlap.position.set(0, -0.135, 0);
  frontFlap.castShadow = true;
  frontFlapPivot.add(frontFlap);
  torso.add(frontFlapPivot);

  const backFlapPivot = new THREE.Group();
  backFlapPivot.position.set(0, 0.04, 0.008);
  const backFlap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.214, 0.236, 0.29, 20, 1, false, -Math.PI * 0.44, Math.PI * 0.88),
    mats.kurtaSaffron,
  );
  backFlap.scale.set(1.08, 1, 0.78);
  backFlap.position.set(0, -0.135, 0);
  backFlap.castShadow = true;
  backFlapPivot.add(backFlap);
  torso.add(backFlapPivot);

  // Mandarin collar with stitched rim
  const mandarinCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.098, 0.116, 0.072, 20),
    mats.kurtaSaffron,
  );
  mandarinCollar.position.set(0, 0.485, 0);
  torso.add(mandarinCollar);

  const collarRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.098, 0.009, 8, 22),
    mats.kurtaSaffron,
  );
  collarRim.rotation.x = Math.PI / 2;
  collarRim.position.set(0, 0.518, 0);
  torso.add(collarRim);

  // Front placket strip with 3 small round grey buttons
  const placket = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.26, 0.02), mats.kurtaSaffron);
  placket.position.set(0, 0.345, -0.165);
  torso.add(placket);

  const buttonMat = mats.grateIron;
  for (const by of [0.425, 0.355, 0.285]) {
    const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.012, 12), buttonMat);
    btn.rotation.x = Math.PI / 2;
    btn.position.set(0, by, -0.176);
    torso.add(btn);

    const btnRim = new THREE.Mesh(new THREE.TorusGeometry(0.013, 0.003, 6, 12), mats.tasselMat);
    btnRim.position.set(0, by, -0.181);
    torso.add(btnRim);
  }

  const neck = new THREE.Mesh(new THREE.CapsuleGeometry(0.066, 0.08, 8, 14), mats.skin);
  neck.position.set(0, 0.52, 0);
  torso.add(neck);

  // Tucked rear-hip gamcha sash tails: keeps Farhan's front chest/collar 100% clean
  // matching the T-pose PNG while adding lively Subway Surfers cloth secondary motion from behind!
  const scarfL = new THREE.Group();
  scarfL.position.set(0.08, 0.06, 0.165);
  const gTailTop = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.2, 0.018), mats.scarfTeal);
  gTailTop.position.set(0, -0.095, 0);
  gTailTop.castShadow = true;
  scarfL.add(gTailTop);

  const scarfLMid = new THREE.Group();
  scarfLMid.position.set(0, -0.19, 0);
  const gTailTip = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.22, 0.015), mats.scarfTeal);
  gTailTip.position.set(0, -0.105, 0);
  scarfLMid.add(gTailTip);
  scarfL.add(scarfLMid);

  const scarfR = new THREE.Group();
  scarfR.position.set(0.145, 0.055, 0.145);
  const gSideTail = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.24, 0.016), mats.scarfTeal);
  gSideTail.position.set(0, -0.115, 0);
  scarfR.add(gSideTail);

  // Subtle knot nestled strictly at back-right waist
  const waistKnot = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 8), mats.scarfTeal);
  waistKnot.scale.set(1.2, 0.9, 0.8);
  waistKnot.position.set(0.11, 0.06, 0.16);
  torso.add(waistKnot, scarfL, scarfR);

  const satchelPivot = new THREE.Group();
  torso.add(satchelPivot);

  const makeArm = (side: -1 | 1): { arm: THREE.Group; forearm: THREE.Group } => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.258, 0.415, 0);

    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.086, 14, 12), mats.kurtaSaffron);
    arm.add(shoulder);

    // Short boxy kurta sleeve with crisp hem cuff
    const sleeve = new THREE.Mesh(
      new THREE.CylinderGeometry(0.075, 0.071, 0.165, 18),
      mats.kurtaSaffron,
    );
    sleeve.position.set(0, -0.078, 0);
    sleeve.castShadow = true;
    arm.add(sleeve);

    const sleeveHem = new THREE.Mesh(
      new THREE.TorusGeometry(0.07, 0.009, 8, 18),
      mats.kurtaSaffron,
    );
    sleeveHem.rotation.x = Math.PI / 2;
    sleeveHem.position.set(0, -0.158, 0);
    arm.add(sleeveHem);

    const upperArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.043, 0.09, 8, 14), mats.skin);
    upperArm.position.set(0, -0.17, 0);
    upperArm.castShadow = true;
    arm.add(upperArm);

    const forearm = new THREE.Group();
    forearm.position.set(0, -0.23, 0);
    arm.add(forearm);

    const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 10), mats.skin);
    forearm.add(elbow);

    const lowerArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.039, 0.155, 8, 14), mats.skin);
    lowerArm.position.set(0, -0.1, 0);
    lowerArm.castShadow = true;
    forearm.add(lowerArm);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.047, 12, 10), mats.skin);
    hand.scale.set(0.84, 1.16, 0.62);
    hand.position.set(0, -0.21, 0);
    forearm.add(hand);

    return { arm, forearm };
  };
  const leftArmBuilt = makeArm(-1);
  const rightArmBuilt = makeArm(1);
  const armL = leftArmBuilt.arm;
  const forearmL = leftArmBuilt.forearm;
  const armR = rightArmBuilt.arm;
  const forearmR = rightArmBuilt.forearm;
  torso.add(armL, armR);

  // Sculpted stylized 3D boy head matching Farhan's T-pose image
  const head = new THREE.Group();
  head.position.set(0, 0.548, 0);
  torso.add(head);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.242, 32, 24), mats.skin);
  skull.position.set(0, 0.22, 0);
  skull.scale.set(0.95, 1.07, 0.94);
  skull.castShadow = true;
  head.add(skull);

  // Subtle tapered chin for boyish oval face
  const chin = new THREE.Mesh(new THREE.SphereGeometry(0.11, 18, 14), mats.skin);
  chin.scale.set(1.06, 0.86, 0.9);
  chin.position.set(0, 0.068, -0.075);
  head.add(chin);

  // Rounded 3D ears with inner contour
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.056, 14, 12), mats.skin);
    ear.scale.set(0.42, 0.94, 0.72);
    ear.position.set(side * 0.23, 0.205, 0.015);
    ear.castShadow = true;
    head.add(ear);
  }

  // Dark neat cropped hair wrapping back, temples & sideburns
  const hairBack = new THREE.Mesh(
    new THREE.SphereGeometry(0.246, 26, 20, 0.0, Math.PI * 2, Math.PI * 0.22, Math.PI * 0.52),
    mats.hair,
  );
  hairBack.scale.set(0.97, 1.03, 0.96);
  hairBack.position.set(0, 0.228, 0.024);
  head.add(hairBack);

  for (const side of [-1, 1]) {
    const sideburn = new THREE.Mesh(new THREE.CapsuleGeometry(0.026, 0.09, 8, 12), mats.hair);
    sideburn.position.set(side * 0.208, 0.268, -0.052);
    sideburn.rotation.z = side * 0.07;
    head.add(sideburn);
  }

  // Subtle straight front hair peeking beneath the white crochet tupi rim
  const fringe = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.29, 8, 14), mats.hair);
  fringe.rotation.z = Math.PI / 2;
  fringe.position.set(0, 0.342, -0.184);
  fringe.scale.set(1.0, 1.0, 0.65);
  head.add(fringe);

  // Crisp high-res white embroidered diamond-lattice crochet tupi cap
  const tupiBand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.235, 0.244, 0.128, 32),
    mats.tupiMat,
  );
  tupiBand.scale.set(0.97, 1, 0.97);
  tupiBand.position.set(0, 0.382, 0.008);
  tupiBand.rotation.x = -0.08;
  tupiBand.castShadow = true;
  head.add(tupiBand);

  const tupiDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.235, 32, 18, 0, Math.PI * 2, 0, Math.PI * 0.5),
    mats.tupiMat,
  );
  tupiDome.scale.set(0.97, 0.49, 0.97);
  tupiDome.position.set(0, 0.436, 0.008);
  tupiDome.rotation.x = -0.08;
  tupiDome.castShadow = true;
  head.add(tupiDome);

  // Crisp expressive 3D eyes with subtle upper lash line
  const eyeL = createCartoonEye(mats, 0.048);
  eyeL.position.set(-0.078, 0.228, -0.212);
  const eyeR = createCartoonEye(mats, 0.048);
  eyeR.position.set(0.078, 0.228, -0.212);
  head.add(eyeL, eyeR);

  for (const side of [-1, 1]) {
    const lash = new THREE.Mesh(new THREE.CapsuleGeometry(0.007, 0.056, 6, 8), mats.hair);
    lash.rotation.z = Math.PI / 2 - side * 0.08;
    lash.position.set(side * 0.078, 0.268, -0.225);
    head.add(lash);
  }

  // Thick straight-ish dark eyebrows matching Farhan's expressive PNG look
  const browL = new THREE.Mesh(new THREE.CapsuleGeometry(0.013, 0.074, 8, 10), mats.hair);
  browL.rotation.z = Math.PI / 2 - 0.06;
  browL.position.set(-0.08, 0.298, -0.216);
  const browR = new THREE.Mesh(new THREE.CapsuleGeometry(0.013, 0.074, 8, 10), mats.hair);
  browR.rotation.z = Math.PI / 2 + 0.06;
  browR.position.set(0.08, 0.298, -0.216);
  head.add(browL, browR);

  // Sculpted natural nose
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.025, 14, 12), mats.skin);
  nose.scale.set(1.02, 0.92, 1.18);
  nose.position.set(0, 0.174, -0.238);
  head.add(nose);

  for (const side of [-1, 1]) {
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), mats.cheekRosy);
    cheek.scale.set(1.12, 0.58, 0.25);
    cheek.position.set(side * 0.125, 0.155, -0.2);
    head.add(cheek);
  }

  // Subtle calm-cheeky closed mouth + surprised open mouth
  const mouthSmile = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.0085, 0.062, 6, 10),
    mats.mouthDark,
  );
  mouthSmile.rotation.z = Math.PI / 2 - 0.06;
  mouthSmile.position.set(0, 0.112, -0.218);
  mouthSmile.visible = true;
  head.add(mouthSmile);

  const mouthOpen = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 10), mats.mouthInner);
  mouthOpen.scale.set(0.9, 1.18, 0.35);
  mouthOpen.position.set(0, 0.106, -0.218);
  mouthOpen.visible = false;
  head.add(mouthOpen);

  // Active Umbrella Glide prop
  const umbrella = new THREE.Group();
  umbrella.position.set(0, 1.45, 0);
  umbrella.visible = false;
  const umbPole = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.028, 1.0, 8), mats.bamboo);
  umbPole.position.set(0, 0.25, 0);
  const umbCanopy = new THREE.Mesh(
    new THREE.ConeGeometry(1.18, 0.36, 12, 1, true),
    mats.umbrellaFabric,
  );
  umbCanopy.position.set(0, 0.78, 0);
  const umbFinial = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), mats.brass);
  umbFinial.position.set(0, 0.99, 0);
  umbrella.add(umbPole, umbCanopy, umbFinial);
  body.add(umbrella);

  // Active Magnet Aura
  const magnetAura = new THREE.Group();
  magnetAura.position.set(0, 0.9, 0);
  magnetAura.visible = false;
  const magRing1 = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.032, 6, 28), mats.magnetAura);
  magRing1.rotation.x = Math.PI / 2;
  const magRing2 = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.024, 6, 24), mats.magnetAura);
  magRing2.rotation.x = Math.PI / 2 + 0.45;
  magnetAura.add(magRing1, magRing2);
  body.add(magnetAura);

  // Active Cushion Shield Aura (embroidered throw cushions orbiting Farhan!)
  const shieldAura = new THREE.Group();
  shieldAura.position.set(0, 0.92, 0);
  shieldAura.visible = false;
  const shShell = new THREE.Mesh(new THREE.IcosahedronGeometry(0.92, 1), mats.shieldAura);
  shShell.scale.set(0.96, 1.05, 0.96);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.46, 0.16), mats.cushionFabric);
    cushion.position.set(Math.cos(a) * 0.92, 0, Math.sin(a) * 0.92);
    cushion.lookAt(0, 0, 0);
    const trim = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.08), mats.sofaCushionAlt);
    cushion.add(trim);
    shieldAura.add(cushion);
  }
  shieldAura.add(shShell);
  body.add(shieldAura);

  // Active Pickle Speed Boost Aura (tangy orange speed rings!)
  const pickleAura = new THREE.Group();
  pickleAura.position.set(0, 0.85, 0);
  pickleAura.visible = false;
  const pRing1 = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.042, 6, 24), mats.pickleAura);
  pRing1.rotation.x = Math.PI / 2;
  const pRing2 = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.036, 6, 20), mats.bulbGlowWarm);
  pRing2.rotation.x = Math.PI / 2 - 0.35;
  pRing2.position.y = 0.25;
  pickleAura.add(pRing1, pRing2);
  body.add(pickleAura);

  const shadowMat = mats.contactShadow.clone();
  mats.materials.push(shadowMat);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.38, 1.38), shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.set(0, 0.03, 0);
  shadow.renderOrder = 1;

  return {
    root,
    body,
    torso,
    head,
    frontFlapPivot,
    backFlapPivot,
    browL,
    browR,
    mouthSmile,
    mouthOpen,
    eyeL,
    eyeR,
    armL,
    armR,
    forearmL,
    forearmR,
    legL,
    legR,
    shinL,
    shinR,
    satchelPivot,
    scarfL,
    scarfLMid,
    scarfR,
    umbrella,
    magnetAura,
    shieldAura,
    pickleAura,
    shadow,
    shadowMat,
  };
}

/**
 * Modest Muslim Bangladeshi Ammu matched strictly to Colorful_Teal_Kurta_Character_in_T-Pose_d7cd7a82.png:
 * - Teal floral embroidered kameez with ornate vertical chest placket, wide gold rosette bottom hem
 *   border, side slits peeking yellow trousers, and modest full sleeves with matching gold floral cuffs
 * - Mustard-yellow straight ankle-length cotton trousers with neat cuffs & dark brown two-strap sandals
 * - Modest deep maroon silk hijab with warm ivory undercap, subtle gold zari border framing her face
 *   and chest drape, tiny gold hijab pin, and flowing 3-segment tail that sways as she runs
 * - Expressive scolding 3D face (no forehead bindi dot) and raised brown chappal prop preserved!
 */
export function createAmmuRig(mats: MaterialLibrary): AmmuRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  // Mustard-yellow straight tapered cotton trousers matching the T-pose image
  const makeLeg = (xOff: number): THREE.Group => {
    const leg = new THREE.Group();
    leg.position.set(xOff, 0.84, 0);

    const hip = new THREE.Mesh(new THREE.SphereGeometry(0.104, 14, 12), mats.ammuTrousers);
    leg.add(hip);

    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.098, 0.28, 8, 16), mats.ammuTrousers);
    thigh.position.set(0, -0.2, 0);
    thigh.castShadow = true;
    leg.add(thigh);

    const knee = new THREE.Mesh(new THREE.SphereGeometry(0.092, 12, 10), mats.ammuTrousers);
    knee.position.set(0, -0.39, 0);
    leg.add(knee);

    // Tapered yellow trouser leg ending in a crisp stitched cuff at the ankle
    const calf = new THREE.Mesh(
      new THREE.CylinderGeometry(0.092, 0.082, 0.38, 18),
      mats.ammuTrousers,
    );
    calf.position.set(0, -0.56, 0);
    calf.castShadow = true;
    leg.add(calf);

    const hemCuff = new THREE.Mesh(
      new THREE.CylinderGeometry(0.088, 0.086, 0.056, 18),
      mats.ammuTrousers,
    );
    hemCuff.position.set(0, -0.73, 0);
    leg.add(hemCuff);

    const ankle = new THREE.Mesh(new THREE.CapsuleGeometry(0.054, 0.052, 8, 12), mats.ammuSkin);
    ankle.position.set(0, -0.768, 0);
    leg.add(ankle);

    // Dark brown two-strap leather sandal matching the T-pose image
    const foot = createRoundedSandalFoot(
      mats.ammuSkin,
      mats.chappalSole,
      mats.chappalStrap,
      1.05,
    );
    foot.position.set(0, -0.802, 0);
    leg.add(foot);

    return leg;
  };
  const legL = makeLeg(-0.145);
  const legR = makeLeg(0.145);
  body.add(legL, legR);

  // Teal floral embroidered kameez lower panels with side slits peeking yellow trousers
  const skirt = new THREE.Group();
  skirt.position.set(0, 0.65, 0);
  body.add(skirt);

  const skirtFront = new THREE.Mesh(
    new THREE.CylinderGeometry(0.214, 0.348, 0.62, 24, 1, false, Math.PI * 0.56, Math.PI * 0.88),
    mats.sareeBody,
  );
  skirtFront.scale.set(1.07, 1, 0.78);
  skirtFront.position.set(0, 0, -0.008);
  skirtFront.castShadow = true;
  skirt.add(skirtFront);

  const skirtBack = new THREE.Mesh(
    new THREE.CylinderGeometry(0.214, 0.348, 0.62, 24, 1, false, -Math.PI * 0.44, Math.PI * 0.88),
    mats.sareeBody,
  );
  skirtBack.scale.set(1.07, 1, 0.78);
  skirtBack.position.set(0, 0, 0.008);
  skirtBack.castShadow = true;
  skirt.add(skirtBack);

  const torso = new THREE.Group();
  torso.position.set(0, 0.96, 0);
  body.add(torso);

  // Tailored teal floral kameez bodice matching the T-pose proportions
  const bodice = new THREE.Mesh(
    new THREE.CylinderGeometry(0.212, 0.216, 0.47, 24),
    mats.ammuBodice,
  );
  bodice.position.set(0, 0.23, 0);
  bodice.scale.set(1.08, 1, 0.78);
  bodice.castShadow = true;
  torso.add(bodice);

  const shoulderBridge = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.114, 0.292, 8, 16),
    mats.ammuBodice,
  );
  shoulderBridge.rotation.z = Math.PI / 2;
  shoulderBridge.scale.set(1.0, 1.0, 0.88);
  shoulderBridge.position.set(0, 0.405, 0);
  shoulderBridge.castShadow = true;
  torso.add(shoulderBridge);

  // Ornate vertical gold-and-teal embroidered chest placket from the T-pose PNG
  const frontPlacket = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.3, 0.018), mats.ammuPlacket);
  frontPlacket.position.set(0, 0.245, -0.172);
  torso.add(frontPlacket);

  // Soft modest maroon silk hijab neck & upper-chest wrap (leaves lower embroidered placket visible!)
  const hijabNeck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.118, 0.162, 0.17, 22),
    mats.hijabFabric,
  );
  hijabNeck.scale.set(1.06, 1, 1.02);
  hijabNeck.position.set(0, 0.5, 0.008);
  hijabNeck.castShadow = true;
  torso.add(hijabNeck);

  const hijabChestDrape = new THREE.Mesh(
    new THREE.SphereGeometry(0.236, 24, 16, 0, Math.PI * 2, Math.PI * 0.12, Math.PI * 0.48),
    mats.hijabFabric,
  );
  hijabChestDrape.scale.set(1.12, 0.62, 0.88);
  hijabChestDrape.position.set(0, 0.465, -0.02);
  hijabChestDrape.castShadow = true;
  torso.add(hijabChestDrape);

  // Subtle gold zari trim arching cleanly along the edge of the maroon hijab chest drape
  const chestGoldTrim = new THREE.Mesh(
    new THREE.TorusGeometry(0.212, 0.008, 8, 28, Math.PI),
    mats.marigold,
  );
  chestGoldTrim.rotation.x = Math.PI / 2 + 0.34;
  chestGoldTrim.rotation.z = Math.PI;
  chestGoldTrim.scale.set(1.08, 0.82, 1.0);
  chestGoldTrim.position.set(0, 0.348, -0.052);
  torso.add(chestGoldTrim);

  // Tiny tasteful gold hijab pin accent near left collarbone
  const hijabPin = new THREE.Mesh(new THREE.SphereGeometry(0.013, 10, 8), mats.marigold);
  hijabPin.position.set(-0.088, 0.435, -0.184);
  torso.add(hijabPin);

  // Flowing 3-segment matching maroon-and-gold hijab tail swaying behind her during runs!
  const palluTail = new THREE.Group();
  palluTail.position.set(-0.1, 0.45, 0.195);
  const pSeg1Mesh = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.27, 0.024), mats.sareePallu);
  pSeg1Mesh.position.set(0, -0.135, 0);
  pSeg1Mesh.castShadow = true;
  palluTail.add(pSeg1Mesh);

  const palluSeg2 = new THREE.Group();
  palluSeg2.position.set(0, -0.26, 0);
  const pSeg2Mesh = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.27, 0.02), mats.sareePallu);
  pSeg2Mesh.position.set(0, -0.135, 0);
  pSeg2Mesh.castShadow = true;
  palluSeg2.add(pSeg2Mesh);
  palluTail.add(palluSeg2);

  const palluSeg3 = new THREE.Group();
  palluSeg3.position.set(0, -0.26, 0);
  const pSeg3Mesh = new THREE.Mesh(new THREE.BoxGeometry(0.31, 0.25, 0.016), mats.sareePallu);
  pSeg3Mesh.position.set(0, -0.125, 0);
  palluSeg3.add(pSeg3Mesh);
  const tailBorder = new THREE.Mesh(new THREE.BoxGeometry(0.316, 0.032, 0.02), mats.marigold);
  tailBorder.position.set(0, -0.236, 0);
  palluSeg3.add(tailBorder);
  palluSeg2.add(palluSeg3);
  torso.add(palluTail);

  // Modest full-length teal floral sleeves ending in the ornate embroidered gold rosette cuff band
  const makeArm = (side: -1 | 1): { arm: THREE.Group; forearm: THREE.Group } => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.262, 0.425, 0);

    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.082, 14, 12), mats.ammuBodice);
    arm.add(shoulder);

    const upperSleeve = new THREE.Mesh(
      new THREE.CylinderGeometry(0.075, 0.068, 0.25, 18),
      mats.ammuBodice,
    );
    upperSleeve.position.set(0, -0.125, 0);
    upperSleeve.castShadow = true;
    arm.add(upperSleeve);

    const forearm = new THREE.Group();
    forearm.position.set(0, -0.25, 0);
    arm.add(forearm);

    const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.065, 12, 10), mats.ammuBodice);
    forearm.add(elbow);

    const lowerSleeve = new THREE.Mesh(
      new THREE.CylinderGeometry(0.065, 0.052, 0.23, 18),
      mats.ammuSleeve,
    );
    lowerSleeve.position.set(0, -0.115, 0);
    lowerSleeve.castShadow = true;
    forearm.add(lowerSleeve);

    // Crisp gold zari cuff piping at wrist
    const cuffGold = new THREE.Mesh(
      new THREE.TorusGeometry(0.052, 0.008, 8, 18),
      mats.marigold,
    );
    cuffGold.rotation.x = Math.PI / 2;
    cuffGold.position.set(0, -0.226, 0);
    forearm.add(cuffGold);

    // Subtle single tasteful gold wrist bangle
    const bangleGold = new THREE.Mesh(
      new THREE.TorusGeometry(0.044, 0.0055, 8, 16),
      mats.marigold,
    );
    bangleGold.rotation.x = Math.PI / 2;
    bangleGold.position.set(0, -0.244, 0);
    forearm.add(bangleGold);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.049, 12, 10), mats.ammuSkin);
    hand.scale.set(0.84, 1.15, 0.64);
    hand.position.set(0, -0.275, 0);
    forearm.add(hand);

    return { arm, forearm };
  };
  const leftBuilt = makeArm(-1);
  const rightBuilt = makeArm(1);
  const armL = leftBuilt.arm;
  const forearmL = leftBuilt.forearm;
  const armR = rightBuilt.arm;
  const forearmR = rightBuilt.forearm;
  torso.add(armL, armR);

  // Iconic comedic raised brown leather chappal in Ammu's right hand
  const sandalProp = new THREE.Group();
  sandalProp.position.set(0, -0.34, -0.05);
  const chSole = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.088, 0.26, 6, 12),
    mats.chappalSole,
  );
  chSole.rotation.x = Math.PI / 2;
  chSole.scale.set(1.0, 1.0, 0.28);
  chSole.castShadow = true;
  const chStrap1 = new THREE.Mesh(
    new THREE.TorusGeometry(0.075, 0.015, 8, 14, Math.PI),
    mats.chappalStrap,
  );
  chStrap1.position.set(0, 0.015, -0.06);
  chStrap1.scale.set(1.08, 0.65, 1.0);
  const chStrap2 = new THREE.Mesh(
    new THREE.TorusGeometry(0.075, 0.015, 8, 14, Math.PI),
    mats.chappalStrap,
  );
  chStrap2.position.set(0, 0.015, 0.03);
  chStrap2.scale.set(1.08, 0.65, 1.0);
  sandalProp.add(chSole, chStrap1, chStrap2);
  sandalProp.rotation.x = Math.PI * 0.42;
  forearmR.add(sandalProp);

  // Expressive 3D head framed neatly by a cream undercap + matching maroon silk hijab
  const head = new THREE.Group();
  head.position.set(0, 0.562, 0);
  torso.add(head);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.214, 30, 22), mats.ammuSkin);
  skull.position.set(0, 0.22, -0.01);
  skull.scale.set(0.92, 1.07, 0.94);
  skull.castShadow = true;
  head.add(skull);

  // Soft cream inner undercap peeking slightly at the forehead hairline (open toward -Z face!)
  const underCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.226, 26, 18, 0, Math.PI * 2, 0, Math.PI * 0.70),
    mats.sareeBlouse,
  );
  // +PI/2 tilts the closed cap pole to +Z (back of head) so the open face arch faces -Z cleanly
  underCap.rotation.x = Math.PI / 2;
  underCap.scale.set(0.96, 1.0, 1.08);
  underCap.position.set(0, 0.232, 0.014);
  head.add(underCap);

  // Outer neat maroon hijab dome covering crown, hair, back of head & ears — open cleanly toward -Z!
  const hijabDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.246, 32, 22, 0, Math.PI * 2, 0, Math.PI * 0.72),
    mats.hijabFabric,
  );
  hijabDome.rotation.x = Math.PI / 2;
  hijabDome.scale.set(0.98, 1.04, 1.08);
  hijabDome.position.set(0, 0.224, 0.036);
  hijabDome.castShadow = true;
  head.add(hijabDome);

  // Clean soft hijab side wraps covering ears & framing jawline (well behind cheeks & mouth)
  for (const side of [-1, 1]) {
    const sideWrap = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.062, 0.165, 10, 14),
      mats.hijabFabric,
    );
    sideWrap.scale.set(0.76, 1.0, 1.05);
    sideWrap.position.set(side * 0.178, 0.175, 0.0);
    sideWrap.rotation.z = side * -0.18;
    sideWrap.rotation.x = 0.08;
    sideWrap.castShadow = true;
    head.add(sideWrap);
  }

  // Horizontal neck/under-chin tuck joining smoothly to torso hijabNeck (strictly below chin!)
  const chinWrap = new THREE.Mesh(
    new THREE.TorusGeometry(0.128, 0.046, 10, 24),
    mats.hijabFabric,
  );
  chinWrap.rotation.x = Math.PI / 2;
  chinWrap.position.set(0, 0.018, 0.01);
  head.add(chinWrap);

  // Delicate subtle gold zari border tracing the open front hijab arch above the forehead
  const hijabRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.194, 0.009, 8, 32, Math.PI * 1.18),
    mats.marigold,
  );
  hijabRim.rotation.z = -Math.PI * 0.09;
  hijabRim.scale.set(0.98, 1.07, 0.72);
  hijabRim.position.set(0, 0.224, -0.124);
  head.add(hijabRim);

  // Modest soft cloth-covered hijab volume at back of head + articulated subtle back drape
  const ponytailPivot = new THREE.Group();
  ponytailPivot.position.set(0, 0.185, 0.22);
  const bunVolume = new THREE.Mesh(new THREE.SphereGeometry(0.125, 18, 14), mats.hijabFabric);
  bunVolume.scale.set(1.06, 0.94, 0.78);
  bunVolume.position.set(0, 0.02, 0.02);
  bunVolume.castShadow = true;
  const backFold = new THREE.Mesh(new THREE.CapsuleGeometry(0.115, 0.1, 8, 14), mats.hijabFabric);
  backFold.scale.set(1.22, 1.0, 0.65);
  backFold.position.set(0, -0.08, 0.03);
  backFold.rotation.x = -0.18;
  ponytailPivot.add(bunVolume, backFold);
  head.add(ponytailPivot);

  // Expressive warm cartoon eyes with upper lash arch (no forehead bindi!)
  const eyeL = createCartoonEye(mats, 0.045);
  eyeL.position.set(-0.072, 0.228, -0.198);
  const eyeR = createCartoonEye(mats, 0.045);
  eyeR.position.set(0.072, 0.228, -0.198);
  head.add(eyeL, eyeR);

  for (const side of [-1, 1]) {
    const lash = new THREE.Mesh(new THREE.CapsuleGeometry(0.007, 0.056, 6, 8), mats.hair);
    lash.rotation.z = Math.PI / 2 - side * 0.12;
    lash.position.set(side * 0.072, 0.265, -0.21);
    head.add(lash);
  }

  // Expressive furrowed eyebrows (comically annoyed mom!)
  const browL = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.07, 8, 10), mats.hair);
  browL.rotation.z = Math.PI / 2 + 0.32;
  browL.position.set(-0.074, 0.288, -0.206);
  const browR = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.07, 8, 10), mats.hair);
  browR.rotation.z = Math.PI / 2 - 0.32;
  browR.position.set(0.074, 0.288, -0.206);
  head.add(browL, browR);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.023, 12, 10), mats.ammuSkin);
  nose.scale.set(0.95, 0.85, 1.16);
  nose.position.set(0, 0.178, -0.222);
  head.add(nose);

  for (const side of [-1, 1]) {
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 8), mats.cheekRosy);
    cheek.scale.set(1.12, 0.62, 0.26);
    cheek.position.set(side * 0.112, 0.16, -0.19);
    head.add(cheek);
  }

  const mouthScold = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 10), mats.mouthInner);
  mouthScold.scale.set(1.12, 0.88, 0.38);
  mouthScold.position.set(0, 0.112, -0.202);
  head.add(mouthScold);

  const shadowMat = mats.contactShadow.clone();
  mats.materials.push(shadowMat);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.48, 1.48), shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.set(0, 0.03, 0);
  shadow.renderOrder = 1;

  return {
    root,
    body,
    torso,
    head,
    ponytailPivot,
    browL,
    browR,
    mouthScold,
    armL,
    armR,
    forearmL,
    forearmR,
    legL,
    legR,
    palluTail,
    palluSeg2,
    palluSeg3,
    sandalProp,
    shadow,
    shadowMat,
  };
}

// ---------- INDOOR OBSTACLES ----------

export function createObstacleMesh(kind: ObstacleKind, mats: MaterialLibrary): THREE.Group {
  if (kind === 'sofa') return createSofa(mats);
  if (kind === 'table') return createCoffeeTable(mats);
  if (kind === 'clothesline') return createClothesline(mats);
  if (kind === 'curtain') return createHangingCurtain(mats);
  if (kind === 'almirah') return createAlmirah(mats);
  if (kind === 'cooking_pot') return createCookingPots(mats);
  if (kind === 'chicken') return createChickenObstacle(mats);
  return createFridge(mats);
}

/** Jump obstacle (~0.88m tall): Clustered Bangladeshi cooking pots (hari/patil) */
function createCookingPots(mats: MaterialLibrary): THREE.Group {
  const g = new THREE.Group();

  // Large clay/terracotta cooking hari in center
  const bigPot = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 12), mats.potClay);
  bigPot.scale.set(1.12, 0.85, 1.05);
  bigPot.position.set(-0.22, 0.34, 0);
  bigPot.castShadow = true;
  bigPot.receiveShadow = true;
  const bigRim = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.045, 8, 18), mats.potClay);
  bigRim.rotation.x = Math.PI / 2;
  bigRim.position.set(-0.22, 0.64, 0);
  const bigLid = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.36, 0.08, 16), mats.potSteel);
  bigLid.position.set(-0.22, 0.7, 0);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), mats.brass);
  knob.position.set(-0.22, 0.78, 0);
  g.add(bigPot, bigRim, bigLid, knob);

  // Shiny steel patil next to it
  const steelPot = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.28, 0.56, 16), mats.potSteel);
  steelPot.position.set(0.48, 0.28, 0.08);
  steelPot.castShadow = true;
  const steelRim = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.036, 8, 18), mats.potSteel);
  steelRim.rotation.x = Math.PI / 2;
  steelRim.position.set(0.48, 0.56, 0.08);
  g.add(steelPot, steelRim);

  // Small brass bowl in front for visual clarity
  const brassBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.14, 0.24, 12), mats.brass);
  brassBowl.position.set(0.14, 0.12, 0.42);
  brassBowl.castShadow = true;
  g.add(brassBowl);

  const sh = new THREE.Mesh(new THREE.PlaneGeometry(1.92, 1.38), mats.contactShadow);
  sh.rotation.x = -Math.PI / 2;
  sh.position.y = 0.022;
  sh.renderOrder = 1;
  g.add(sh);
  return g;
}

/** Jump obstacle (~0.84m tall): Cute animated village courtyard chicken */
function createChickenObstacle(mats: MaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  const bodyRoot = new THREE.Group();
  bodyRoot.name = 'chickenBody';
  g.add(bodyRoot);

  // Plump white cartoon hen body
  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.34, 14, 12), mats.chickenWhite);
  torso.scale.set(1.08, 0.92, 1.25);
  torso.position.set(0, 0.42, 0);
  torso.castShadow = true;
  bodyRoot.add(torso);

  // Tail tuft
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.34, 7), mats.chickenWhite);
  tail.position.set(0, 0.58, -0.36);
  tail.rotation.x = -0.65;
  tail.castShadow = true;
  bodyRoot.add(tail);

  // Head & expressive beak + red comb facing player (+Z)
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.21, 14, 12), mats.chickenWhite);
  head.position.set(0, 0.72, 0.26);
  head.castShadow = true;
  bodyRoot.add(head);

  const comb = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 8), mats.chickenComb);
  comb.scale.set(0.55, 1.15, 1.45);
  comb.position.set(0, 0.92, 0.25);
  bodyRoot.add(comb);

  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.17, 6), mats.chickenBeak);
  beak.rotation.x = Math.PI / 2;
  beak.position.set(0, 0.7, 0.49);
  bodyRoot.add(beak);

  const wattle = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), mats.chickenComb);
  wattle.position.set(0, 0.62, 0.43);
  bodyRoot.add(wattle);

  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), mats.eyeDark);
    eye.position.set(side * 0.12, 0.75, 0.4);
    bodyRoot.add(eye);

    const wing = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), mats.chickenWhite);
    wing.scale.set(0.45, 0.85, 1.25);
    wing.position.set(side * 0.36, 0.44, -0.02);
    wing.name = side < 0 ? 'wingL' : 'wingR';
    bodyRoot.add(wing);

    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.24, 6), mats.chickenBeak);
    leg.position.set(side * 0.14, 0.12, 0.02);
    g.add(leg);
  }

  // Ground shadow
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(1.38, 1.38), mats.contactShadow);
  sh.rotation.x = -Math.PI / 2;
  sh.position.y = 0.022;
  sh.renderOrder = 1;
  g.add(sh);

  g.userData.chickenBody = bodyRoot;
  return g;
}

/** Cartoon spinning sandal projectile thrown by Ammu */
export function createFlyingSandalMesh(mats: MaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  const sole = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.56, 6, 12), mats.chappalSole);
  sole.rotation.x = Math.PI / 2;
  sole.scale.set(1.0, 1.0, 0.32);
  sole.castShadow = true;
  const trim = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.032, 6, 18), mats.sofaCushionAlt);
  trim.rotation.x = Math.PI / 2;
  trim.scale.set(0.75, 1.48, 0.5);
  const strap1 = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.032, 8, 14, Math.PI), mats.chappalStrap);
  strap1.position.set(0, 0.04, -0.14);
  strap1.scale.set(1.05, 0.72, 1.0);
  const strap2 = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.032, 8, 14, Math.PI), mats.chappalStrap);
  strap2.position.set(0, 0.04, 0.08);
  strap2.scale.set(1.05, 0.72, 1.0);
  g.add(sole, trim, strap1, strap2);
  return g;
}

/** Bold glowing lane warning strip displayed 1 second before Ammu throws her sandal */
export function createSandalWarningMesh(mats: MaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  const strip = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 14.0), mats.sandalWarningMat);
  strip.rotation.x = -Math.PI / 2;
  strip.position.set(0, 0.042, -5.0);
  strip.renderOrder = 3;
  g.add(strip);

  const ring = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.85, 22), mats.sandalWarningMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(0, 0.05, 0);
  ring.renderOrder = 4;
  g.add(ring);

  return g;
}

/** Jump obstacle (~0.92m tall): Cozy Bangladeshi living room sofa with bright cushions */
function createSofa(mats: MaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  // Carved teak feet
  for (const fx of [-0.78, 0.78]) {
    for (const fz of [-0.34, 0.34]) {
      const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.042, 0.14, 7), mats.woodDarkBeam);
      foot.position.set(fx, 0.07, fz);
      g.add(foot);
    }
  }
  // Wooden base frame
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.18, 0.92), mats.woodTeak);
  base.position.set(0, 0.22, 0);
  base.castShadow = true;
  base.receiveShadow = true;
  g.add(base);

  // Velvet seat cushion
  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.24, 0.86), mats.sofaFabric);
  seat.position.set(0, 0.42, 0.02);
  seat.castShadow = true;
  g.add(seat);

  // Low backrest (kept <= 0.92m so jumping clears comfortably!)
  const back = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.38, 0.22), mats.sofaFabric);
  back.position.set(0, 0.72, -0.32);
  back.castShadow = true;
  g.add(back);

  // Side armrests
  for (const sx of [-0.84, 0.84]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.38, 0.86), mats.sofaFabric);
    arm.position.set(sx, 0.56, 0);
    arm.castShadow = true;
    g.add(arm);
  }

  // Cheerful orange & gold throw cushions
  const c1 = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.32, 0.14), mats.sofaCushion);
  c1.position.set(-0.46, 0.68, -0.14);
  c1.rotation.set(-0.22, 0.12, -0.08);
  const c2 = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.32, 0.14), mats.sofaCushionAlt);
  c2.position.set(0.46, 0.68, -0.14);
  c2.rotation.set(-0.22, -0.12, 0.08);
  g.add(c1, c2);

  const sh = new THREE.Mesh(new THREE.PlaneGeometry(2.35, 1.42), mats.contactShadow);
  sh.rotation.x = -Math.PI / 2;
  sh.position.y = 0.022;
  sh.renderOrder = 1;
  g.add(sh);
  return g;
}

/** Jump obstacle (~0.88m tall): Wooden tea table with cloth runner & brass teapot */
function createCoffeeTable(mats: MaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  for (const fx of [-0.72, 0.72]) {
    for (const fz of [-0.36, 0.36]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.64, 0.09), mats.woodDarkBeam);
      leg.position.set(fx, 0.32, fz);
      leg.castShadow = true;
      g.add(leg);
    }
  }
  const top = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.08, 0.96), mats.woodTeak);
  top.position.set(0, 0.66, 0);
  top.castShadow = true;
  top.receiveShadow = true;
  g.add(top);

  // Patterned cloth draping over center
  const cloth = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.02, 1.02), mats.tableClothMat);
  cloth.position.set(0, 0.71, 0);
  g.add(cloth);
  for (const zOff of [-0.51, 0.51]) {
    const flap = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.24, 0.02), mats.tableClothMat);
    flap.position.set(0, 0.59, zOff);
    g.add(flap);
  }

  // Brass teapot & pair of ceramic tea cups on top (gives nice flour/feather hit vibes!)
  const pot = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), mats.brass);
  pot.scale.set(1.05, 0.85, 1.05);
  pot.position.set(-0.22, 0.81, 0);
  pot.castShadow = true;
  const lid = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), mats.brass);
  lid.position.set(-0.22, 0.93, 0);
  const cup1 = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.045, 0.09, 8), mats.ceramicWhite);
  cup1.position.set(0.16, 0.76, 0.08);
  const cup2 = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.045, 0.09, 8), mats.ceramicWhite);
  cup2.position.set(0.32, 0.76, -0.06);
  g.add(pot, lid, cup1, cup2);

  const sh = new THREE.Mesh(new THREE.PlaneGeometry(2.22, 1.42), mats.contactShadow);
  sh.rotation.x = -Math.PI / 2;
  sh.position.y = 0.022;
  sh.renderOrder = 1;
  g.add(sh);
  return g;
}

/** Slide obstacle (bottom clears cleanly at y = 1.18m!): Indoor bamboo clothesline with shirts/gamcha */
function createClothesline(mats: MaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  const halfSpan = 1.12;
  const topY = 2.68;

  for (const x of [-halfSpan, halfSpan]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.068, topY, 8), mats.bamboo);
    pole.position.set(x, topY / 2, 0);
    pole.castShadow = true;
    g.add(pole);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.12, 8), mats.terracotta);
    base.position.set(x, 0.06, 0);
    g.add(base);
  }

  const line = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, halfSpan * 2, 6), mats.rope);
  line.rotation.z = Math.PI / 2;
  line.position.set(0, 2.38, 0);
  g.add(line);

  // Hanging colorful clothes — lowest edge stays at y >= 1.22m so slide goes safely underneath!
  const specs = [
    { x: -0.68, w: 0.48, h: 1.04, mat: mats.clothesMats[0] },
    { x: -0.14, w: 0.52, h: 1.12, mat: mats.clothesMats[1] },
    { x: 0.44, w: 0.46, h: 1.06, mat: mats.clothesMats[2] },
    { x: 0.85, w: 0.3, h: 0.92, mat: mats.scarfTeal },
  ];
  for (const s of specs) {
    const garment = new THREE.Mesh(new THREE.BoxGeometry(s.w, s.h, 0.055), s.mat);
    garment.position.set(s.x, 2.38 - s.h / 2, 0);
    garment.castShadow = true;
    g.add(garment);
    // Wooden clothespin accents
    const pin = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.09, 0.08), mats.woodTeak);
    pin.position.set(s.x - s.w * 0.25, 2.39, 0);
    g.add(pin);
  }

  // Grounded contact shadow beneath the overhead clothesline so slide depth reads cleanly
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(2.55, 0.92), mats.contactShadow);
  sh.rotation.x = -Math.PI / 2;
  sh.position.y = 0.022;
  sh.renderOrder = 1;
  g.add(sh);

  return g;
}

/** Slide obstacle (bottom at y = 1.18m!): Draped floral doorway curtain on a brass rod */
function createHangingCurtain(mats: MaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  const halfSpan = 1.12;
  const topY = 2.95;

  for (const x of [-halfSpan, halfSpan]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.068, topY, 8), mats.woodDarkBeam);
    pole.position.set(x, topY / 2, 0);
    pole.castShadow = true;
    g.add(pole);
  }

  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, halfSpan * 2 + 0.38, 8), mats.brass);
  rod.rotation.z = Math.PI / 2;
  rod.position.set(0, topY - 0.14, 0);
  rod.castShadow = true;
  g.add(rod);

  for (const endX of [-halfSpan - 0.2, halfSpan + 0.2]) {
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), mats.brass);
    finial.position.set(endX, topY - 0.14, 0);
    g.add(finial);
  }

  // Pleated fabric panels spanning across the lane from y = 2.81 down to y = 1.22
  const panelH = 1.56;
  const mat = Math.random() < 0.5 ? mats.curtainMat : mats.curtainMatAlt;
  for (let i = -2; i <= 2; i++) {
    const pleat = new THREE.Mesh(new THREE.BoxGeometry(0.46, panelH, 0.085), mat);
    pleat.position.set(i * 0.42, topY - 0.16 - panelH / 2, (i % 2) * 0.04);
    pleat.castShadow = true;
    g.add(pleat);
  }

  // Bright gold hem trim bar so players instantly spot the slide clearance line
  const hem = new THREE.Mesh(new THREE.BoxGeometry(halfSpan * 1.9, 0.12, 0.1), mats.sofaCushionAlt);
  hem.position.set(0, 1.24, 0.02);
  g.add(hem);

  // Grounded contact shadow strip beneath hanging curtain for clear slide timing
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(2.55, 1.02), mats.contactShadow);
  sh.rotation.x = -Math.PI / 2;
  sh.position.y = 0.022;
  sh.renderOrder = 1;
  g.add(sh);

  return g;
}

/** Lane-blocker obstacle (~2.42m tall): Classic Bangladeshi teak almirah with mirror door */
function createAlmirah(mats: MaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.78, 2.28, 0.88), mats.woodAlmirah);
  body.position.set(0, 1.2, 0);
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Decorative crown cornice & base plinth
  const crown = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.16, 0.98), mats.woodDarkBeam);
  crown.position.set(0, 2.38, 0);
  crown.castShadow = true;
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.16, 0.94), mats.woodDarkBeam);
  plinth.position.set(0, 0.08, 0);
  g.add(crown, plinth);

  // Mirror panel on right door & carved frame on left door
  const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.38, 0.04), mats.steelMirror);
  mirror.position.set(0.42, 1.28, 0.45);
  const frameL = new THREE.Mesh(new THREE.BoxGeometry(0.64, 1.66, 0.04), mats.woodTeak);
  frameL.position.set(-0.42, 1.22, 0.44);
  const handleL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.24, 0.08), mats.brass);
  handleL.position.set(-0.08, 1.18, 0.48);
  const handleR = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.24, 0.08), mats.brass);
  handleR.position.set(0.08, 1.18, 0.48);
  g.add(mirror, frameL, handleL, handleR);

  // Cute brass suitcase/trunk resting on top of the almirah
  const trunk = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.28, 0.56), mats.terracotta);
  trunk.position.set(-0.22, 2.58, 0);
  g.add(trunk);

  const sh = new THREE.Mesh(new THREE.PlaneGeometry(2.42, 1.52), mats.contactShadow);
  sh.rotation.x = -Math.PI / 2;
  sh.position.y = 0.022;
  sh.renderOrder = 1;
  g.add(sh);
  return g;
}

/** Lane-blocker obstacle (~2.42m tall): Glossy enamel fridge with chrome handles & magnets */
function createFridge(mats: MaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  const cabinet = new THREE.Mesh(new THREE.BoxGeometry(1.56, 2.38, 1.02), mats.fridgeBody);
  cabinet.position.set(0, 1.22, 0);
  cabinet.castShadow = true;
  cabinet.receiveShadow = true;
  g.add(cabinet);

  // Divider seam between upper freezer and lower door
  const seam = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.045, 1.05), mats.fridgeHandle);
  seam.position.set(0, 1.66, 0);
  g.add(seam);

  // Shiny metallic door handles
  const hTop = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.42, 8), mats.fridgeHandle);
  hTop.position.set(-0.56, 1.98, 0.57);
  const hBot = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.64, 8), mats.fridgeHandle);
  hBot.position.set(-0.56, 1.16, 0.57);
  g.add(hTop, hBot);

  // Colorful little fridge magnets + terracotta pitcher on top
  const magColors = [0xd94e5a, 0xf2b53c, 0x289296];
  for (let i = 0; i < 3; i++) {
    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 0.04), mats.clothesMats[i]);
    mag.position.set(0.18 + i * 0.22, 1.96 + (i % 2) * 0.14, 0.52);
    g.add(mag);
    void magColors;
  }
  const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.28, 10), mats.ceramicWhite);
  jar.position.set(0.32, 2.55, 0);
  g.add(jar);

  const sh = new THREE.Mesh(new THREE.PlaneGeometry(2.22, 1.62), mats.contactShadow);
  sh.rotation.x = -Math.PI / 2;
  sh.position.y = 0.022;
  sh.renderOrder = 1;
  g.add(sh);
  return g;
}

/** Floor hazard replacing boat gaps: glossy water spill puddle Farhan must jump over! */
export function createWaterSpillMesh(mats: MaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  const puddle = new THREE.Mesh(new THREE.PlaneGeometry(2.45, 3.35), mats.spillWater);
  puddle.rotation.x = -Math.PI / 2;
  puddle.position.y = 0.024;
  puddle.receiveShadow = true;
  g.add(puddle);

  const innerSheen = new THREE.Mesh(new THREE.CircleGeometry(0.95, 16), mats.spillFoam);
  innerSheen.rotation.x = -Math.PI / 2;
  innerSheen.scale.set(0.95, 1.25, 1);
  innerSheen.position.y = 0.028;
  g.add(innerSheen);

  return g;
}

export function createParcelMesh(mats: MaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.48, 0.52), mats.parcelPaper);
  box.castShadow = true;
  const twineA = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.5, 0.06), mats.parcelTwine);
  const twineB = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.5, 0.54), mats.parcelTwine);
  const seal = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.035, 10), mats.brass);
  seal.position.set(0, 0.25, 0);
  g.add(box, twineA, twineB, seal);
  return g;
}

/** Shared high-contrast golden coin geometries for ultra-fast InstancedMesh leading-lines */
export function createCoinInstanceGeometries(): {
  disc: THREE.BufferGeometry;
  rim: THREE.BufferGeometry;
} {
  const disc = new THREE.CylinderGeometry(0.32, 0.32, 0.085, 20);
  disc.rotateX(Math.PI / 2);
  const rim = new THREE.TorusGeometry(0.32, 0.048, 8, 22);
  return { disc, rim };
}

export function createPowerUpMesh(type: PowerUpType, mats: MaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(0.62, 0.038, 6, 20),
    type === 'umbrella'
      ? mats.bulbGlowWarm
      : type === 'magnet'
        ? mats.magnetAura
        : type === 'pickle'
          ? mats.pickleAura
          : mats.bambooBright,
  );
  g.add(halo);

  if (type === 'umbrella') {
    const canopy = new THREE.Mesh(
      new THREE.ConeGeometry(0.56, 0.26, 10, 1, true),
      mats.umbrellaFabric,
    );
    canopy.position.set(0, 0.14, 0);
    canopy.rotation.z = 0.28;
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.62, 6), mats.bamboo);
    handle.position.set(0.06, -0.1, 0);
    handle.rotation.z = 0.28;
    g.add(canopy, handle);
  } else if (type === 'magnet') {
    const arc = new THREE.Mesh(
      new THREE.TorusGeometry(0.28, 0.09, 8, 18, Math.PI),
      mats.magnetRed,
    );
    arc.rotation.z = Math.PI;
    arc.position.set(0, 0.05, 0);
    const tipL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.18), mats.brass);
    tipL.position.set(-0.28, 0.14, 0);
    const tipR = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.18), mats.brass);
    tipR.position.set(0.28, 0.14, 0);
    g.add(arc, tipL, tipR);
  } else if (type === 'pickle') {
    // Cute tangy Bangladeshi achar (pickle) glass jar with red lid
    const jarBody = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.54, 14), mats.pickleJar);
    jarBody.position.set(0, -0.04, 0);
    jarBody.castShadow = true;
    const jarNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.22, 0.1, 14), mats.pickleJar);
    jarNeck.position.set(0, 0.26, 0);
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.11, 14), mats.pickleLid);
    lid.position.set(0, 0.34, 0);
    const label = new THREE.Mesh(new THREE.CylinderGeometry(0.262, 0.268, 0.22, 14), mats.sofaCushionAlt);
    label.position.set(0, -0.04, 0);
    g.add(jarBody, jarNeck, lid, label);
  } else {
    // Embroidered cushion shield pickup
    const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.56, 0.22), mats.cushionFabric);
    pillow.rotation.z = Math.PI / 4;
    pillow.castShadow = true;
    const border = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.62, 0.12), mats.sofaCushionAlt);
    border.rotation.z = Math.PI / 4;
    const button = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), mats.brass);
    g.add(pillow, border, button);
  }
  return g;
}

// ---------- INDOOR BANGLADESHI HOUSE ROOMS ----------

function createCeilingFan(mats: MaterialLibrary): THREE.Group {
  const fan = new THREE.Group();
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.56, 6), mats.brass);
  rod.position.y = -0.28;
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.1, 12), mats.ceramicWhite);
  hub.position.y = -0.58;
  fan.add(rod, hub);
  for (let i = 0; i < 3; i++) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.032, 0.22), mats.ceramicWhite);
    const a = (i / 3) * Math.PI * 2;
    blade.position.set(Math.cos(a) * 0.68, -0.58, Math.sin(a) * 0.68);
    blade.rotation.y = -a;
    fan.add(blade);
  }
  return fan;
}

function createGrilledWindow(mats: MaterialLibrary, isVeranda = false): THREE.Group {
  const win = new THREE.Group();
  const w = isVeranda ? 4.4 : 2.6;
  const h = isVeranda ? 3.2 : 2.2;

  const sky = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mats.windowSkyDay);
  sky.position.z = -0.06;
  win.add(sky);

  const glass = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mats.windowGlass);
  win.add(glass);

  // Teak outer window frame
  for (const sy of [-h / 2, h / 2]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(w + 0.24, 0.14, 0.16), mats.wallTrimTeak);
    rail.position.y = sy;
    win.add(rail);
  }
  for (const sx of [-w / 2, w / 2]) {
    const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.14, h + 0.24, 0.16), mats.wallTrimTeak);
    jamb.position.x = sx;
    win.add(jamb);
  }

  // Iconic wrought-iron Bangladeshi window security grille bars
  const bars = isVeranda ? 6 : 3;
  for (let i = 1; i <= bars; i++) {
    const bx = -w / 2 + (w / (bars + 1)) * i;
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.036, h, 0.04), mats.grateIron);
    bar.position.set(bx, 0, 0.04);
    win.add(bar);
  }
  const hBar = new THREE.Mesh(new THREE.BoxGeometry(w, 0.036, 0.04), mats.grateIron);
  hBar.position.set(0, 0, 0.04);
  win.add(hBar);

  return win;
}

function createPottedPlant(mats: MaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.19, 0.44, 10), mats.terracotta);
  pot.position.y = 0.22;
  pot.castShadow = true;
  g.add(pot);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.22, 6, 6), mats.plantLeaf);
    leaf.scale.set(0.65, 1.35, 0.45);
    leaf.position.set(Math.cos(a) * 0.16, 0.56 + (i % 2) * 0.12, Math.sin(a) * 0.16);
    leaf.rotation.z = Math.cos(a) * 0.35;
    g.add(leaf);
  }
  return g;
}

function createDoorwayArch(mats: MaterialLibrary, halfW: number, ceilH: number): THREE.Group {
  const arch = new THREE.Group();
  // Clean wood pilasters on sides + overhead lintel beam connecting rooms seamlessly
  for (const side of [-1, 1]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.42, ceilH, 0.56), mats.wallTrimTeak);
    pillar.position.set(side * (halfW - 0.18), ceilH / 2, 0);
    arch.add(pillar);
  }
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2 + 0.2, 0.72, 0.62), mats.wallTrimTeak);
  lintel.position.set(0, ceilH - 0.34, 0);
  arch.add(lintel);
  return arch;
}

export interface RoomSegment {
  group: THREE.Group;
  kind: RoomKind;
  length: number;
  startZ: number;
  endZ: number;
  fans: THREE.Group[];
  sunShafts: THREE.Mesh[];
  inUse: boolean;
}

export function createRoomSegment(mats: MaterialLibrary, kind: RoomKind, seed: number): RoomSegment {
  const length = GAME_CONSTANTS.ROOM_LENGTH;
  const halfW = GAME_CONSTANTS.WALL_HALF_WIDTH;
  const ceilH = GAME_CONSTANTS.CEILING_Y;
  const g = new THREE.Group();
  const fans: THREE.Group[] = [];
  const sunShafts: THREE.Mesh[] = [];

  const isCourtyard = kind === 'courtyard';

  const floorMat =
    kind === 'living'
      ? mats.floorMosaic
      : kind === 'dining'
        ? mats.floorDining
        : kind === 'kitchen'
          ? mats.floorKitchen
          : kind === 'bedroom'
            ? mats.floorBedroom
            : kind === 'courtyard'
              ? mats.floorCourtyard
              : mats.floorVeranda;

  const wallMat =
    kind === 'living'
      ? mats.wallLiving
      : kind === 'dining'
        ? mats.wallDining
        : kind === 'kitchen'
          ? mats.wallKitchen
          : kind === 'bedroom'
            ? mats.wallBedroom
            : kind === 'courtyard'
              ? mats.wallCourtyard
              : mats.wallVeranda;

  // Floor slab (top sits EXACTLY at y = 0)
  const floor = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2 + 0.8, 0.3, length), floorMat);
  floor.position.set(0, -0.15, 0);
  floor.receiveShadow = true;
  g.add(floor);

  if (!isCourtyard) {
    // Subtle ceiling slab so indoor rooms feel enclosed
    const ceil = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2 + 0.8, 0.24, length), mats.ceilingWhite);
    ceil.position.set(0, ceilH + 0.12, 0);
    g.add(ceil);
  }

  // Left & Right side walls (low compound walls + bamboo fence in courtyard!)
  const wallH = isCourtyard ? 1.85 : ceilH;
  for (const side of [-1, 1] as const) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.32, wallH, length), wallMat);
    wall.position.set(side * (halfW + 0.16), wallH / 2, 0);
    wall.receiveShadow = true;
    g.add(wall);

    // Teak baseboard
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.2, length), mats.wallBaseboard);
    base.position.set(side * (halfW - 0.04), 0.1, 0);
    g.add(base);

    // Baked AO floor-wall edge strip
    const aoFloor = new THREE.Mesh(new THREE.PlaneGeometry(length, 0.72), mats.aoFloorEdge);
    aoFloor.rotation.x = -Math.PI / 2;
    aoFloor.rotation.z = side < 0 ? -Math.PI / 2 : Math.PI / 2;
    aoFloor.position.set(side * (halfW - 0.38), 0.012, 0);
    g.add(aoFloor);

    if (!isCourtyard) {
      // Baked AO ceiling-wall edge strip
      const aoCeil = new THREE.Mesh(new THREE.PlaneGeometry(length, 0.56), mats.aoCeilingEdge);
      aoCeil.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
      aoCeil.position.set(side * (halfW - 0.03), ceilH - 0.26, 0);
      g.add(aoCeil);
    } else {
      // Bamboo fence rail topping the low courtyard wall
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, length), mats.terracotta);
      cap.position.set(side * (halfW + 0.16), wallH + 0.06, 0);
      g.add(cap);
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, length, 6), mats.bamboo);
      rail.rotation.x = Math.PI / 2;
      rail.position.set(side * (halfW + 0.16), wallH + 0.72, 0);
      g.add(rail);
      for (let z = -7.2; z <= 7.2; z += 3.6) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.9, 6), mats.bamboo);
        post.position.set(side * (halfW + 0.16), wallH + 0.45, z);
        g.add(post);
      }
    }
  }

  // Sunlit grilled windows & diagonal volumetric sunlight shafts (indoor rooms only)
  if (!isCourtyard) {
    const shaftSide: -1 | 1 = kind === 'veranda' ? 1 : -1;
    const winCount = kind === 'veranda' ? 2 : 1;
    for (let i = 0; i < winCount; i++) {
      const wz = winCount === 2 ? (i === 0 ? -4.2 : 4.2) : 0;
      const win = createGrilledWindow(mats, kind === 'veranda');
      win.position.set(shaftSide * (halfW - 0.02), kind === 'veranda' ? 2.6 : 2.95, wz);
      win.rotation.y = shaftSide < 0 ? Math.PI / 2 : -Math.PI / 2;
      g.add(win);

      // Diagonal golden sunlight shaft streaming across the floor!
      const shaftGeo = new THREE.PlaneGeometry(kind === 'veranda' ? 4.4 : 2.8, 6.2);
      const shaft = new THREE.Mesh(shaftGeo, mats.sunShaftMat);
      shaft.position.set(shaftSide * 2.1, 2.05, wz);
      shaft.rotation.z = shaftSide * 0.72;
      shaft.rotation.y = shaftSide < 0 ? Math.PI / 2 : -Math.PI / 2;
      shaft.renderOrder = 3;
      g.add(shaft);
      sunShafts.push(shaft);
    }
  }

  // Room-specific rich storytelling props tucked safely outside playable lanes!
  if (kind === 'living') {
    // Classic woven shotoronji carpet runner down the center
    const rug = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 11.5), mats.carpetMat);
    rug.rotation.x = -Math.PI / 2;
    rug.position.set(0, 0.016, 0);
    rug.receiveShadow = true;
    g.add(rug);

    // Framed Bangladeshi sunset folk painting on right wall
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.48, 2.08), mats.wallTrimTeak);
    frame.position.set(halfW - 0.05, 2.85, -1.2);
    const art = new THREE.Mesh(new THREE.PlaneGeometry(1.88, 1.28), seed % 2 === 0 ? mats.frameArtA : mats.frameArtB);
    art.rotation.y = -Math.PI / 2;
    art.position.set(halfW - 0.1, 2.85, -1.2);
    g.add(frame, art);

    // Corner potted plants
    const p1 = createPottedPlant(mats);
    p1.position.set(-halfW + 0.52, 0, -5.8);
    const p2 = createPottedPlant(mats);
    p2.position.set(halfW - 0.52, 0, 5.2);
    g.add(p1, p2);

    // Ceiling fan + warm globe bulb
    const fan = createCeilingFan(mats);
    fan.position.set(0, ceilH, 0);
    g.add(fan);
    fans.push(fan);
  } else if (kind === 'dining') {
    // Wall sideboard counter along right flank with ceramic bowls
    const sideBoard = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.0, 4.4), mats.woodTeak);
    sideBoard.position.set(halfW - 0.42, 0.5, 0);
    sideBoard.castShadow = true;
    g.add(sideBoard);
    for (let i = -1; i <= 1; i++) {
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.14, 0.14, 10), mats.ceramicWhite);
      bowl.position.set(halfW - 0.42, 1.08, i * 1.2);
      g.add(bowl);
    }
    // Warm pendant chandelier bulb
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.85, 5), mats.wallTrimTeak);
    cord.position.set(0, ceilH - 0.42, 0);
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 10), mats.bulbGlowWarm);
    globe.position.set(0, ceilH - 0.88, 0);
    g.add(cord, globe);
  } else if (kind === 'kitchen') {
    // Kitchen backsplash & side counter tucked tightly against right wall
    const splash = new THREE.Mesh(new THREE.PlaneGeometry(10.5, 1.45), mats.kitchenBacksplash);
    splash.rotation.y = -Math.PI / 2;
    splash.position.set(halfW - 0.04, 1.65, 0);
    g.add(splash);
    const counter = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.96, 8.8), mats.ceramicWhite);
    counter.position.set(halfW - 0.44, 0.48, 0);
    g.add(counter);
    for (let i = -2; i <= 2; i++) {
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.16, 0.28, 8), i % 2 === 0 ? mats.brass : mats.terracotta);
      pot.position.set(halfW - 0.44, 1.1, i * 1.5);
      g.add(pot);
    }
    // Overhead cool white kitchen tube light
    const tube = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.08, 0.12), mats.bulbGlowCool);
    tube.position.set(0, ceilH - 0.12, 0);
    g.add(tube);
  } else if (kind === 'bedroom') {
    // Decorative side bed edge peeking along right wall + floral wall frame
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.25, 1.75), mats.wallTrimTeak);
    frame.position.set(halfW - 0.05, 2.75, 2.2);
    const art = new THREE.Mesh(new THREE.PlaneGeometry(1.56, 1.06), mats.frameArtB);
    art.rotation.y = -Math.PI / 2;
    art.position.set(halfW - 0.1, 2.75, 2.2);
    g.add(frame, art);

    const bedSide = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.56, 3.6), mats.bedsheetMat);
    bedSide.position.set(halfW - 0.48, 0.28, -2.5);
    bedSide.castShadow = true;
    const pillow = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.72, 10), mats.sofaCushionAlt);
    pillow.rotation.z = Math.PI / 2;
    pillow.position.set(halfW - 0.52, 0.68, -3.75);
    g.add(bedSide, pillow);

    const fan = createCeilingFan(mats);
    fan.position.set(0, ceilH, 0);
    g.add(fan);
    fans.push(fan);
  } else if (kind === 'courtyard') {
    // Open sunlit courtyard: potted plants on both sides, leafy banana/tree canopies peeking over walls
    for (let z = -5.5; z <= 5.5; z += 5.5) {
      const potL = createPottedPlant(mats);
      potL.position.set(-halfW + 0.55, 0, z);
      const potR = createPottedPlant(mats);
      potR.position.set(halfW - 0.55, 0, z - 1.2);
      g.add(potL, potR);
    }
    for (const side of [-1, 1] as const) {
      const treeCrown = new THREE.Mesh(new THREE.SphereGeometry(1.35, 10, 8), mats.plantLeaf);
      treeCrown.scale.set(1.15, 0.78, 1.2);
      treeCrown.position.set(side * (halfW + 1.1), 3.35, side < 0 ? -3.0 : 3.4);
      g.add(treeCrown);
    }
  } else {
    // Long Veranda: rows of terracotta potted plants + wrought-iron balcony vibes
    for (let z = -6.0; z <= 6.0; z += 4.0) {
      const potL = createPottedPlant(mats);
      potL.position.set(-halfW + 0.52, 0, z);
      g.add(potL);
    }
    const fan = createCeilingFan(mats);
    fan.position.set(0, ceilH, -2.5);
    g.add(fan);
    fans.push(fan);
  }

  if (isCourtyard) {
    // Shorter compound gate pillars so the open courtyard sky shines clearly
    for (const side of [-1, 1]) {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.56, 2.75, 0.62), mats.terracotta);
      pillar.position.set(side * (halfW - 0.14), 1.375, -length / 2);
      g.add(pillar);
    }
  } else {
    // Overhead doorway arch connecting smoothly to the next room
    const arch = createDoorwayArch(mats, halfW, ceilH);
    arch.position.set(0, 0, -length / 2);
    g.add(arch);
  }

  return {
    group: g,
    kind,
    length,
    startZ: 0,
    endZ: 0,
    fans,
    sunShafts,
    inUse: false,
  };
}
