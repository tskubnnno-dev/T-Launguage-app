import * as THREE from 'three';
import {
  ArmPose,
  AvatarId,
  AvatarPose,
  FingerPose,
  NEUTRAL_POSE,
} from '../data/signLibrary';

export interface FingerJointRig {
  proximal: THREE.Group;
  distal: THREE.Group;
  baseSpreadZ: number;
}

export interface HandRig {
  wrist: THREE.Group;
  thumb: FingerJointRig;
  index: FingerJointRig;
  middle: FingerJointRig;
  ring: FingerJointRig;
  pinky: FingerJointRig;
}

export interface ArmRig {
  shoulder: THREE.Group;
  upperArm: THREE.Group;
  forearm: THREE.Group;
  hand: HandRig;
}

export interface FacialRig {
  head: THREE.Group;
  leftBrow: THREE.Mesh;
  rightBrow: THREE.Mesh;
  leftEye: THREE.Group;
  rightEye: THREE.Group;
  mouthCurve: THREE.Mesh;
}

export interface ArticulatedAvatar {
  root: THREE.Group;
  spine: THREE.Group;
  chest: THREE.Group;
  neck: THREE.Group;
  face: FacialRig;
  leftArm: ArmRig;
  rightArm: ArmRig;
  dispose: () => void;
}

function createKnitBumpTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 128; y += 8) {
      for (let x = 0; x < 128; x += 8) {
        ctx.fillStyle = '#a8a8a8';
        ctx.fillRect(x + 1, y + 1, 2, 5);
        ctx.fillStyle = '#606060';
        ctx.fillRect(x + 4, y + 2, 2, 5);
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  return tex;
}

function createDenimBumpTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#7e7e7e';
    ctx.fillRect(0, 0, 64, 64);
    ctx.strokeStyle = '#9c9c9c';
    ctx.lineWidth = 1;
    for (let i = -64; i < 128; i += 4) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 64, 64);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 8);
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
    grad.addColorStop(0, 'rgba(6, 10, 18, 0.72)');
    grad.addColorStop(0.55, 'rgba(6, 10, 18, 0.28)');
    grad.addColorStop(1, 'rgba(6, 10, 18, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
  }
  return new THREE.CanvasTexture(canvas);
}

function createFinger(
  sideSign: number,
  xOffset: number,
  yOffset: number,
  zOffset: number,
  lengthProx: number,
  lengthDist: number,
  radius: number,
  skinMat: THREE.Material,
  isThumb = false
): FingerJointRig {
  const proximal = new THREE.Group();
  proximal.position.set(xOffset, yOffset, zOffset);

  if (isThumb) {
    proximal.rotation.z = sideSign * 0.55;
    proximal.rotation.y = sideSign * -0.4;
  }

  const proxGeo = new THREE.CapsuleGeometry(radius, lengthProx, 6, 10);
  const proxMesh = new THREE.Mesh(proxGeo, skinMat);
  proxMesh.position.y = -lengthProx * 0.5;
  proxMesh.castShadow = true;
  proximal.add(proxMesh);

  const distal = new THREE.Group();
  distal.position.y = -lengthProx;
  proximal.add(distal);

  const distGeo = new THREE.CapsuleGeometry(radius * 0.88, lengthDist, 6, 10);
  const distMesh = new THREE.Mesh(distGeo, skinMat);
  distMesh.position.y = -lengthDist * 0.5;
  distMesh.castShadow = true;
  distal.add(distMesh);

  return {
    proximal,
    distal,
    baseSpreadZ: isThumb ? sideSign * 0.48 : 0,
  };
}

function buildArm(
  side: 'left' | 'right',
  sleeveMat: THREE.Material,
  cuffMat: THREE.Material,
  skinMat: THREE.Material,
  armRadiusScale: number
): ArmRig {
  const sideSign = side === 'left' ? 1 : -1;

  const shoulder = new THREE.Group();
  shoulder.position.set(sideSign * 0.185, 0.275, 0);

  const upperArm = new THREE.Group();
  shoulder.add(upperArm);

  // Smooth shoulder cap blended into torso silhouette
  const shoulderCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.062 * armRadiusScale, 14, 12),
    sleeveMat
  );
  shoulderCap.scale.set(0.95, 1.05, 0.95);
  shoulderCap.castShadow = true;
  upperArm.add(shoulderCap);

  // Upper sleeve
  const upperGeo = new THREE.CapsuleGeometry(0.054 * armRadiusScale, 0.21, 8, 14);
  const upperMesh = new THREE.Mesh(upperGeo, sleeveMat);
  upperMesh.position.y = -0.13;
  upperMesh.castShadow = true;
  upperArm.add(upperMesh);

  const forearm = new THREE.Group();
  forearm.position.y = -0.27;
  upperArm.add(forearm);

  const elbowCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.05 * armRadiusScale, 12, 10),
    sleeveMat
  );
  forearm.add(elbowCap);

  const foreGeo = new THREE.CapsuleGeometry(0.046 * armRadiusScale, 0.19, 8, 14);
  const foreMesh = new THREE.Mesh(foreGeo, sleeveMat);
  foreMesh.position.y = -0.11;
  foreMesh.castShadow = true;
  forearm.add(foreMesh);

  const cuffGeo = new THREE.CylinderGeometry(
    0.045 * armRadiusScale,
    0.041 * armRadiusScale,
    0.038,
    14
  );
  const cuffMesh = new THREE.Mesh(cuffGeo, cuffMat);
  cuffMesh.position.y = -0.22;
  cuffMesh.castShadow = true;
  forearm.add(cuffMesh);

  const wrist = new THREE.Group();
  wrist.position.y = -0.25;
  forearm.add(wrist);

  // Sculpted palm (rounded box-like mesh)
  const palmGeo = new THREE.BoxGeometry(0.072, 0.082, 0.028);
  const palmMesh = new THREE.Mesh(palmGeo, skinMat);
  palmMesh.position.y = -0.044;
  palmMesh.castShadow = true;
  wrist.add(palmMesh);

  const palmPad = new THREE.Mesh(
    new THREE.SphereGeometry(0.034, 12, 10),
    skinMat
  );
  palmPad.scale.set(1.05, 1.1, 0.45);
  palmPad.position.set(0, -0.044, 0.004);
  wrist.add(palmPad);

  // Fingers arranged along palm width
  const thumb = createFinger(
    sideSign,
    sideSign * -0.018,
    -0.026,
    0.022,
    0.028,
    0.024,
    0.0105,
    skinMat,
    true
  );
  const index = createFinger(
    sideSign,
    sideSign * -0.002,
    -0.084,
    0.022,
    0.034,
    0.028,
    0.0085,
    skinMat
  );
  const middle = createFinger(
    sideSign,
    sideSign * -0.002,
    -0.086,
    0.006,
    0.038,
    0.031,
    0.0088,
    skinMat
  );
  const ring = createFinger(
    sideSign,
    sideSign * -0.002,
    -0.084,
    -0.01,
    0.034,
    0.027,
    0.0082,
    skinMat
  );
  const pinky = createFinger(
    sideSign,
    sideSign * -0.002,
    -0.08,
    -0.025,
    0.026,
    0.022,
    0.0074,
    skinMat
  );

  wrist.add(
    thumb.proximal,
    index.proximal,
    middle.proximal,
    ring.proximal,
    pinky.proximal
  );

  return {
    shoulder,
    upperArm,
    forearm,
    hand: { wrist, thumb, index, middle, ring, pinky },
  };
}

export function buildStylizedAvatar(avatarId: AvatarId): ArticulatedAvatar {
  const isMale = avatarId === 'male';
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const knitBump = track(createKnitBumpTexture());
  const denimBump = track(createDenimBumpTexture());
  const shadowTex = track(createContactShadowTexture());

  const skinMat = track(
    new THREE.MeshStandardMaterial({
      color: isMale ? 0xdba07c : 0xe9b89b,
      roughness: 0.56,
      metalness: 0.02,
    })
  );

  const hairMat = track(
    new THREE.MeshStandardMaterial({
      color: isMale ? 0x1b191d : 0x52362a,
      roughness: 0.72,
      metalness: 0.05,
    })
  );

  const topMat = track(
    new THREE.MeshStandardMaterial({
      color: isMale ? 0x2a3c58 : 0x9c4c38,
      roughness: isMale ? 0.78 : 0.85,
      metalness: 0.02,
      bumpMap: knitBump,
      bumpScale: isMale ? 0.004 : 0.012,
    })
  );

  const topCuffMat = track(
    new THREE.MeshStandardMaterial({
      color: isMale ? 0x223149 : 0x883f2d,
      roughness: 0.82,
      metalness: 0.02,
    })
  );

  const innerTeeMat = track(
    new THREE.MeshStandardMaterial({
      color: isMale ? 0x162030 : 0xe8dfd2,
      roughness: 0.84,
      metalness: 0.01,
    })
  );

  const zipperMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x9aa9be,
      roughness: 0.25,
      metalness: 0.8,
    })
  );

  const pantsMat = track(
    new THREE.MeshStandardMaterial({
      color: isMale ? 0x2b4364 : 0x2c2f35,
      roughness: 0.86,
      metalness: 0.02,
      bumpMap: denimBump,
      bumpScale: 0.006,
    })
  );

  const shoeWhiteMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xf1f5f9,
      roughness: 0.42,
      metalness: 0.05,
    })
  );

  const shoeAccentMat = track(
    new THREE.MeshStandardMaterial({
      color: isMale ? 0x1e3556 : 0xc59264,
      roughness: 0.55,
      metalness: 0.05,
    })
  );

  const eyeWhiteMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfafafa,
      roughness: 0.2,
      metalness: 0.0,
    })
  );

  const irisMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x3b2419,
      roughness: 0.15,
      metalness: 0.05,
    })
  );

  const pupilMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x111114,
      roughness: 0.1,
      metalness: 0.1,
    })
  );

  const mouthMat = track(
    new THREE.MeshStandardMaterial({
      color: isMale ? 0xb46d58 : 0xc9695e,
      roughness: 0.45,
      metalness: 0.02,
    })
  );

  const root = new THREE.Group();

  // Contact shadow disc grounded at y = 0.015
  const shadowGeo = track(new THREE.CircleGeometry(0.45, 32));
  const shadowMat = track(
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.78,
    })
  );
  const shadowDisc = new THREE.Mesh(shadowGeo, shadowMat);
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.015;
  root.add(shadowDisc);

  // Legs & sneakers (grounded cleanly at y = 0)
  const legSpread = 0.105;
  const pantLength = isMale ? 0.68 : 0.64;

  [-1, 1].forEach((sideSign) => {
    const legGroup = new THREE.Group();
    legGroup.position.set(sideSign * legSpread, 0, 0);
    root.add(legGroup);

    const sole = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.11, 0.035, 0.21)),
      isMale ? shoeWhiteMat : shoeAccentMat
    );
    sole.position.set(0, 0.0175, 0.03);
    sole.castShadow = true;
    legGroup.add(sole);

    const upperShoe = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.104, 0.06, 0.19)),
      shoeWhiteMat
    );
    upperShoe.position.set(0, 0.06, 0.025);
    upperShoe.castShadow = true;
    legGroup.add(upperShoe);

    const toeCap = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.052, 12, 10)),
      shoeWhiteMat
    );
    toeCap.scale.set(1, 0.58, 1.15);
    toeCap.position.set(0, 0.055, 0.11);
    legGroup.add(toeCap);

    const stripe = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.108, 0.022, 0.055)),
      shoeAccentMat
    );
    stripe.position.set(0, 0.06, 0.02);
    legGroup.add(stripe);

    if (!isMale) {
      const ankle = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.038, 0.035, 0.1, 12)),
        skinMat
      );
      ankle.position.set(0, 0.12, 0);
      legGroup.add(ankle);
    }

    const pantLeg = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.072, 0.055, pantLength, 16)),
      pantsMat
    );
    pantLeg.position.set(0, isMale ? 0.42 : 0.47, 0);
    pantLeg.castShadow = true;
    pantLeg.receiveShadow = true;
    legGroup.add(pantLeg);
  });

  // Pelvis / Hips
  const pelvis = new THREE.Mesh(
    track(new THREE.CylinderGeometry(isMale ? 0.165 : 0.155, 0.17, 0.16, 18)),
    pantsMat
  );
  pelvis.scale.set(1.06, 1, 0.72);
  pelvis.position.set(0, 0.81, 0);
  pelvis.castShadow = true;
  root.add(pelvis);

  // Spine & Chest hierarchy
  const spine = new THREE.Group();
  spine.position.set(0, 0.87, 0);
  root.add(spine);

  const chest = new THREE.Group();
  chest.position.set(0, 0.12, 0);
  spine.add(chest);

  const torsoWidth = isMale ? 0.195 : 0.17;
  const torsoMesh = new THREE.Mesh(
    track(new THREE.CylinderGeometry(torsoWidth, isMale ? 0.175 : 0.145, 0.44, 20)),
    topMat
  );
  torsoMesh.scale.set(1.08, 1, 0.68);
  torsoMesh.position.set(0, 0.12, 0);
  torsoMesh.castShadow = true;
  torsoMesh.receiveShadow = true;
  chest.add(torsoMesh);

  // Rounded upper chest / shoulder yoke for natural collar transitions
  const shoulderYoke = new THREE.Mesh(
    track(new THREE.SphereGeometry(torsoWidth * 0.99, 18, 14)),
    topMat
  );
  shoulderYoke.scale.set(1.08, 0.36, 0.67);
  shoulderYoke.position.set(0, 0.305, 0);
  chest.add(shoulderYoke);

  const hemBand = new THREE.Mesh(
    track(new THREE.CylinderGeometry(isMale ? 0.178 : 0.148, isMale ? 0.18 : 0.152, 0.05, 18)),
    topCuffMat
  );
  hemBand.scale.set(1.08, 1, 0.69);
  hemBand.position.set(0, -0.09, 0);
  chest.add(hemBand);

  if (isMale) {
    const innerTee = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.11, 0.38, 0.04)),
      innerTeeMat
    );
    innerTee.position.set(0, 0.14, 0.115);
    chest.add(innerTee);

    const zipLine = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.012, 0.4, 0.015)),
      zipperMat
    );
    zipLine.position.set(0, 0.12, 0.135);
    chest.add(zipLine);

    const hoodCollar = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.12, 0.04, 10, 20)),
      topMat
    );
    hoodCollar.rotation.x = Math.PI / 2 - 0.18;
    hoodCollar.position.set(0, 0.34, -0.02);
    hoodCollar.castShadow = true;
    chest.add(hoodCollar);

    [-0.045, 0.045].forEach((dx) => {
      const cord = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.005, 0.005, 0.14, 8)),
        topCuffMat
      );
      cord.position.set(dx, 0.24, 0.132);
      chest.add(cord);
    });
  } else {
    const crewCollar = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.088, 0.017, 10, 20)),
      innerTeeMat
    );
    crewCollar.rotation.x = Math.PI / 2 - 0.12;
    crewCollar.position.set(0, 0.355, 0.01);
    chest.add(crewCollar);
  }

  // Neck & Head
  const neck = new THREE.Group();
  neck.position.set(0, 0.35, 0);
  chest.add(neck);

  const neckMesh = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.046, 0.055, 0.1, 14)),
    skinMat
  );
  neckMesh.position.y = 0.045;
  neck.add(neckMesh);

  const head = new THREE.Group();
  head.position.set(0, 0.175, 0.01);
  neck.add(head);

  const cranium = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.134, 24, 20)),
    skinMat
  );
  cranium.scale.set(isMale ? 0.96 : 0.94, 1.07, 0.98);
  cranium.castShadow = true;
  head.add(cranium);

  [-1, 1].forEach((s) => {
    const ear = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.024, 10, 10)),
      skinMat
    );
    ear.scale.set(0.52, 1.12, 0.78);
    ear.position.set(s * 0.128, -0.008, -0.01);
    head.add(ear);
  });

  const nose = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.018, 10, 10)),
    skinMat
  );
  nose.scale.set(0.9, 1.12, 1.1);
  nose.position.set(0, -0.016, 0.133);
  head.add(nose);

  const buildEye = (x: number): THREE.Group => {
    const eyeGrp = new THREE.Group();
    eyeGrp.position.set(x, 0.014, 0.114);

    const sclera = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.024, 14, 12)),
      eyeWhiteMat
    );
    sclera.scale.set(1.06, 0.96, 0.6);
    eyeGrp.add(sclera);

    const iris = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.0145, 12, 10)),
      irisMat
    );
    iris.scale.set(1, 1, 0.45);
    iris.position.z = 0.011;
    eyeGrp.add(iris);

    const pupil = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.008, 10, 10)),
      pupilMat
    );
    pupil.scale.set(1, 1, 0.45);
    pupil.position.z = 0.016;
    eyeGrp.add(pupil);

    head.add(eyeGrp);
    return eyeGrp;
  };

  const leftEye = buildEye(0.044);
  const rightEye = buildEye(-0.044);

  const browGeo = track(new THREE.BoxGeometry(0.042, 0.01, 0.015));
  const leftBrow = new THREE.Mesh(browGeo, hairMat);
  leftBrow.position.set(0.044, 0.052, 0.123);
  leftBrow.rotation.z = -0.06;
  head.add(leftBrow);

  const rightBrow = new THREE.Mesh(browGeo, hairMat);
  rightBrow.position.set(-0.044, 0.052, 0.123);
  rightBrow.rotation.z = 0.06;
  head.add(rightBrow);

  const mouthCurve = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.025, 0.0055, 8, 16, Math.PI * 0.85)),
    mouthMat
  );
  mouthCurve.rotation.z = Math.PI + Math.PI * 0.075;
  mouthCurve.position.set(0, -0.055, 0.122);
  head.add(mouthCurve);

  // Sculpted Hair positioned cleanly above the brow line so eyes & eyebrows stay 100% clear
  if (isMale) {
    const hairTop = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.138, 20, 16)),
      hairMat
    );
    hairTop.scale.set(1.0, 0.68, 1.02);
    hairTop.position.set(0, 0.088, -0.022);
    hairTop.castShadow = true;
    head.add(hairTop);

    const hairWaveFront = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.068, 14, 12)),
      hairMat
    );
    hairWaveFront.scale.set(1.42, 0.56, 0.78);
    hairWaveFront.position.set(0.012, 0.132, 0.036);
    hairWaveFront.rotation.z = -0.14;
    head.add(hairWaveFront);

    const hairBack = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.128, 16, 14)),
      hairMat
    );
    hairBack.scale.set(0.95, 0.92, 0.76);
    hairBack.position.set(0, 0.015, -0.06);
    head.add(hairBack);
  } else {
    const hairCrown = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.142, 22, 18)),
      hairMat
    );
    hairCrown.scale.set(1.03, 0.72, 1.02);
    hairCrown.position.set(0, 0.088, -0.024);
    hairCrown.castShadow = true;
    head.add(hairCrown);

    [-1, 1].forEach((s) => {
      // Swept parted hair lock framing temples without covering eyebrows
      const sideSweep = new THREE.Mesh(
        track(new THREE.SphereGeometry(0.062, 12, 12)),
        hairMat
      );
      sideSweep.scale.set(0.82, 0.62, 0.88);
      sideSweep.position.set(s * 0.075, 0.115, 0.035);
      sideSweep.rotation.z = s * -0.35;
      head.add(sideSweep);

      const bobSide = new THREE.Mesh(
        track(new THREE.CapsuleGeometry(0.052, 0.16, 8, 12)),
        hairMat
      );
      bobSide.position.set(s * 0.126, -0.03, -0.022);
      bobSide.rotation.z = s * 0.14;
      bobSide.castShadow = true;
      head.add(bobSide);
    });

    const bobBack = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.132, 0.152, 0.21, 18)),
      hairMat
    );
    bobBack.scale.set(1.0, 1, 0.65);
    bobBack.position.set(0, -0.038, -0.072);
    head.add(bobBack);
  }

  // Arms & Articulated Hands
  const armScale = isMale ? 1.04 : 0.9;
  const leftArm = buildArm('left', topMat, topCuffMat, skinMat, armScale);
  const rightArm = buildArm('right', topMat, topCuffMat, skinMat, armScale);
  chest.add(leftArm.shoulder, rightArm.shoulder);

  const avatar: ArticulatedAvatar = {
    root,
    spine,
    chest,
    neck,
    face: {
      head,
      leftBrow,
      rightBrow,
      leftEye,
      rightEye,
      mouthCurve,
    },
    leftArm,
    rightArm,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };

  applyAvatarPose(avatar, NEUTRAL_POSE);
  return avatar;
}

function applyFingerRig(
  finger: FingerJointRig,
  curl: number,
  spreadAmount: number,
  spreadDirection: number,
  sideSign: number,
  isThumb = false
): void {
  if (isThumb) {
    finger.proximal.rotation.x = -0.3 - curl * 0.7;
    finger.proximal.rotation.z = finger.baseSpreadZ - curl * sideSign * 0.35;
    finger.distal.rotation.x = -curl * 0.85;
    return;
  }
  // Fingers point down -Y; curling palm-inward bends toward sideSign * -X (inward toward palm)
  finger.proximal.rotation.z = sideSign * -(0.08 + curl * 1.32);
  finger.distal.rotation.z = sideSign * -(0.06 + curl * 1.35);
  finger.proximal.rotation.x = spreadDirection * spreadAmount * 0.28;
}

function applyArmRig(arm: ArmRig, pose: ArmPose, handPose: FingerPose, side: 'left' | 'right'): void {
  const sideSign = side === 'left' ? 1 : -1;

  // Shoulder rotations:
  // rotation.x = -raiseForward lifts arm forward/up toward +Z
  // rotation.z = sideSign * abductOut abducts outward away from torso
  // rotation.y = sideSign * -rollInward turns forearm across chest
  arm.upperArm.rotation.order = 'YXZ';
  arm.upperArm.rotation.x = -pose.raiseForward;
  arm.upperArm.rotation.z = sideSign * pose.abductOut;
  arm.upperArm.rotation.y = sideSign * -pose.rollInward;

  // Forearm flexion & supination
  arm.forearm.rotation.order = 'XYZ';
  arm.forearm.rotation.x = -pose.elbowFlex;
  arm.forearm.rotation.y = sideSign * pose.forearmTwist;

  // Wrist articulation
  arm.hand.wrist.rotation.x = pose.wristPitch;
  arm.hand.wrist.rotation.z = sideSign * pose.wristYaw;

  // 5-finger articulation
  applyFingerRig(arm.hand.thumb, handPose.thumb, handPose.spread, 1, sideSign, true);
  applyFingerRig(arm.hand.index, handPose.index, handPose.spread, 1.0, sideSign);
  applyFingerRig(arm.hand.middle, handPose.middle, handPose.spread, 0.1, sideSign);
  applyFingerRig(arm.hand.ring, handPose.ring, handPose.spread, -0.55, sideSign);
  applyFingerRig(arm.hand.pinky, handPose.pinky, handPose.spread, -1.1, sideSign);
}

export function applyAvatarPose(avatar: ArticulatedAvatar, pose: AvatarPose): void {
  avatar.spine.rotation.x = pose.spineTilt;
  avatar.spine.rotation.y = pose.spineTwist;

  avatar.face.head.rotation.x = pose.headPitch;
  avatar.face.head.rotation.y = pose.headYaw;
  avatar.face.head.rotation.z = pose.headRoll;

  // Facial expressions: eyebrow lift, smile curve scale, eye blink
  const browY = 0.052 + pose.browLift * 0.011;
  avatar.face.leftBrow.position.y = browY;
  avatar.face.rightBrow.position.y = browY;
  avatar.face.leftBrow.rotation.z = -0.06 + pose.browLift * 0.08;
  avatar.face.rightBrow.rotation.z = 0.06 - pose.browLift * 0.08;

  const eyeScaleY = Math.max(0.08, 1 - pose.blink);
  avatar.face.leftEye.scale.y = eyeScaleY;
  avatar.face.rightEye.scale.y = eyeScaleY;

  avatar.face.mouthCurve.scale.set(0.75 + pose.smile * 0.42, 0.45 + pose.smile * 0.85, 1);

  applyArmRig(avatar.leftArm, pose.leftArm, pose.leftHand, 'left');
  applyArmRig(avatar.rightArm, pose.rightArm, pose.rightHand, 'right');
}
