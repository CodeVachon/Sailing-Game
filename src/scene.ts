import * as THREE from "three";

export function createScene(): THREE.Scene {
  const scene = new THREE.Scene();

  // Sky gradient background
  scene.background = new THREE.Color(0x87ceeb);

  // Add fog for depth perception
  scene.fog = new THREE.Fog(0x87ceeb, 100, 500);

  return scene;
}

export function createRenderer(container: HTMLElement): THREE.WebGLRenderer {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);

  return renderer;
}

export function createWater(scene: THREE.Scene): THREE.Mesh {
  // Create water plane with custom shader for subtle waves
  const waterGeometry = new THREE.PlaneGeometry(1000, 1000, 100, 100);

  // Water shader material with wind-driven waves
  const waterMaterial = new THREE.ShaderMaterial({
    uniforms: {
      time: { value: 0 },
      windDirection: { value: new THREE.Vector2(0.707, 0.707) }, // Default 45 degrees
      waterColor: { value: new THREE.Color(0x0066aa) },
      deepColor: { value: new THREE.Color(0x003366) },
    },
    vertexShader: `
      uniform float time;
      uniform vec2 windDirection;
      varying vec2 vUv;
      varying float vElevation;

      void main() {
        vUv = uv;

        // Project position onto wind direction for wave movement
        float windAligned = dot(position.xy, windDirection);
        float windPerpendicular = dot(position.xy, vec2(-windDirection.y, windDirection.x));

        // Create waves moving in wind direction (subtract time to move with wind)
        float elevation = sin(windAligned * 0.08 - time * 2.0) * 0.6 +
                         sin(windAligned * 0.04 - time * 1.5) * 0.4 +
                         sin(windPerpendicular * 0.06 - time * 0.5) * 0.2;

        vElevation = elevation;

        vec3 newPosition = position;
        newPosition.z = elevation;

        gl_Position = projectionMatrix * modelViewMatrix * vec4(newPosition, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 waterColor;
      uniform vec3 deepColor;
      uniform vec2 windDirection;
      uniform float time;
      varying vec2 vUv;
      varying float vElevation;

      void main() {
        float mixFactor = (vElevation + 1.0) * 0.5;
        vec3 color = mix(deepColor, waterColor, mixFactor);

        // Add wind-aligned wave lines pattern
        vec2 windUv = vec2(
          dot(vUv - 0.5, windDirection),
          dot(vUv - 0.5, vec2(-windDirection.y, windDirection.x))
        );
        float waveLines = sin((windUv.x * 80.0) - time * 2.0) * 0.5 + 0.5;
        waveLines = smoothstep(0.4, 0.6, waveLines);
        color += vec3(0.05, 0.08, 0.1) * waveLines;

        // Fresnel-like edge highlighting
        color += vec3(0.1, 0.15, 0.2) * (1.0 - smoothstep(0.0, 0.5, vElevation + 0.5));

        gl_FragColor = vec4(color, 0.95);
      }
    `,
    transparent: true,
  });

  const water = new THREE.Mesh(waterGeometry, waterMaterial);
  water.rotation.x = -Math.PI / 2;
  water.receiveShadow = true;
  scene.add(water);

  return water;
}

export function createLighting(scene: THREE.Scene): void {
  // Ambient light for general illumination
  const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
  scene.add(ambientLight);

  // Directional light (sun)
  const sunLight = new THREE.DirectionalLight(0xffffff, 1.0);
  sunLight.position.set(100, 100, 50);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.width = 2048;
  sunLight.shadow.mapSize.height = 2048;
  sunLight.shadow.camera.near = 0.5;
  sunLight.shadow.camera.far = 500;
  sunLight.shadow.camera.left = -100;
  sunLight.shadow.camera.right = 100;
  sunLight.shadow.camera.top = 100;
  sunLight.shadow.camera.bottom = -100;
  scene.add(sunLight);

  // Hemisphere light for sky/ground color variation
  const hemiLight = new THREE.HemisphereLight(0x87ceeb, 0x0066aa, 0.4);
  scene.add(hemiLight);
}

export function updateWater(water: THREE.Mesh, time: number, windDirectionDegrees: number): void {
  const material = water.material as THREE.ShaderMaterial;
  if (material.uniforms.time) {
    material.uniforms.time.value = time;
  }
  if (material.uniforms.windDirection) {
    // Convert wind direction (where it comes FROM) to vector (where it goes TO)
    // Add 180 degrees to get the direction waves travel
    const radians = ((windDirectionDegrees + 180) * Math.PI) / 180;
    material.uniforms.windDirection.value.set(Math.sin(radians), Math.cos(radians));
  }
}
