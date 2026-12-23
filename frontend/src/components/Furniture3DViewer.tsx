import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Pause, Play, RotateCcw, Ruler } from 'lucide-react';
import { Product } from '../types';
import { cn } from '../utils/format';

interface Furniture3DViewerProps {
  product: Product;
  selectedColorHex?: string;
  selectedColorName?: string;
}

type CameraPreset = 'iso' | 'front' | 'side' | 'top';

function createWoodTexture(hexColor: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = hexColor;
    ctx.fillRect(0, 0, 512, 512);

    // Subtle organic horizontal teak grain lines
    const base = new THREE.Color(hexColor);
    const darker = base.clone().multiplyScalar(0.78).getStyle();
    const lighter = base.clone().lerp(new THREE.Color('#E8CFAF'), 0.16).getStyle();

    for (let i = 0; i < 160; i++) {
      const y = (i / 160) * 512;
      ctx.strokeStyle = i % 3 === 0 ? lighter : darker;
      ctx.globalAlpha = 0.08 + (i % 5) * 0.025;
      ctx.lineWidth = 1 + (i % 3);
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x <= 512; x += 64) {
        const wave = Math.sin(x * 0.02 + i * 0.7) * 3.5;
        ctx.lineTo(x, y + wave);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function addBox(
  parent: THREE.Group,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  mat: THREE.Material
) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function addCylinder(
  parent: THREE.Group,
  rTop: number,
  rBot: number,
  h: number,
  x: number,
  y: number,
  z: number,
  mat: THREE.Material,
  radialSegments = 20
) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, radialSegments), mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function buildChairMesh(
  woodMat: THREE.Material,
  cushionMat: THREE.Material,
  caneMat: THREE.Material,
  useCaneBack = false
) {
  const chair = new THREE.Group();
  const legH = 0.44;
  // 4 legs
  addBox(chair, 0.045, legH, 0.045, -0.21, legH / 2, -0.2, woodMat);
  addBox(chair, 0.045, legH, 0.045, 0.21, legH / 2, -0.2, woodMat);
  addBox(chair, 0.045, legH, 0.045, -0.21, legH / 2, 0.2, woodMat);
  addBox(chair, 0.045, legH, 0.045, 0.21, legH / 2, 0.2, woodMat);
  // seat frame & cushion
  addBox(chair, 0.47, 0.045, 0.45, 0, legH, 0, woodMat);
  addBox(chair, 0.43, 0.055, 0.41, 0, legH + 0.045, 0.01, cushionMat);
  // backrest uprights & slats
  addBox(chair, 0.045, 0.48, 0.045, -0.21, legH + 0.24, -0.2, woodMat);
  addBox(chair, 0.045, 0.48, 0.045, 0.21, legH + 0.24, -0.2, woodMat);
  addBox(chair, 0.46, 0.06, 0.04, 0, legH + 0.45, -0.2, woodMat);
  if (useCaneBack) {
    addBox(chair, 0.36, 0.28, 0.018, 0, legH + 0.26, -0.2, caneMat);
  } else {
    for (let sx = -0.13; sx <= 0.135; sx += 0.085) {
      addBox(chair, 0.024, 0.3, 0.02, sx, legH + 0.26, -0.2, woodMat);
    }
  }
  return chair;
}

function buildSofaUnit(
  width: number,
  depth: number,
  seats: number,
  woodMat: THREE.Material,
  cushionMat: THREE.Material,
  caneMat: THREE.Material,
  slattedBack: boolean,
  caneSides: boolean
) {
  const g = new THREE.Group();
  const legH = 0.18;
  const seatY = legH + 0.06;
  const hw = width / 2 - 0.06;
  const hd = depth / 2 - 0.06;

  // Tapered corner legs
  addCylinder(g, 0.032, 0.022, legH, -hw, legH / 2, -hd, woodMat, 12);
  addCylinder(g, 0.032, 0.022, legH, hw, legH / 2, -hd, woodMat, 12);
  addCylinder(g, 0.032, 0.022, legH, -hw, legH / 2, hd, woodMat, 12);
  addCylinder(g, 0.032, 0.022, legH, hw, legH / 2, hd, woodMat, 12);

  // Base wooden deck & rails
  addBox(g, width, 0.075, depth, 0, seatY, 0, woodMat);

  // Contoured side armrests
  addBox(g, 0.075, 0.44, depth, -width / 2 + 0.037, seatY + 0.22, 0, woodMat);
  addBox(g, 0.075, 0.44, depth, width / 2 - 0.037, seatY + 0.22, 0, woodMat);
  if (caneSides) {
    addBox(g, 0.02, 0.28, depth - 0.14, -width / 2 + 0.038, seatY + 0.18, 0, caneMat);
    addBox(g, 0.02, 0.28, depth - 0.14, width / 2 - 0.038, seatY + 0.18, 0, caneMat);
  }

  // Top back rail + slats/frame
  addBox(g, width, 0.07, 0.07, 0, seatY + 0.62, -depth / 2 + 0.035, woodMat);
  if (slattedBack) {
    const count = Math.max(5, Math.floor(width / 0.14));
    for (let i = 0; i <= count; i++) {
      const x = -width / 2 + 0.12 + (i / count) * (width - 0.24);
      addBox(g, 0.032, 0.56, 0.03, x, seatY + 0.31, -depth / 2 + 0.035, woodMat);
    }
  } else {
    addBox(g, width - 0.08, 0.62, 0.04, 0, seatY + 0.33, -depth / 2 + 0.035, woodMat);
  }

  // Cushions
  const innerW = width - 0.16;
  const segW = innerW / seats - 0.02;
  for (let i = 0; i < seats; i++) {
    const cx = -innerW / 2 + ((i + 0.5) / seats) * innerW;
    addBox(g, segW, 0.14, depth - 0.14, cx, seatY + 0.105, 0.03, cushionMat);
    const back = addBox(g, segW, 0.38, 0.14, cx, seatY + 0.37, -depth / 2 + 0.15, cushionMat);
    back.rotation.x = -0.14;
  }

  return g;
}

function buildProduct3DModel(
  product: Product,
  woodMat: THREE.Material,
  cushionMat: THREE.Material,
  brassMat: THREE.Material,
  caneMat: THREE.Material,
  glassMat: THREE.Material
): THREE.Group {
  const root = new THREE.Group();
  const slug = product.slug.toLowerCase();
  const name = product.name.toLowerCase();
  const cat = product.categorySlug;

  if (cat === 'teakwood-sofas') {
    if (slug.includes('l-shape') || slug.includes('sectional')) {
      const mainWing = buildSofaUnit(2.35, 0.88, 3, woodMat, cushionMat, caneMat, false, false);
      mainWing.position.set(-0.15, 0, -0.45);
      root.add(mainWing);

      const chaise = new THREE.Group();
      addBox(chaise, 0.88, 0.075, 1.35, 0.58, 0.24, 0.45, woodMat);
      addCylinder(chaise, 0.03, 0.02, 0.18, 0.22, 0.09, 1.05, woodMat, 12);
      addCylinder(chaise, 0.03, 0.02, 0.18, 0.94, 0.09, 1.05, woodMat, 12);
      addBox(chaise, 0.82, 0.14, 1.25, 0.58, 0.34, 0.46, cushionMat);
      addBox(chaise, 0.24, 0.075, 0.88, 1.14, 0.24, -0.45, woodMat); // wooden side tray
      root.add(chaise);
    } else if (slug.includes('5-seater') || name.includes('3+1+1')) {
      const sofa = buildSofaUnit(1.95, 0.84, 3, woodMat, cushionMat, caneMat, true, false);
      sofa.position.set(0, 0, -0.45);
      root.add(sofa);
      const leftLounge = buildSofaUnit(0.76, 0.78, 1, woodMat, cushionMat, caneMat, true, false);
      leftLounge.position.set(-1.12, 0, 0.42);
      leftLounge.rotation.y = Math.PI / 2.6;
      root.add(leftLounge);
      const rightLounge = buildSofaUnit(0.76, 0.78, 1, woodMat, cushionMat, caneMat, true, false);
      rightLounge.position.set(1.12, 0, 0.42);
      rightLounge.rotation.y = -Math.PI / 2.6;
      root.add(rightLounge);
    } else if (slug.includes('2-seater') || slug.includes('loveseat')) {
      root.add(buildSofaUnit(1.48, 0.82, 2, woodMat, cushionMat, caneMat, true, false));
    } else {
      root.add(
        buildSofaUnit(
          2.05,
          0.86,
          3,
          woodMat,
          cushionMat,
          caneMat,
          false,
          slug.includes('cane')
        )
      );
    }
  } else if (cat === 'takht') {
    const legH = 0.26;
    const w = 1.95;
    const d = 1.02;
    const hw = w / 2 - 0.08;
    const hd = d / 2 - 0.08;
    // Turned legs
    for (const lx of [-hw, hw]) {
      for (const lz of [-hd, hd]) {
        addCylinder(root, 0.055, 0.032, legH, lx, legH / 2, lz, woodMat, 14);
      }
    }
    const isBox = slug.includes('storage') || slug.includes('drawer');
    if (isBox) {
      addBox(root, w - 0.04, 0.24, d - 0.04, 0, legH + 0.06, 0, woodMat);
      for (const dx of [-0.58, 0, 0.58]) {
        addBox(root, 0.5, 0.16, 0.025, dx, legH + 0.06, d / 2 - 0.015, woodMat);
        addCylinder(root, 0.018, 0.018, 0.025, dx, legH + 0.06, d / 2 + 0.01, brassMat, 12);
      }
    } else {
      addBox(root, w, 0.11, d, 0, legH + 0.05, 0, woodMat);
    }
    // Corner-backed spindles on Mewar
    if (slug.includes('corner')) {
      addBox(root, w, 0.055, 0.055, 0, legH + 0.42, -d / 2 + 0.03, woodMat);
      addBox(root, 0.055, 0.055, d, -w / 2 + 0.03, legH + 0.42, 0, woodMat);
      for (let x = -w / 2 + 0.12; x <= w / 2 - 0.1; x += 0.16) {
        addCylinder(root, 0.016, 0.016, 0.3, x, legH + 0.25, -d / 2 + 0.03, woodMat, 10);
      }
      for (let z = -d / 2 + 0.12; z <= d / 2 - 0.1; z += 0.16) {
        addCylinder(root, 0.016, 0.016, 0.3, -w / 2 + 0.03, legH + 0.25, z, woodMat, 10);
      }
    }
    const matY = isBox ? legH + 0.22 : legH + 0.15;
    addBox(root, w - 0.08, 0.1, d - 0.08, 0, matY, 0, cushionMat);
    // Cylindrical bolsters
    const b1 = addCylinder(root, 0.095, 0.095, d - 0.22, -w / 2 + 0.16, matY + 0.12, 0, cushionMat, 18);
    b1.rotation.x = Math.PI / 2;
    const b2 = addCylinder(root, 0.095, 0.095, d - 0.22, w / 2 - 0.16, matY + 0.12, 0, cushionMat, 18);
    b2.rotation.x = Math.PI / 2;
  } else if (cat === 'teapoys') {
    if (slug.includes('round')) {
      addCylinder(root, 0.56, 0.56, 0.055, 0, 0.46, 0, woodMat, 36);
      addCylinder(root, 0.38, 0.38, 0.035, 0, 0.17, 0, woodMat, 32);
      for (let i = 0; i < 4; i++) {
        const ang = (i * Math.PI) / 2 + Math.PI / 4;
        addCylinder(root, 0.034, 0.022, 0.45, Math.cos(ang) * 0.38, 0.225, Math.sin(ang) * 0.38, woodMat, 14);
      }
    } else if (slug.includes('nesting')) {
      const t1 = new THREE.Group();
      addCylinder(t1, 0.44, 0.44, 0.045, 0, 0.48, 0, woodMat, 32);
      for (let i = 0; i < 4; i++) {
        const ang = (i * Math.PI) / 2 + Math.PI / 4;
        addCylinder(t1, 0.026, 0.018, 0.46, Math.cos(ang) * 0.3, 0.23, Math.sin(ang) * 0.3, woodMat, 12);
      }
      t1.position.set(-0.22, 0, -0.06);
      root.add(t1);

      const t2 = new THREE.Group();
      addCylinder(t2, 0.34, 0.34, 0.04, 0, 0.39, 0, woodMat, 32);
      for (let i = 0; i < 4; i++) {
        const ang = (i * Math.PI) / 2 + Math.PI / 4;
        addCylinder(t2, 0.022, 0.016, 0.37, Math.cos(ang) * 0.23, 0.185, Math.sin(ang) * 0.23, woodMat, 12);
      }
      t2.position.set(0.28, 0, 0.16);
      root.add(t2);
    } else {
      const w = slug.includes('square') ? 0.96 : 1.24;
      const d = slug.includes('square') ? 0.96 : 0.72;
      const hw = w / 2 - 0.07;
      const hd = d / 2 - 0.07;
      for (const lx of [-hw, hw]) {
        for (const lz of [-hd, hd]) {
          addBox(root, 0.065, 0.44, 0.065, lx, 0.22, lz, woodMat);
        }
      }
      // Top frame + optional glass inset
      if (slug.includes('glass')) {
        addBox(root, w, 0.055, 0.08, 0, 0.45, -d / 2 + 0.04, woodMat);
        addBox(root, w, 0.055, 0.08, 0, 0.45, d / 2 - 0.04, woodMat);
        addBox(root, 0.08, 0.055, d, -w / 2 + 0.04, 0.45, 0, woodMat);
        addBox(root, 0.08, 0.055, d, w / 2 - 0.04, 0.45, 0, woodMat);
        addBox(root, w - 0.14, 0.02, d - 0.14, 0, 0.46, 0, glassMat);
        addBox(root, w - 0.16, 0.03, d - 0.16, 0, 0.16, 0, woodMat);
      } else {
        addBox(root, w, 0.055, d, 0, 0.46, 0, woodMat);
        addBox(root, w - 0.1, 0.03, d - 0.1, 0, 0.15, 0, woodMat);
        if (slug.includes('rectangular') || slug.includes('drawer')) {
          addBox(root, w - 0.14, 0.13, d - 0.14, 0, 0.37, 0, woodMat);
          addCylinder(root, 0.018, 0.018, 0.025, -w * 0.22, 0.37, d / 2 - 0.05, brassMat, 12);
          addCylinder(root, 0.018, 0.018, 0.025, w * 0.22, 0.37, d / 2 - 0.05, brassMat, 12);
        }
      }
    }
  } else if (cat === 'divans') {
    const w = 1.98;
    const d = 0.98;
    const hasTrundle = slug.includes('trundle');
    const hasBox = slug.includes('box');
    const hasCane = slug.includes('cane');
    const legH = hasBox || hasTrundle ? 0.1 : 0.22;

    for (const lx of [-w / 2 + 0.05, w / 2 - 0.05]) {
      for (const lz of [-d / 2 + 0.05, d / 2 - 0.05]) {
        addBox(root, 0.06, legH, 0.06, lx, legH / 2, lz, woodMat);
      }
    }
    const baseY = legH + 0.06;
    if (hasBox) {
      addBox(root, w - 0.04, 0.22, d - 0.04, 0, baseY + 0.05, 0, woodMat);
      for (const dx of [-0.58, 0, 0.58]) {
        addCylinder(root, 0.018, 0.018, 0.025, dx, baseY + 0.05, d / 2 - 0.01, brassMat, 12);
      }
    } else if (hasTrundle) {
      addBox(root, w - 0.04, 0.22, d - 0.04, 0, baseY + 0.05, 0, woodMat);
      // Pulled out lower trundle tray forward
      addBox(root, w - 0.16, 0.11, 0.72, 0, 0.13, 0.42, woodMat);
      addBox(root, w - 0.22, 0.07, 0.66, 0, 0.21, 0.42, cushionMat);
    } else {
      addBox(root, w, 0.08, d, 0, baseY, 0, woodMat);
    }
    const armY = baseY + (hasBox || hasTrundle ? 0.25 : 0.18);
    // 3-sided backrest & armrests
    addBox(root, 0.065, 0.56, d, -w / 2 + 0.032, armY + 0.1, 0, woodMat);
    addBox(root, 0.065, 0.56, d, w / 2 - 0.032, armY + 0.1, 0, woodMat);
    addBox(root, w, 0.065, 0.065, 0, armY + 0.36, -d / 2 + 0.032, woodMat);
    if (hasCane) {
      addBox(root, w - 0.12, 0.44, 0.022, 0, armY + 0.12, -d / 2 + 0.032, caneMat);
    } else {
      for (let sx = -w / 2 + 0.14; sx <= w / 2 - 0.12; sx += 0.12) {
        addBox(root, 0.03, 0.48, 0.03, sx, armY + 0.12, -d / 2 + 0.032, woodMat);
      }
    }
    const seatTop = hasBox || hasTrundle ? baseY + 0.2 : baseY + 0.11;
    addBox(root, w - 0.14, 0.14, d - 0.1, 0, seatTop, 0.03, cushionMat);
    const bl = addCylinder(root, 0.09, 0.09, d - 0.2, -w / 2 + 0.17, seatTop + 0.13, 0.02, cushionMat, 16);
    bl.rotation.x = Math.PI / 2;
    const br = addCylinder(root, 0.09, 0.09, d - 0.2, w / 2 - 0.17, seatTop + 0.13, 0.02, cushionMat, 16);
    br.rotation.x = Math.PI / 2;
  } else if (cat === 'dining-sets') {
    const useCane = slug.includes('cane');
    if (slug.includes('round')) {
      addCylinder(root, 0.64, 0.64, 0.055, 0, 0.76, 0, woodMat, 36);
      addCylinder(root, 0.13, 0.16, 0.72, 0, 0.37, 0, woodMat, 20);
      addCylinder(root, 0.4, 0.44, 0.05, 0, 0.025, 0, woodMat, 28);
      for (let i = 0; i < 4; i++) {
        const ang = (i * Math.PI) / 2 + Math.PI / 4;
        const c = buildChairMesh(woodMat, cushionMat, caneMat, false);
        c.position.set(Math.cos(ang) * 0.72, 0, Math.sin(ang) * 0.72);
        c.lookAt(0, 0, 0);
        root.add(c);
      }
    } else {
      const is4 = slug.includes('4-seater');
      const is8 = slug.includes('8-seater');
      const tw = is4 ? 1.32 : is8 ? 2.18 : 1.82;
      const td = 0.96;
      addBox(root, tw, 0.06, td, 0, 0.76, 0, woodMat);
      for (const lx of [-tw / 2 + 0.1, tw / 2 - 0.1]) {
        for (const lz of [-td / 2 + 0.09, td / 2 - 0.09]) {
          addBox(root, 0.07, 0.74, 0.07, lx, 0.37, lz, woodMat);
        }
      }
      const sideChairs = is4 ? 2 : 3;
      for (let i = 0; i < sideChairs; i++) {
        const cx = -tw / 2 + ((i + 0.5) / sideChairs) * tw;
        const cBack = buildChairMesh(woodMat, cushionMat, caneMat, useCane);
        cBack.position.set(cx, 0, -td / 2 - 0.24);
        root.add(cBack);
        if (!is8) {
          const cFront = buildChairMesh(woodMat, cushionMat, caneMat, useCane);
          cFront.position.set(cx, 0, td / 2 + 0.24);
          cFront.rotation.y = Math.PI;
          root.add(cFront);
        }
      }
      if (is8) {
        // Bench on front side + 2 head chairs
        const bench = new THREE.Group();
        addBox(bench, tw - 0.24, 0.055, 0.38, 0, 0.45, 0, woodMat);
        addBox(bench, 0.06, 0.44, 0.34, -tw / 2 + 0.22, 0.22, 0, woodMat);
        addBox(bench, 0.06, 0.44, 0.34, tw / 2 - 0.22, 0.22, 0, woodMat);
        bench.position.set(0, 0, td / 2 + 0.28);
        root.add(bench);

        const cL = buildChairMesh(woodMat, cushionMat, caneMat, useCane);
        cL.position.set(-tw / 2 - 0.24, 0, 0);
        cL.rotation.y = Math.PI / 2;
        root.add(cL);
        const cR = buildChairMesh(woodMat, cushionMat, caneMat, useCane);
        cR.position.set(tw / 2 + 0.24, 0, 0);
        cR.rotation.y = -Math.PI / 2;
        root.add(cR);
      }
    }
  } else if (cat === 'beds') {
    const isPoster = slug.includes('poster');
    const isMinimal = slug.includes('minimal');
    const isUpholstered = slug.includes('upholstered');
    const w = slug.includes('queen') ? 1.62 : 1.88;
    const l = 2.12;
    const baseH = isMinimal ? 0.22 : 0.34;

    addBox(root, w, baseH, l, 0, baseH / 2 + 0.04, 0, woodMat);
    if (!isMinimal) {
      for (const lx of [-w / 2 + 0.08, w / 2 - 0.08]) {
        for (const lz of [-l / 2 + 0.08, l / 2 - 0.08]) {
          addBox(root, 0.08, 0.1, 0.08, lx, 0.05, lz, woodMat);
        }
      }
    }
    // Mattress + pillows
    addBox(root, w - 0.1, 0.22, l - 0.12, 0, baseH + 0.14, 0.03, cushionMat);
    addBox(root, (w - 0.28) / 2, 0.1, 0.38, -w * 0.22, baseH + 0.28, -l / 2 + 0.34, cushionMat);
    addBox(root, (w - 0.28) / 2, 0.1, 0.38, w * 0.22, baseH + 0.28, -l / 2 + 0.34, cushionMat);

    // Headboard
    const hbH = isPoster ? 1.85 : isMinimal ? 0.72 : 1.08;
    if (isPoster) {
      for (const px of [-w / 2 + 0.04, w / 2 - 0.04]) {
        for (const pz of [-l / 2 + 0.04, l / 2 - 0.04]) {
          addBox(root, 0.085, 1.95, 0.085, px, 0.975, pz, woodMat);
        }
      }
      // Canopy rails
      addBox(root, w, 0.06, 0.06, 0, 1.92, -l / 2 + 0.04, woodMat);
      addBox(root, w, 0.06, 0.06, 0, 1.92, l / 2 - 0.04, woodMat);
      addBox(root, 0.06, 0.06, l, -w / 2 + 0.04, 1.92, 0, woodMat);
      addBox(root, 0.06, 0.06, l, w / 2 - 0.04, 1.92, 0, woodMat);
      addBox(root, w - 0.08, 0.7, 0.05, 0, 0.7, -l / 2 + 0.04, woodMat);
    } else if (isUpholstered) {
      addBox(root, w + 0.06, hbH, 0.08, 0, hbH / 2 + 0.1, -l / 2 + 0.04, woodMat);
      addBox(root, w - 0.16, hbH - 0.24, 0.06, 0, hbH / 2 + 0.14, -l / 2 + 0.075, cushionMat);
    } else {
      addBox(root, w + 0.04, 0.065, 0.065, 0, hbH, -l / 2 + 0.04, woodMat);
      addBox(root, 0.075, hbH, 0.075, -w / 2 + 0.03, hbH / 2, -l / 2 + 0.04, woodMat);
      addBox(root, 0.075, hbH, 0.075, w / 2 - 0.03, hbH / 2, -l / 2 + 0.04, woodMat);
      const slats = 11;
      for (let i = 1; i < slats; i++) {
        const sx = -w / 2 + (i / slats) * w;
        addBox(root, 0.04, hbH - 0.36, 0.035, sx, hbH - (hbH - 0.36) / 2 - 0.04, -l / 2 + 0.04, woodMat);
      }
    }
  } else if (cat === 'wooden-cupboards') {
    const isSideboard = slug.includes('sideboard');
    const isCane = slug.includes('cane');
    const isGlass = slug.includes('glass') || slug.includes('arched');
    const w = isSideboard ? 1.75 : 1.06;
    const h = isSideboard ? 0.86 : 1.92;
    const d = 0.5;

    addBox(root, w, h - 0.12, d, 0, (h - 0.12) / 2 + 0.12, 0, woodMat);
    for (const lx of [-w / 2 + 0.07, w / 2 - 0.07]) {
      for (const lz of [-d / 2 + 0.07, d / 2 - 0.07]) {
        addBox(root, 0.06, 0.14, 0.06, lx, 0.07, lz, woodMat);
      }
    }
    if (isSideboard) {
      for (let i = 0; i < 4; i++) {
        const px = -w / 2 + ((i + 0.5) / 4) * w;
        addBox(root, w / 4 - 0.04, h - 0.24, 0.02, px, (h + 0.12) / 2, d / 2 + 0.008, woodMat);
        addCylinder(root, 0.015, 0.015, 0.025, px, (h + 0.12) / 2 + 0.12, d / 2 + 0.022, brassMat, 10);
      }
    } else if (isGlass) {
      // Top glazed display section + lower cupboard doors (arched pediment if arched)
      if (slug.includes('arched')) {
        addCylinder(root, w / 2, w / 2, d, 0, h - 0.14, 0, woodMat, 24).rotation.x = Math.PI / 2;
      }
      addBox(root, w - 0.18, 0.96, 0.02, 0, 1.32, d / 2 + 0.008, glassMat);
      addBox(root, 0.03, 0.98, 0.03, 0, 1.32, d / 2 + 0.015, woodMat);
      addCylinder(root, 0.014, 0.014, 0.08, -0.06, 1.12, d / 2 + 0.03, brassMat, 10);
      addCylinder(root, 0.014, 0.014, 0.08, 0.06, 1.12, d / 2 + 0.03, brassMat, 10);
      addCylinder(root, 0.014, 0.014, 0.06, -0.06, 0.52, d / 2 + 0.03, brassMat, 10);
      addCylinder(root, 0.014, 0.014, 0.06, 0.06, 0.52, d / 2 + 0.03, brassMat, 10);
    } else {
      const panelMat = isCane ? caneMat : woodMat;
      addBox(root, w / 2 - 0.08, h - 0.28, 0.02, -w / 4, (h + 0.1) / 2, d / 2 + 0.008, panelMat);
      addBox(root, w / 2 - 0.08, h - 0.28, 0.02, w / 4, (h + 0.1) / 2, d / 2 + 0.008, panelMat);
      addCylinder(root, 0.016, 0.016, 0.1, -0.06, h / 2, d / 2 + 0.025, brassMat, 10);
      addCylinder(root, 0.016, 0.016, 0.1, 0.06, h / 2, d / 2 + 0.025, brassMat, 10);
    }
  } else if (cat === 'wooden-wardrobes') {
    const isSliding = slug.includes('sliding');
    const doors = slug.includes('4-door') ? 4 : slug.includes('2-door') || isSliding ? 2 : 3;
    const hasLoft = slug.includes('loft');
    const isCane = slug.includes('cane');
    const w = doors === 4 ? 2.1 : isSliding ? 1.88 : doors === 2 ? 1.16 : 1.62;
    const h = hasLoft ? 2.3 : 2.02;
    const d = 0.62;

    addBox(root, w, h - 0.08, d, 0, h / 2, 0, woodMat);
    addBox(root, w + 0.06, 0.06, d + 0.04, 0, h - 0.02, 0.01, woodMat);
    for (let i = 0; i < doors; i++) {
      const dx = -w / 2 + ((i + 0.5) / doors) * w;
      const doorH = hasLoft ? h - 0.65 : h - 0.35;
      const doorMat = isCane ? caneMat : woodMat;
      const zOffset = isSliding && i === 1 ? 0.032 : 0.01;
      addBox(root, w / doors - (isSliding ? -0.02 : 0.04), doorH, 0.025, dx, doorH / 2 + 0.28, d / 2 + zOffset, doorMat);
      addCylinder(
        root,
        0.012,
        0.012,
        isSliding ? 0.42 : 0.22,
        dx + (i % 2 === 0 ? (isSliding ? -w * 0.21 : 0.12) : isSliding ? w * 0.21 : -0.12),
        h * 0.45,
        d / 2 + zOffset + 0.022,
        brassMat,
        10
      );
      if (hasLoft) {
        addBox(root, w / doors - 0.04, 0.42, 0.025, dx, h - 0.26, d / 2 + 0.01, woodMat);
      }
    }
  } else if (cat === 'tables-and-chairs') {
    if (slug.includes('armchair')) {
      const ch = buildChairMesh(woodMat, cushionMat, caneMat, false);
      ch.scale.set(1.25, 1.05, 1.25);
      addBox(ch, 0.06, 0.045, 0.44, -0.24, 0.63, 0.02, woodMat);
      addBox(ch, 0.06, 0.045, 0.44, 0.24, 0.63, 0.02, woodMat);
      root.add(ch);
    } else if (slug.includes('rocking')) {
      const rk = buildChairMesh(woodMat, cushionMat, caneMat, true);
      rk.position.y = 0.06;
      addBox(rk, 0.05, 0.045, 0.72, -0.23, -0.02, 0, woodMat);
      addBox(rk, 0.05, 0.045, 0.72, 0.23, -0.02, 0, woodMat);
      addBox(rk, 0.06, 0.04, 0.46, -0.24, 0.63, 0.01, woodMat);
      addBox(rk, 0.06, 0.04, 0.46, 0.24, 0.63, 0.01, woodMat);
      root.add(rk);
    } else if (slug.includes('pair') || slug.includes('madras')) {
      const c1 = buildChairMesh(woodMat, cushionMat, caneMat, false);
      c1.position.set(-0.34, 0, 0);
      c1.rotation.y = 0.2;
      root.add(c1);
      const c2 = buildChairMesh(woodMat, cushionMat, caneMat, false);
      c2.position.set(0.34, 0, 0);
      c2.rotation.y = -0.2;
      root.add(c2);
    } else {
      const isExec = slug.includes('executive');
      const tw = isExec ? 1.62 : 1.32;
      const td = 0.72;
      addBox(root, tw, 0.06, td, 0, 0.76, 0, woodMat);
      for (const lx of [-tw / 2 + 0.08, tw / 2 - 0.08]) {
        for (const lz of [-td / 2 + 0.08, td / 2 - 0.08]) {
          addBox(root, 0.06, 0.74, 0.06, lx, 0.37, lz, woodMat);
        }
      }
      if (isExec) {
        addBox(root, 0.46, 0.68, td - 0.08, tw / 2 - 0.26, 0.38, 0, woodMat);
        for (const dy of [0.56, 0.38, 0.2]) {
          addCylinder(root, 0.015, 0.015, 0.025, tw / 2 - 0.26, dy, td / 2 - 0.02, brassMat, 10);
        }
      } else {
        addBox(root, tw - 0.16, 0.14, td - 0.1, 0, 0.66, 0, woodMat);
        addCylinder(root, 0.016, 0.016, 0.025, -tw * 0.24, 0.66, td / 2 - 0.03, brassMat, 10);
        addCylinder(root, 0.016, 0.016, 0.025, tw * 0.24, 0.66, td / 2 - 0.03, brassMat, 10);
        const deskChair = buildChairMesh(woodMat, cushionMat, caneMat, false);
        deskChair.position.set(0, 0, td / 2 + 0.28);
        deskChair.rotation.y = Math.PI;
        root.add(deskChair);
      }
    }
  } else {
    // 10. Other Furniture
    if (slug.includes('bookshelf')) {
      const w = 0.96;
      const d = 0.38;
      const h = 1.9;
      addBox(root, 0.05, h, d, -w / 2 + 0.025, h / 2, 0, woodMat);
      addBox(root, 0.05, h, d, w / 2 - 0.025, h / 2, 0, woodMat);
      addBox(root, w, h, 0.03, 0, h / 2, -d / 2 + 0.015, woodMat);
      addBox(root, w, 0.52, d - 0.02, 0, 0.26, 0, woodMat);
      for (const sy of [0.62, 0.96, 1.3, 1.62, 1.88]) {
        addBox(root, w - 0.04, 0.035, d - 0.02, 0, sy, 0, woodMat);
      }
    } else if (slug.includes('tv') || slug.includes('media')) {
      const w = 1.76;
      addBox(root, w, 0.42, 0.48, 0, 0.35, 0, woodMat);
      addBox(root, w + 0.04, 0.045, 0.5, 0, 0.57, 0, woodMat);
      for (const lx of [-w / 2 + 0.1, w / 2 - 0.1]) {
        for (const lz of [-0.18, 0.18]) {
          addBox(root, 0.055, 0.14, 0.055, lx, 0.07, lz, woodMat);
        }
      }
      addCylinder(root, 0.016, 0.016, 0.025, -w * 0.35, 0.35, 0.25, brassMat, 10);
      addCylinder(root, 0.016, 0.016, 0.025, w * 0.35, 0.35, 0.25, brassMat, 10);
    } else if (slug.includes('mandir')) {
      addBox(root, 0.88, 0.42, 0.48, 0, 0.21, 0, woodMat);
      addCylinder(root, 0.016, 0.016, 0.025, 0, 0.26, 0.25, brassMat, 10);
      // Sanctum pillars + back + stepped roof + brass finial
      addBox(root, 0.84, 0.85, 0.04, 0, 0.84, -0.22, woodMat);
      addCylinder(root, 0.032, 0.036, 0.85, -0.37, 0.84, 0.19, woodMat, 12);
      addCylinder(root, 0.032, 0.036, 0.85, 0.37, 0.84, 0.19, woodMat, 12);
      addBox(root, 0.92, 0.08, 0.52, 0, 1.28, 0, woodMat);
      addBox(root, 0.62, 0.14, 0.38, 0, 1.38, 0, woodMat);
      addCylinder(root, 0.01, 0.07, 0.22, 0, 1.56, 0, brassMat, 16);
    } else if (slug.includes('chest')) {
      const w = 1.08;
      const h = 0.88;
      const d = 0.44;
      addBox(root, w, h - 0.12, d, 0, (h - 0.12) / 2 + 0.12, 0, woodMat);
      for (const lx of [-w / 2 + 0.08, w / 2 - 0.08]) {
        for (const lz of [-d / 2 + 0.06, d / 2 - 0.06]) {
          addBox(root, 0.06, 0.12, 0.06, lx, 0.06, lz, woodMat);
        }
      }
      for (let row = 0; row < 3; row++) {
        for (let col = 0; col < 3; col++) {
          const dx = (col - 1) * 0.33;
          const dy = 0.25 + row * 0.22;
          addBox(root, 0.29, 0.18, 0.025, dx, dy, d / 2 + 0.01, row % 2 === 1 && col === 1 ? caneMat : woodMat);
          addCylinder(root, 0.014, 0.014, 0.025, dx, dy, d / 2 + 0.026, brassMat, 10);
        }
      }
    } else if (slug.includes('shoe')) {
      const w = 1.18;
      addBox(root, w, 0.46, 0.4, 0, 0.28, 0, woodMat);
      addBox(root, w - 0.06, 0.07, 0.36, 0, 0.54, 0, cushionMat);
      for (const lx of [-w / 2 + 0.07, w / 2 - 0.07]) {
        for (const lz of [-0.15, 0.15]) {
          addBox(root, 0.05, 0.08, 0.05, lx, 0.04, lz, woodMat);
        }
      }
    } else {
      // Console & bench
      addBox(root, 1.32, 0.05, 0.4, 0, 0.82, 0, woodMat);
      addBox(root, 1.24, 0.14, 0.36, 0, 0.72, 0, woodMat);
      addBox(root, 1.14, 0.11, 0.02, 0, 0.72, 0.18, caneMat);
      for (const lx of [-0.6, 0.6]) {
        for (const lz of [-0.16, 0.16]) {
          addBox(root, 0.048, 0.8, 0.048, lx, 0.4, lz, woodMat);
        }
      }
      // Tuck-under bench
      addBox(root, 1.02, 0.05, 0.36, 0, 0.44, 0.22, woodMat);
      addBox(root, 0.05, 0.42, 0.32, -0.45, 0.21, 0.22, woodMat);
      addBox(root, 0.05, 0.42, 0.32, 0.45, 0.21, 0.22, woodMat);
    }
  }

  return root;
}

export function Furniture3DViewer({
  product,
  selectedColorHex,
  selectedColorName,
}: Furniture3DViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const woodMatRef = useRef<THREE.MeshStandardMaterial | null>(null);

  const [autoRotate, setAutoRotate] = useState(true);
  const [webglReady, setWebglReady] = useState(true);
  const [activePreset, setActivePreset] = useState<CameraPreset>('iso');
  const [fallbackYaw, setFallbackYaw] = useState(-28);

  const activeHex = useMemo(
    () => selectedColorHex || product.colors[0]?.hex || '#A6754B',
    [selectedColorHex, product.colors]
  );

  // Sync live finish color update onto 3D wood material without rebuilding geometry
  useEffect(() => {
    const mat = woodMatRef.current;
    if (!mat) return;
    const prevMap = mat.map;
    mat.map = createWoodTexture(activeHex);
    mat.needsUpdate = true;
    prevMap?.dispose();
  }, [activeHex]);

  // Sync auto-rotate toggle
  useEffect(() => {
    if (controlsRef.current) {
      controlsRef.current.autoRotate = autoRotate;
    }
  }, [autoRotate]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      const testCanvas = document.createElement('canvas');
      const gl =
        testCanvas.getContext('webgl2') ||
        testCanvas.getContext('webgl') ||
        testCanvas.getContext('experimental-webgl');
      if (!gl) {
        setWebglReady(false);
        return;
      }
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      setWebglReady(false);
      return;
    }

    setWebglReady(true);
    const width = container.clientWidth || 640;
    const height = container.clientHeight || 480;

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#FAF4EC');

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 40);
    camera.position.set(2.55, 1.65, 2.75);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.minDistance = 1.4;
    controls.maxDistance = 6.2;
    controls.maxPolarAngle = Math.PI / 2 - 0.04;
    controls.autoRotate = autoRotate;
    controls.autoRotateSpeed = 1.15;
    controls.target.set(0, 0.52, 0);
    controls.update();
    controlsRef.current = controls;

    // Warm sunlit gallery 3-point lighting
    const hemi = new THREE.HemisphereLight('#FFF8EE', '#C7B094', 1.15);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#FFF3E0', 1.65);
    keyLight.position.set(3.5, 5.2, 4.0);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 15;
    const d = 2.6;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight('#FFF3E3', 0.92);
    fillLight.position.set(-2.8, 2.2, 3.2);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight('#EFE3D2', 0.65);
    rimLight.position.set(-3.0, 2.6, -3.2);
    scene.add(rimLight);

    // Shadow-catching studio plinth
    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(2.8, 48),
      new THREE.ShadowMaterial({ opacity: 0.16 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    const ringGeo = new THREE.RingGeometry(1.42, 1.44, 64);
    const ringMat = new THREE.MeshBasicMaterial({
      color: '#DEC9AD',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.55,
    });
    const plinthRing = new THREE.Mesh(ringGeo, ringMat);
    plinthRing.rotation.x = -Math.PI / 2;
    plinthRing.position.y = 0.002;
    scene.add(plinthRing);

    // Shared Studio Materials
    const woodMat = new THREE.MeshStandardMaterial({
      map: createWoodTexture(activeHex),
      roughness: 0.48,
      metalness: 0.04,
    });
    woodMatRef.current = woodMat;

    const cushionMat = new THREE.MeshStandardMaterial({
      color: '#F4EDE2',
      roughness: 0.85,
      metalness: 0.0,
    });
    const brassMat = new THREE.MeshStandardMaterial({
      color: '#D4AF37',
      roughness: 0.28,
      metalness: 0.82,
    });
    const caneMat = new THREE.MeshStandardMaterial({
      color: '#D2AE7D',
      roughness: 0.72,
      metalness: 0.02,
    });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: '#E9F2F0',
      roughness: 0.1,
      metalness: 0.05,
      transparent: true,
      opacity: 0.4,
    });

    const modelGroup = buildProduct3DModel(
      product,
      woodMat,
      cushionMat,
      brassMat,
      caneMat,
      glassMat
    );

    // Center & auto-fit scale nicely inside the studio circle
    const box = new THREE.Box3().setFromObject(modelGroup);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const maxDim = Math.max(size.x, size.y, size.z, 0.5);
    const fitScale = 2.1 / maxDim;
    modelGroup.scale.setScalar(fitScale);
    modelGroup.position.set(-center.x * fitScale, -box.min.y * fitScale, -center.z * fitScale);
    scene.add(modelGroup);

    controls.target.set(0, (size.y * fitScale) / 2.1, 0);
    controls.update();

    let animFrame = 0;
    const renderLoop = () => {
      animFrame = requestAnimationFrame(renderLoop);
      controls.update();
      renderer.render(scene, camera);
    };
    renderLoop();

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 640;
      const h = container.clientHeight || 480;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animFrame);
      window.removeEventListener('resize', handleResize);
      controls.dispose();
      renderer.dispose();
      woodMat.map?.dispose();
      woodMat.dispose();
      cushionMat.dispose();
      brassMat.dispose();
      caneMat.dispose();
      glassMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      woodMatRef.current = null;
      controlsRef.current = null;
      cameraRef.current = null;
    };
    // Rebuild 3D geometry only when product changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product.id]);

  const applyCameraPreset = (preset: CameraPreset) => {
    setActivePreset(preset);
    if (!webglReady) {
      setFallbackYaw(preset === 'front' ? 0 : preset === 'side' ? 90 : preset === 'top' ? 180 : -28);
      return;
    }

    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    if (!cam || !ctrl) return;

    const targetY = ctrl.target.y;
    switch (preset) {
      case 'front':
        cam.position.set(0, targetY + 0.55, 3.25);
        break;
      case 'side':
        cam.position.set(3.25, targetY + 0.55, 0);
        break;
      case 'top':
        cam.position.set(0, 3.6, 0.75);
        break;
      case 'iso':
      default:
        cam.position.set(2.55, 1.65, 2.75);
        break;
    }
    ctrl.update();
  };

  return (
    <div className="relative aspect-[4/3] w-full rounded-2xl overflow-hidden bg-[#FAF4EC] border border-[#E5D5C1] shadow-card select-none">
      {webglReady ? (
        <div
          ref={containerRef}
          aria-label={`Interactive 3D view of ${product.name}`}
          className="w-full h-full cursor-grab active:cursor-grabbing"
        />
      ) : (
        /* Graceful fallback for environments without WebGL */
        <div
          aria-label={`3D dimension studio preview for ${product.name}`}
          className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-[#FAF4EC]"
        >
          <div
            style={{
              transform: `perspective(800px) rotateY(${fallbackYaw}deg) rotateX(6deg)`,
              borderColor: activeHex,
            }}
            className="w-48 h-36 rounded-2xl border-4 bg-white shadow-elevated flex flex-col items-center justify-center p-3 transition-transform duration-500"
          >
            <img
              src={product.images[0]}
              alt={product.name}
              className="w-full h-full object-cover rounded-lg"
            />
          </div>
          <p className="mt-4 text-xs font-medium text-[#5B3826]">
            Interactive 3D Dimension Studio ({selectedColorName || product.colors[0]?.name})
          </p>
        </div>
      )}

      {/* Top Left Hint */}
      <div className="absolute top-3 left-3 flex items-center gap-2 pointer-events-none">
        <span className="px-3 py-1 rounded-full bg-white/90 backdrop-blur-sm border border-[#E5D5C1] text-[10px] font-semibold uppercase tracking-wider text-[#2E1B10] shadow-sm">
          Drag to Rotate 360° · Scroll to Zoom
        </span>
      </div>

      {/* Top Right Spec Chip */}
      <div className="absolute top-3 right-3 hidden sm:flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/90 backdrop-blur-sm border border-[#E5D5C1] text-[11px] font-medium text-[#5B3826] shadow-sm pointer-events-none">
        <Ruler className="w-3 h-3 text-[#845326]" />
        <span>{product.dimensions}</span>
      </div>

      {/* Bottom Interactive Controls Toolbar */}
      <div className="absolute inset-x-3 bottom-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 bg-white/95 backdrop-blur-sm border border-[#E5D5C1] rounded-full p-1 shadow-sm">
          {(['iso', 'front', 'side', 'top'] as const).map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => applyCameraPreset(preset)}
              className={cn(
                'px-2.5 py-1 rounded-full text-[11px] font-medium capitalize transition-colors',
                activePreset === preset
                  ? 'bg-[#3B2213] text-[#FAF5EE]'
                  : 'text-[#432E21] hover:bg-[#FAF4EC]'
              )}
            >
              {preset === 'iso' ? '3/4 View' : preset}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setAutoRotate((prev) => !prev)}
            aria-label={autoRotate ? 'Pause 3D rotation' : 'Play 3D rotation'}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white/95 hover:bg-white border border-[#E5D5C1] text-[11px] font-semibold text-[#2E1B10] shadow-sm transition-colors"
          >
            {autoRotate ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
            <span>{autoRotate ? 'Pause' : 'Spin'}</span>
          </button>
          <button
            type="button"
            onClick={() => applyCameraPreset('iso')}
            aria-label="Reset 3D camera"
            className="p-2 rounded-full bg-white/95 hover:bg-white border border-[#E5D5C1] text-[#2E1B10] shadow-sm transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
