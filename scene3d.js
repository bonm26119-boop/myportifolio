/**
 * ==============================================================================
 * 3D BACKGROUND SCENE (Three.js ES Module)
 * Author: Bonsa Ahmed (IT Student Portfolio)
 * Description: Real-time Three.js background featuring floating low-poly shapes
 *              and a particle field driven by CSS theme variables. Falls back
 *              cleanly to the 2D canvas background if WebGL or Three.js fails.
 * ==============================================================================
 */

// Claim ownership synchronously before script.js fallback timeout fires
if (window.__scene3dState !== 'fallback') {
  window.__scene3dState = 'loading';
}

const THREE_MODULE_URL = 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
const MAX_PIXEL_RATIO = 1.5;

function triggerFallback(reason, error) {
  if (error) {
    console.warn(`[scene3d] Falling back to 2D canvas background: ${reason}`, error);
  } else {
    console.warn(`[scene3d] Falling back to 2D canvas background: ${reason}`);
  }
  const canvas3d = document.getElementById('scene-3d-canvas');
  if (canvas3d) canvas3d.hidden = true;
  if (window.__scene3dState !== 'fallback') {
    window.__scene3dState = 'fallback';
  }
  if (typeof window.startScene2DFallback === 'function') {
    window.startScene2DFallback();
  }
}

function isWebGLAvailable() {
  try {
    const testCanvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
      (testCanvas.getContext('webgl2') ||
        testCanvas.getContext('webgl') ||
        testCanvas.getContext('experimental-webgl'))
    );
  } catch {
    return false;
  }
}

function readThemePalette() {
  const styles = getComputedStyle(document.documentElement);
  const theme = document.documentElement.getAttribute('data-theme') || 'dark';
  const primary = styles.getPropertyValue('--color-primary').trim() || (theme === 'light' ? '#4f46e5' : '#6366f1');
  const accent = styles.getPropertyValue('--color-accent').trim() || (theme === 'light' ? '#0284c7' : '#06b6d4');
  return { theme, primary, accent };
}

function disposeObjectResources(group) {
  if (!group) return;
  const geometries = new Set();
  const materials = new Set();

  group.traverse((obj) => {
    if (obj.geometry) geometries.add(obj.geometry);
    if (obj.material) {
      if (Array.isArray(obj.material)) {
        obj.material.forEach((mat) => materials.add(mat));
      } else {
        materials.add(obj.material);
      }
    }
  });

  geometries.forEach((geo) => geo.dispose());
  materials.forEach((mat) => mat.dispose());
}

async function initBackgroundScene3D() {
  if (window.__scene3dState === 'fallback') return;

  const canvas = document.getElementById('scene-3d-canvas');
  const heroCanvas = document.getElementById('hero-3d-canvas');
  const fallbackCanvas = document.getElementById('scene-canvas');
  if (!canvas) {
    if (heroCanvas) heroCanvas.hidden = true;
    triggerFallback('#scene-3d-canvas element not found');
    return;
  }

  let THREE;
  try {
    THREE = await import(THREE_MODULE_URL);
  } catch (error) {
    if (heroCanvas) heroCanvas.hidden = true;
    triggerFallback('Unable to load Three.js module from CDN', error);
    return;
  }

  if (window.__scene3dState === 'fallback') return;

  if (!isWebGLAvailable()) {
    if (heroCanvas) heroCanvas.hidden = true;
    triggerFallback('WebGL is not supported or is disabled');
    return;
  }

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'low-power'
    });
  } catch (error) {
    if (heroCanvas) heroCanvas.hidden = true;
    triggerFallback('WebGLRenderer initialization failed', error);
    return;
  }

  // Mark active and make sure 2D fallback canvas stays hidden
  window.__scene3dState = 'active';
  if (fallbackCanvas) fallbackCanvas.hidden = true;
  canvas.hidden = false;

  // Initialize hero 3D object independently on its own canvas
  initHeroObject3D(THREE);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(52, window.innerWidth / Math.max(window.innerHeight, 1), 0.1, 100);
  camera.position.set(0, 0, 18);

  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const coarsePointerQuery = window.matchMedia('(pointer: coarse)');

  let isCompactTier = isMobileTier();
  let palette = readThemePalette();
  let animationFrameId = 0;
  let lastTimestamp = 0;
  let elapsed = 0;
  let destroyed = false;

  const targetPointer = { x: 0, y: 0 };
  const smoothPointer = { x: 0, y: 0 };
  let targetScroll = getScrollProgress();
  let smoothScroll = targetScroll;
  let lastBlobOffset = -1;

  function applyBlobParallax(progress) {
    if (reducedMotionQuery.matches || isCompactTier) {
      if (lastBlobOffset !== 0) {
        document.documentElement.style.setProperty('--blob-1-y', '0px');
        document.documentElement.style.setProperty('--blob-2-y', '0px');
        lastBlobOffset = 0;
      }
      return;
    }

    const rounded = Math.round(progress * 1000) / 1000;
    if (Math.abs(rounded - lastBlobOffset) < 0.002) return;
    lastBlobOffset = rounded;

    // Subtle opposing vertical drift behind content
    document.documentElement.style.setProperty('--blob-1-y', `${(rounded * 85).toFixed(1)}px`);
    document.documentElement.style.setProperty('--blob-2-y', `${(-rounded * 70).toFixed(1)}px`);
  }

  const rootGroup = new THREE.Group();
  scene.add(rootGroup);

  const shapesGroup = new THREE.Group();
  const particlesGroup = new THREE.Group();
  rootGroup.add(shapesGroup, particlesGroup);

  // Subtle lights for low-poly translucent faces
  const ambientLight = new THREE.AmbientLight(0xffffff, palette.theme === 'light' ? 0.9 : 0.55);
  const keyLight = new THREE.DirectionalLight(palette.primary, palette.theme === 'light' ? 1.15 : 1.35);
  keyLight.position.set(10, 12, 14);
  const rimLight = new THREE.DirectionalLight(palette.accent, palette.theme === 'light' ? 0.95 : 1.2);
  rimLight.position.set(-12, -6, 10);
  scene.add(ambientLight, keyLight, rimLight);

  let floatingShapes = [];

  function isMobileTier() {
    return coarsePointerQuery.matches || window.innerWidth < 768;
  }

  function getScrollProgress() {
    const maxScroll = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
    return Math.min(1, Math.max(0, window.scrollY / maxScroll));
  }

  function createShapeGeometry(kind) {
    switch (kind) {
      case 'icosahedron':
        return new THREE.IcosahedronGeometry(1.15, 0);
      case 'octahedron':
        return new THREE.OctahedronGeometry(1.0, 0);
      case 'tetrahedron':
        return new THREE.TetrahedronGeometry(1.05, 0);
      case 'dodecahedron':
        return new THREE.DodecahedronGeometry(0.95, 0);
      default:
        return new THREE.TorusGeometry(0.85, 0.24, 8, 22);
    }
  }

  function buildFloatingShapes() {
    disposeObjectResources(shapesGroup);
    shapesGroup.clear();
    floatingShapes = [];

    const isLight = palette.theme === 'light';
    const primaryColor = new THREE.Color(palette.primary);
    const accentColor = new THREE.Color(palette.accent);

    const presets = isCompactTier
      ? [
          { kind: 'icosahedron', pos: [-5.8, 3.6, -4.5], scale: 1.05, color: primaryColor },
          { kind: 'octahedron', pos: [5.9, -2.5, -5.5], scale: 0.95, color: accentColor },
          { kind: 'tetrahedron', pos: [-4.6, -5.8, -6.5], scale: 0.9, color: accentColor },
          { kind: 'torus', pos: [4.8, 5.2, -7.2], scale: 0.85, color: primaryColor },
          { kind: 'dodecahedron', pos: [0.4, -7.5, -8.5], scale: 0.8, color: primaryColor }
        ]
      : [
          { kind: 'icosahedron', pos: [-9.8, 4.8, -4.5], scale: 1.25, color: primaryColor },
          { kind: 'octahedron', pos: [10.2, 3.4, -6.0], scale: 1.1, color: accentColor },
          { kind: 'tetrahedron', pos: [-8.4, -4.9, -5.5], scale: 1.05, color: accentColor },
          { kind: 'torus', pos: [8.8, -5.2, -7.0], scale: 1.0, color: primaryColor },
          { kind: 'dodecahedron', pos: [-13.5, -0.4, -9.5], scale: 1.15, color: primaryColor },
          { kind: 'icosahedron', pos: [13.2, -0.6, -9.0], scale: 0.95, color: accentColor },
          { kind: 'octahedron', pos: [-3.2, 7.6, -8.5], scale: 0.85, color: accentColor },
          { kind: 'tetrahedron', pos: [3.8, -7.4, -7.8], scale: 0.9, color: primaryColor },
          { kind: 'torus', pos: [-1.4, -2.8, -11.5], scale: 1.3, color: primaryColor },
          { kind: 'dodecahedron', pos: [2.6, 4.4, -12.0], scale: 1.05, color: accentColor }
        ];

    presets.forEach((preset, index) => {
      const geometry = createShapeGeometry(preset.kind);
      const wireGeometry = new THREE.EdgesGeometry(geometry);

      const fillMaterial = new THREE.MeshStandardMaterial({
        color: preset.color,
        roughness: 0.45,
        metalness: 0.25,
        flatShading: true,
        transparent: true,
        opacity: isLight ? 0.14 : 0.16
      });

      const wireMaterial = new THREE.LineBasicMaterial({
        color: preset.color,
        transparent: true,
        opacity: isLight ? 0.48 : 0.55
      });

      const holder = new THREE.Group();
      const mesh = new THREE.Mesh(geometry, fillMaterial);
      const wireframe = new THREE.LineSegments(wireGeometry, wireMaterial);
      holder.add(mesh, wireframe);

      holder.position.set(preset.pos[0], preset.pos[1], preset.pos[2]);
      holder.scale.setScalar(preset.scale);
      holder.rotation.set(index * 0.7, index * 1.1, index * 0.4);

      shapesGroup.add(holder);
      floatingShapes.push({
        object: holder,
        baseY: preset.pos[1],
        speedX: (index % 2 === 0 ? 1 : -1) * (0.09 + (index % 3) * 0.03),
        speedY: (index % 3 === 0 ? -1 : 1) * (0.12 + (index % 4) * 0.025),
        bobSpeed: 0.55 + (index % 4) * 0.12,
        bobAmp: 0.35 + (index % 3) * 0.12,
        phase: index * 1.35
      });
    });
  }

  function buildParticleField() {
    disposeObjectResources(particlesGroup);
    particlesGroup.clear();

    const isLight = palette.theme === 'light';
    const count = isCompactTier ? 85 : 220;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);

    const primaryColor = new THREE.Color(palette.primary);
    const accentColor = new THREE.Color(palette.accent);
    const spreadX = isCompactTier ? 24 : 36;
    const spreadY = isCompactTier ? 22 : 26;
    const spreadZ = 22;

    for (let i = 0; i < count; i += 1) {
      const i3 = i * 3;
      positions[i3] = (Math.random() - 0.5) * spreadX;
      positions[i3 + 1] = (Math.random() - 0.5) * spreadY;
      positions[i3 + 2] = (Math.random() - 0.5) * spreadZ - 5;

      const mix = i % 2 === 0 ? primaryColor : accentColor;
      colors[i3] = mix.r;
      colors[i3 + 1] = mix.g;
      colors[i3 + 2] = mix.b;
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const material = new THREE.PointsMaterial({
      size: isCompactTier ? 0.14 : 0.12,
      vertexColors: true,
      transparent: true,
      opacity: isLight ? 0.6 : 0.78,
      depthWrite: false,
      sizeAttenuation: true,
      blending: isLight ? THREE.NormalBlending : THREE.AdditiveBlending
    });

    const points = new THREE.Points(geometry, material);
    particlesGroup.add(points);
  }

  function updateLights() {
    const isLight = palette.theme === 'light';
    ambientLight.intensity = isLight ? 0.9 : 0.55;
    keyLight.color.set(palette.primary);
    keyLight.intensity = isLight ? 1.15 : 1.35;
    rimLight.color.set(palette.accent);
    rimLight.intensity = isLight ? 0.95 : 1.2;
  }

  function rebuildScene() {
    palette = readThemePalette();
    updateLights();
    buildFloatingShapes();
    buildParticleField();
    renderSingleFrame();
  }

  function applyResize() {
    if (destroyed) return;
    const width = window.innerWidth;
    const height = Math.max(window.innerHeight, 1);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();

    const nextCompactTier = isMobileTier();
    if (nextCompactTier !== isCompactTier) {
      isCompactTier = nextCompactTier;
      buildFloatingShapes();
      buildParticleField();
    }

    renderSingleFrame();
  }

  function updateTransforms(delta) {
    if (reducedMotionQuery.matches) {
      camera.position.set(0, 0, 18);
      camera.lookAt(0, 0, -4);
      particlesGroup.rotation.set(0, 0, 0);
      shapesGroup.position.set(0, 0, 0);
      shapesGroup.rotation.set(0, 0, 0);
      applyBlobParallax(0);
      return;
    }

    const lerpFactor = Math.min(1, delta * 3.5);
    smoothPointer.x += (targetPointer.x - smoothPointer.x) * lerpFactor;
    smoothPointer.y += (targetPointer.y - smoothPointer.y) * lerpFactor;
    smoothScroll += (targetScroll - smoothScroll) * lerpFactor;

    const parallaxStrength = isCompactTier ? 0.35 : 1;
    const pointerX = isCompactTier ? 0 : smoothPointer.x;
    const pointerY = isCompactTier ? 0 : smoothPointer.y;
    const scrollX = isCompactTier ? 0 : Math.sin(smoothScroll * Math.PI * 1.5) * 0.65;

    camera.position.x = pointerX * 1.15 + scrollX;
    camera.position.y = -pointerY * 0.75 - smoothScroll * 2.1 * parallaxStrength;
    camera.position.z = 18 - smoothScroll * 2.4 * parallaxStrength;
    camera.lookAt(0, -smoothScroll * 0.9 * parallaxStrength, -4);

    // Distinct depth rates for foreground shapes vs. deeper particle field
    shapesGroup.position.y = smoothScroll * 2.2 * parallaxStrength;
    shapesGroup.rotation.y = smoothScroll * 0.16 * parallaxStrength;

    particlesGroup.rotation.y = elapsed * 0.025 + pointerX * 0.06 + smoothScroll * 0.12 * parallaxStrength;
    particlesGroup.rotation.x = smoothScroll * 0.22 * parallaxStrength + pointerY * 0.04;

    applyBlobParallax(smoothScroll);

    floatingShapes.forEach((entry) => {
      entry.object.rotation.x += entry.speedX * delta;
      entry.object.rotation.y += entry.speedY * delta;
      entry.object.position.y = entry.baseY + Math.sin(elapsed * entry.bobSpeed + entry.phase) * entry.bobAmp;
    });
  }

  function renderSingleFrame() {
    if (destroyed) return;
    updateTransforms(0);
    renderer.render(scene, camera);
  }

  function animate(timestamp) {
    if (destroyed || document.hidden || reducedMotionQuery.matches) {
      animationFrameId = 0;
      return;
    }

    if (!lastTimestamp) lastTimestamp = timestamp;
    const delta = Math.min((timestamp - lastTimestamp) / 1000, 0.05);
    lastTimestamp = timestamp;
    elapsed += delta;

    updateTransforms(delta);
    renderer.render(scene, camera);
    animationFrameId = window.requestAnimationFrame(animate);
  }

  function syncLoopState() {
    if (destroyed) return;
    if (reducedMotionQuery.matches || document.hidden) {
      if (animationFrameId) {
        window.cancelAnimationFrame(animationFrameId);
        animationFrameId = 0;
      }
      lastTimestamp = 0;
      if (reducedMotionQuery.matches) {
        renderSingleFrame();
      }
      return;
    }

    if (!animationFrameId) {
      lastTimestamp = 0;
      animationFrameId = window.requestAnimationFrame(animate);
    }
  }

  function destroy() {
    if (destroyed) return;
    destroyed = true;
    if (animationFrameId) {
      window.cancelAnimationFrame(animationFrameId);
      animationFrameId = 0;
    }
    window.removeEventListener('resize', applyResize);
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('scroll', onScroll);
    document.removeEventListener('visibilitychange', syncLoopState);
    reducedMotionQuery.removeEventListener('change', syncLoopState);
    coarsePointerQuery.removeEventListener('change', applyResize);
    canvas.removeEventListener('webglcontextlost', onContextLost, false);
    applyBlobParallax(0);
    themeObserver.disconnect();
    disposeObjectResources(shapesGroup);
    disposeObjectResources(particlesGroup);
    renderer.dispose();
  }

  function onPointerMove(event) {
    if (document.hidden || coarsePointerQuery.matches || reducedMotionQuery.matches) return;
    targetPointer.x = (event.clientX / Math.max(window.innerWidth, 1) - 0.5) * 2;
    targetPointer.y = (event.clientY / Math.max(window.innerHeight, 1) - 0.5) * 2;
  }

  function onScroll() {
    if (document.hidden || reducedMotionQuery.matches) return;
    targetScroll = getScrollProgress();
  }

  function onContextLost(event) {
    event.preventDefault();
    destroy();
    triggerFallback('WebGL context was lost');
  }

  const themeObserver = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      if (mutation.type === 'attributes' && mutation.attributeName === 'data-theme') {
        rebuildScene();
        break;
      }
    }
  });

  themeObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme']
  });

  canvas.addEventListener('webglcontextlost', onContextLost, false);
  window.addEventListener('resize', applyResize, { passive: true });
  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('scroll', onScroll, { passive: true });
  document.addEventListener('visibilitychange', syncLoopState);
  reducedMotionQuery.addEventListener('change', syncLoopState);
  coarsePointerQuery.addEventListener('change', applyResize);

  // Initial setup & first frame
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO));
  renderer.setSize(window.innerWidth, Math.max(window.innerHeight, 1), false);
  camera.aspect = window.innerWidth / Math.max(window.innerHeight, 1);
  camera.updateProjectionMatrix();
  buildFloatingShapes();
  buildParticleField();
  renderSingleFrame();
  syncLoopState();
}

function initHeroObject3D(THREE) {
  const canvas = document.getElementById('hero-3d-canvas');
  const heroSection = document.getElementById('home');
  const stage = document.getElementById('hero-portrait-stage');
  if (!canvas || !heroSection || !stage) return;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'low-power'
    });
  } catch (error) {
    console.warn('[scene3d] Hero WebGL initialization failed; keeping CSS orbits only.', error);
    canvas.hidden = true;
    return;
  }

  canvas.hidden = false;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 60);
  camera.position.set(0, 0, 8.2);

  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const coarsePointerQuery = window.matchMedia('(pointer: coarse)');

  let isCompactTier = isMobileTier();
  let palette = readThemePalette();
  let isHeroVisible = true;
  let animationFrameId = 0;
  let lastTimestamp = 0;
  let elapsed = 0;
  let destroyed = false;

  const targetPointer = { x: 0, y: 0 };
  const smoothPointer = { x: 0, y: 0 };
  let targetHeroScroll = getHeroScrollProgress();
  let smoothHeroScroll = targetHeroScroll;

  const rig = new THREE.Group();
  const ringPivot = new THREE.Group();
  scene.add(rig);

  // Subtle ambient + directional lights for translucent inner core
  const ambientLight = new THREE.AmbientLight(0xffffff, palette.theme === 'light' ? 0.85 : 0.55);
  const primaryLight = new THREE.DirectionalLight(palette.primary, 1.4);
  primaryLight.position.set(4, 5, 6);
  const accentLight = new THREE.DirectionalLight(palette.accent, 1.15);
  accentLight.position.set(-5, -3, 5);
  scene.add(ambientLight, primaryLight, accentLight);

  let icosaCore = null;
  let outerWire = null;
  let innerGlowWire = null;
  let orbitRing = null;
  let orbitBeacon = null;

  function isMobileTier() {
    return coarsePointerQuery.matches || window.innerWidth < 768;
  }

  function getHeroScrollProgress() {
    const height = Math.max(heroSection.offsetHeight || window.innerHeight, 1);
    return Math.min(1, Math.max(0, window.scrollY / height));
  }

  function clearHeroObjects() {
    disposeObjectResources(rig);
    rig.clear();
    ringPivot.clear();
    icosaCore = null;
    outerWire = null;
    innerGlowWire = null;
    orbitRing = null;
    orbitBeacon = null;
  }

  function buildHeroObjects() {
    clearHeroObjects();

    const isLight = palette.theme === 'light';
    const primaryColor = new THREE.Color(palette.primary);
    const accentColor = new THREE.Color(palette.accent);
    const detail = isCompactTier ? 0 : 1;

    // Translucent faceted icosahedron core behind the portrait
    const coreGeo = new THREE.IcosahedronGeometry(2.05, detail);
    const coreMat = new THREE.MeshStandardMaterial({
      color: primaryColor,
      roughness: 0.35,
      metalness: 0.4,
      flatShading: true,
      transparent: true,
      opacity: isLight ? 0.08 : 0.12
    });
    icosaCore = new THREE.Mesh(coreGeo, coreMat);

    // Primary glowing wireframe shell
    const outerSourceGeo = new THREE.IcosahedronGeometry(2.22, detail);
    const outerWireGeo = new THREE.WireframeGeometry(outerSourceGeo);
    outerSourceGeo.dispose();
    const outerWireMat = new THREE.LineBasicMaterial({
      color: primaryColor,
      transparent: true,
      opacity: isLight ? 0.52 : 0.68,
      blending: isLight ? THREE.NormalBlending : THREE.AdditiveBlending
    });
    outerWire = new THREE.LineSegments(outerWireGeo, outerWireMat);

    // Secondary crisp accent edge halo
    const innerSourceGeo = new THREE.IcosahedronGeometry(2.42, 0);
    const innerWireGeo = new THREE.EdgesGeometry(innerSourceGeo);
    innerSourceGeo.dispose();
    const innerWireMat = new THREE.LineBasicMaterial({
      color: accentColor,
      transparent: true,
      opacity: isLight ? 0.32 : 0.42,
      blending: isLight ? THREE.NormalBlending : THREE.AdditiveBlending
    });
    innerGlowWire = new THREE.LineSegments(innerWireGeo, innerWireMat);

    // Orbiting torus ring + accent beacon node
    const ringSegments = isCompactTier ? 48 : 84;
    const ringGeo = new THREE.TorusGeometry(2.95, 0.032, 8, ringSegments);
    const ringMat = new THREE.MeshBasicMaterial({
      color: accentColor,
      transparent: true,
      opacity: isLight ? 0.72 : 0.88,
      blending: isLight ? THREE.NormalBlending : THREE.AdditiveBlending
    });
    orbitRing = new THREE.Mesh(ringGeo, ringMat);

    const beaconGeo = new THREE.SphereGeometry(0.11, isCompactTier ? 8 : 12, isCompactTier ? 8 : 12);
    const beaconMat = new THREE.MeshBasicMaterial({
      color: primaryColor,
      transparent: true,
      opacity: 0.95
    });
    orbitBeacon = new THREE.Mesh(beaconGeo, beaconMat);
    orbitBeacon.position.set(2.95, 0, 0);

    ringPivot.rotation.set(1.12, -0.38, 0.24);
    ringPivot.add(orbitRing, orbitBeacon);

    rig.add(icosaCore, outerWire, innerGlowWire, ringPivot);
  }

  function updateLights() {
    const isLight = palette.theme === 'light';
    ambientLight.intensity = isLight ? 0.85 : 0.55;
    primaryLight.color.set(palette.primary);
    accentLight.color.set(palette.accent);
  }

  function rebuildHeroTheme() {
    palette = readThemePalette();
    updateLights();
    buildHeroObjects();
    renderSingleFrame();
  }

  function applyResize() {
    if (destroyed) return;
    const rect = canvas.getBoundingClientRect();
    const width = Math.max(Math.round(rect.width), 1);
    const height = Math.max(Math.round(rect.height), 1);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();

    const nextCompactTier = isMobileTier();
    if (nextCompactTier !== isCompactTier) {
      isCompactTier = nextCompactTier;
      buildHeroObjects();
    }

    renderSingleFrame();
  }

  function updateTransforms(delta) {
    if (reducedMotionQuery.matches) {
      rig.position.set(0, 0, 0);
      rig.scale.setScalar(1);
      rig.rotation.set(0.2, 0.35, 0);
      ringPivot.rotation.set(1.12, -0.38, 0.24);
      if (icosaCore) icosaCore.rotation.set(0, 0, 0);
      if (outerWire) outerWire.rotation.set(0, 0, 0);
      if (innerGlowWire) innerGlowWire.rotation.set(0.15, -0.2, 0);
      return;
    }

    const lerpFactor = Math.min(1, delta * 4.5);
    smoothPointer.x += (targetPointer.x - smoothPointer.x) * lerpFactor;
    smoothPointer.y += (targetPointer.y - smoothPointer.y) * lerpFactor;
    smoothHeroScroll += (targetHeroScroll - smoothHeroScroll) * lerpFactor;

    const scrollParallax = isCompactTier ? 0 : smoothHeroScroll;
    rig.position.y = scrollParallax * 0.8;
    rig.scale.setScalar(1 - scrollParallax * 0.06);
    rig.rotation.y = smoothPointer.x * 0.28 + scrollParallax * 0.32;
    rig.rotation.x = smoothPointer.y * 0.2;

    if (icosaCore && outerWire) {
      icosaCore.rotation.y += delta * 0.16;
      icosaCore.rotation.x += delta * 0.08;
      outerWire.rotation.copy(icosaCore.rotation);
    }

    if (innerGlowWire) {
      innerGlowWire.rotation.y -= delta * 0.11;
      innerGlowWire.rotation.z += delta * 0.06;
    }

    ringPivot.rotation.z += delta * 0.42;
    ringPivot.rotation.x = 1.12 + Math.sin(elapsed * 0.55) * 0.1;
  }

  function renderSingleFrame() {
    if (destroyed) return;
    updateTransforms(0);
    renderer.render(scene, camera);
  }

  function shouldAnimate() {
    return !destroyed && !document.hidden && isHeroVisible && !reducedMotionQuery.matches;
  }

  function animate(timestamp) {
    if (!shouldAnimate()) {
      animationFrameId = 0;
      return;
    }

    if (!lastTimestamp) lastTimestamp = timestamp;
    const delta = Math.min((timestamp - lastTimestamp) / 1000, 0.05);
    lastTimestamp = timestamp;
    elapsed += delta;

    updateTransforms(delta);
    renderer.render(scene, camera);
    animationFrameId = window.requestAnimationFrame(animate);
  }

  function syncLoopState() {
    if (destroyed) return;
    if (!shouldAnimate()) {
      if (animationFrameId) {
        window.cancelAnimationFrame(animationFrameId);
        animationFrameId = 0;
      }
      lastTimestamp = 0;
      if (reducedMotionQuery.matches && isHeroVisible) {
        renderSingleFrame();
      }
      return;
    }

    if (!animationFrameId) {
      lastTimestamp = 0;
      animationFrameId = window.requestAnimationFrame(animate);
    }
  }

  function destroy() {
    if (destroyed) return;
    destroyed = true;
    if (animationFrameId) {
      window.cancelAnimationFrame(animationFrameId);
      animationFrameId = 0;
    }
    heroObserver.disconnect();
    themeObserver.disconnect();
    window.removeEventListener('resize', applyResize);
    window.removeEventListener('scroll', onHeroScroll);
    stage.removeEventListener('pointermove', onPointerMove);
    stage.removeEventListener('pointerleave', onPointerLeave);
    document.removeEventListener('visibilitychange', syncLoopState);
    reducedMotionQuery.removeEventListener('change', syncLoopState);
    coarsePointerQuery.removeEventListener('change', applyResize);
    canvas.removeEventListener('webglcontextlost', onContextLost, false);
    clearHeroObjects();
    renderer.dispose();
  }

  function onPointerMove(event) {
    if (document.hidden || coarsePointerQuery.matches || reducedMotionQuery.matches) return;
    const bounds = stage.getBoundingClientRect();
    targetPointer.x = ((event.clientX - bounds.left) / Math.max(bounds.width, 1) - 0.5) * 2;
    targetPointer.y = ((event.clientY - bounds.top) / Math.max(bounds.height, 1) - 0.5) * 2;
  }

  function onHeroScroll() {
    if (document.hidden || !isHeroVisible || isCompactTier || reducedMotionQuery.matches) return;
    targetHeroScroll = getHeroScrollProgress();
  }

  function onPointerLeave() {
    targetPointer.x = 0;
    targetPointer.y = 0;
  }

  function onContextLost(event) {
    event.preventDefault();
    destroy();
    canvas.hidden = true;
  }

  const heroObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        isHeroVisible = entry.isIntersecting;
      }
      syncLoopState();
    },
    { threshold: 0.01 }
  );

  const themeObserver = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      if (mutation.type === 'attributes' && mutation.attributeName === 'data-theme') {
        rebuildHeroTheme();
        break;
      }
    }
  });

  heroObserver.observe(heroSection);
  themeObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme']
  });

  canvas.addEventListener('webglcontextlost', onContextLost, false);
  window.addEventListener('resize', applyResize, { passive: true });
  window.addEventListener('scroll', onHeroScroll, { passive: true });
  stage.addEventListener('pointermove', onPointerMove, { passive: true });
  stage.addEventListener('pointerleave', onPointerLeave);
  document.addEventListener('visibilitychange', syncLoopState);
  reducedMotionQuery.addEventListener('change', syncLoopState);
  coarsePointerQuery.addEventListener('change', applyResize);

  buildHeroObjects();
  applyResize();
  syncLoopState();
}

initBackgroundScene3D();
