import * as THREE from "three";

export interface CourseMarker {
  position: THREE.Vector3;
  mesh: THREE.Group;
  flag: THREE.Mesh;
  flagPole: THREE.Mesh;
  color: number;
  name: string;
}

export interface CourseIsland {
  position: THREE.Vector3;
  mesh: THREE.Group;
  trees: THREE.Group[];
  name: string;
}

export interface StartLine {
  port: THREE.Vector3;      // Left buoy (when facing course)
  starboard: THREE.Vector3; // Right buoy
  center: THREE.Vector3;    // Middle of start line
}

export class Course {
  public markers: CourseMarker[] = [];
  public islands: CourseIsland[] = [];
  public startLine!: StartLine;
  private scene: THREE.Scene;
  private startLineWidth: number = 25;

  constructor(scene: THREE.Scene, size: number = 100) {
    this.scene = scene;
    this.createTriangularCourse(size);
  }

  private createTriangularCourse(size: number): void {
    // Create equilateral triangle course with start/finish line
    const startZ = -size * 0.5;

    // Start/Finish line buoys (orange) - spread apart to form a line
    const startPortPos = new THREE.Vector3(-this.startLineWidth / 2, 0, startZ);
    const startStarboardPos = new THREE.Vector3(this.startLineWidth / 2, 0, startZ);

    // Store start line info
    this.startLine = {
      port: startPortPos.clone(),
      starboard: startStarboardPos.clone(),
      center: new THREE.Vector3(0, 0, startZ),
    };

    // Windward mark - Yellow
    const windwardPos = new THREE.Vector3(0, 0, size * 0.5);

    // Wing mark - Blue
    const wingPos = new THREE.Vector3(size * 0.866, 0, 0);

    // Create markers
    this.createMarker(startPortPos, 0xff6600, "Start Port");
    this.createMarker(startStarboardPos, 0xff6600, "Start Starboard");
    this.createMarker(windwardPos, 0xffcc00, "Windward");
    this.createMarker(wingPos, 0x0066ff, "Wing");

    // Create start/finish line (more visible than other lines)
    this.createStartFinishLine(startPortPos, startStarboardPos);

    // Create course boundary lines (triangle from starboard mark around course)
    this.createCourseLine(startStarboardPos, windwardPos);
    this.createCourseLine(windwardPos, wingPos);
    this.createCourseLine(wingPos, startStarboardPos);

    // Create decorative islands around the course perimeter
    this.createIslands();
  }

  private createStartFinishLine(start: THREE.Vector3, end: THREE.Vector3): void {
    const points = [
      new THREE.Vector3(start.x, 0.5, start.z),
      new THREE.Vector3(end.x, 0.5, end.z),
    ];

    const lineGeometry = new THREE.BufferGeometry().setFromPoints(points);
    const lineMaterial = new THREE.LineDashedMaterial({
      color: 0xff6600,
      dashSize: 2,
      gapSize: 1,
      transparent: true,
      opacity: 0.8,
    });

    const line = new THREE.Line(lineGeometry, lineMaterial);
    line.computeLineDistances();
    this.scene.add(line);
  }

  public getStartLineCenter(): THREE.Vector3 {
    return this.startLine.center.clone();
  }

  public checkLineCrossing(prevPos: THREE.Vector3, currPos: THREE.Vector3): boolean {
    // Check if boat crossed the start/finish line
    const lineZ = this.startLine.center.z;
    const lineMinX = this.startLine.port.x;
    const lineMaxX = this.startLine.starboard.x;

    // Check if we crossed the Z coordinate of the line
    const crossedZ = (prevPos.z <= lineZ && currPos.z > lineZ) ||
                     (prevPos.z >= lineZ && currPos.z < lineZ);

    if (!crossedZ) return false;

    // Interpolate X position at the crossing point
    const t = (lineZ - prevPos.z) / (currPos.z - prevPos.z);
    const crossX = prevPos.x + t * (currPos.x - prevPos.x);

    // Check if crossing point is between the buoys
    return crossX >= lineMinX && crossX <= lineMaxX;
  }

  public getCrossingDirection(prevPos: THREE.Vector3, currPos: THREE.Vector3): "forward" | "backward" | null {
    const lineZ = this.startLine.center.z;

    if (prevPos.z <= lineZ && currPos.z > lineZ) {
      return "forward"; // Crossed going into the course (north)
    } else if (prevPos.z > lineZ && currPos.z <= lineZ) {
      return "backward"; // Crossed going back (south)
    }
    return null;
  }

  private createMarker(position: THREE.Vector3, color: number, name: string): void {
    const markerGroup = new THREE.Group();

    // Buoy base (cylinder)
    const buoyGeometry = new THREE.CylinderGeometry(2, 2.5, 4, 16);
    const buoyMaterial = new THREE.MeshStandardMaterial({
      color: color,
      roughness: 0.4,
      metalness: 0.2,
    });
    const buoy = new THREE.Mesh(buoyGeometry, buoyMaterial);
    buoy.position.y = 2;
    buoy.castShadow = true;
    markerGroup.add(buoy);

    // Top cone
    const coneGeometry = new THREE.ConeGeometry(1.5, 3, 16);
    const coneMaterial = new THREE.MeshStandardMaterial({
      color: color,
      roughness: 0.4,
      metalness: 0.2,
    });
    const cone = new THREE.Mesh(coneGeometry, coneMaterial);
    cone.position.y = 5.5;
    cone.castShadow = true;
    markerGroup.add(cone);

    // Flag pole with pivot for wind rotation
    const flagPivot = new THREE.Group();
    flagPivot.position.y = 10;
    markerGroup.add(flagPivot);

    const poleGeometry = new THREE.CylinderGeometry(0.1, 0.1, 6, 8);
    const poleMaterial = new THREE.MeshStandardMaterial({ color: 0x333333 });
    const pole = new THREE.Mesh(poleGeometry, poleMaterial);
    pole.position.y = 0;
    flagPivot.add(pole);

    // Flag attached to pivot so it rotates with wind
    const flagGeometry = new THREE.PlaneGeometry(3, 2);
    const flagMaterial = new THREE.MeshStandardMaterial({
      color: color,
      side: THREE.DoubleSide,
    });
    const flag = new THREE.Mesh(flagGeometry, flagMaterial);
    flag.position.set(1.5, 2, 0); // Offset from pole
    flag.castShadow = true;
    flagPivot.add(flag);

    // Store flag pivot reference for wind updates
    (markerGroup as any).flagPivot = flagPivot;
    (markerGroup as any).flag = flag;

    // Floating ring at water level
    const ringGeometry = new THREE.TorusGeometry(3, 0.5, 8, 32);
    const ringMaterial = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.6,
    });
    const ring = new THREE.Mesh(ringGeometry, ringMaterial);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.3;
    ring.castShadow = true;
    markerGroup.add(ring);

    markerGroup.position.copy(position);
    this.scene.add(markerGroup);

    this.markers.push({
      position: position,
      mesh: markerGroup,
      flag: flag,
      flagPole: pole,
      color: color,
      name: name,
    });
  }

  private createCourseLine(start: THREE.Vector3, end: THREE.Vector3): void {
    const points = [
      new THREE.Vector3(start.x, 0.5, start.z),
      new THREE.Vector3(end.x, 0.5, end.z),
    ];

    const lineGeometry = new THREE.BufferGeometry().setFromPoints(points);
    const lineMaterial = new THREE.LineDashedMaterial({
      color: 0xffffff,
      dashSize: 3,
      gapSize: 2,
      transparent: true,
      opacity: 0.3,
    });

    const line = new THREE.Line(lineGeometry, lineMaterial);
    line.computeLineDistances();
    this.scene.add(line);
  }

  private createIslands(): void {
    // Island positions around the course perimeter (outside race area)
    const islandConfigs = [
      { position: new THREE.Vector3(-120, 0, 60), size: 18, name: "Northwest Island" },
      { position: new THREE.Vector3(-80, 0, 140), size: 12, name: "Northeast Island" },
      { position: new THREE.Vector3(200, 0, 80), size: 17, name: "East Island" },
      { position: new THREE.Vector3(160, 0, -80), size: 8, name: "Southeast Island" },
      { position: new THREE.Vector3(-100, 0, -140), size: 13, name: "Southwest Island" },
      { position: new THREE.Vector3(-140, 0, -40), size: 7, name: "West Island" },
    ];

    for (const config of islandConfigs) {
      this.createIsland(config.position, config.size, config.name);
    }
  }

  private createIsland(position: THREE.Vector3, size: number, name: string): void {
    const islandGroup = new THREE.Group();
    const trees: THREE.Group[] = [];

    // Sandy beach ring at water level
    const beachGeometry = new THREE.TorusGeometry(size, size * 0.3, 8, 32);
    const beachMaterial = new THREE.MeshStandardMaterial({
      color: 0xc2b280, // Sandy tan
      roughness: 0.9,
    });
    const beach = new THREE.Mesh(beachGeometry, beachMaterial);
    beach.rotation.x = -Math.PI / 2;
    beach.position.y = 0.1;
    beach.receiveShadow = true;
    islandGroup.add(beach);

    // Green terrain mound (flattened cone)
    const terrainHeight = size * 0.3 + Math.random() * size * 0.2;
    const terrainGeometry = new THREE.ConeGeometry(size * 0.85, terrainHeight, 16);
    const terrainMaterial = new THREE.MeshStandardMaterial({
      color: 0x228b22, // Forest green
      roughness: 0.8,
    });
    const terrain = new THREE.Mesh(terrainGeometry, terrainMaterial);
    terrain.position.y = terrainHeight / 2;
    terrain.receiveShadow = true;
    terrain.castShadow = true;
    islandGroup.add(terrain);

    // Add trees (3-5 per island, scaled to island size)
    const treeCount = Math.floor(3 + Math.random() * 3);
    for (let i = 0; i < treeCount; i++) {
      const tree = this.createTree(size);

      // Position trees randomly on the terrain surface
      const angle = Math.random() * Math.PI * 2;
      const distance = Math.random() * size * 0.5;
      tree.position.x = Math.cos(angle) * distance;
      tree.position.z = Math.sin(angle) * distance;

      // Calculate Y position based on terrain height at this distance
      const heightAtDistance = terrainHeight * (1 - distance / (size * 0.85));
      tree.position.y = Math.max(heightAtDistance * 0.8, terrainHeight * 0.3);

      islandGroup.add(tree);
      trees.push(tree);
    }

    islandGroup.position.copy(position);
    this.scene.add(islandGroup);

    this.islands.push({
      position: position,
      mesh: islandGroup,
      trees: trees,
      name: name,
    });
  }

  private createTree(islandSize: number): THREE.Group {
    const treeGroup = new THREE.Group();

    // Scale tree based on island size
    const treeScale = 0.8 + Math.random() * 0.4;
    const trunkHeight = (1 + islandSize * 0.1) * treeScale;
    const trunkRadius = 0.2 * treeScale;

    // Brown trunk
    const trunkGeometry = new THREE.CylinderGeometry(trunkRadius * 0.7, trunkRadius, trunkHeight, 8);
    const trunkMaterial = new THREE.MeshStandardMaterial({
      color: 0x8b4513, // Saddle brown
      roughness: 0.9,
    });
    const trunk = new THREE.Mesh(trunkGeometry, trunkMaterial);
    trunk.position.y = trunkHeight / 2;
    trunk.castShadow = true;
    treeGroup.add(trunk);

    // Green foliage (cone for palm-like trees)
    const foliageHeight = trunkHeight * 1.2;
    const foliageRadius = trunkHeight * 0.6;
    const foliageGeometry = new THREE.ConeGeometry(foliageRadius, foliageHeight, 8);
    const foliageMaterial = new THREE.MeshStandardMaterial({
      color: 0x2e8b57, // Sea green
      roughness: 0.8,
    });
    const foliage = new THREE.Mesh(foliageGeometry, foliageMaterial);
    foliage.position.y = trunkHeight + foliageHeight * 0.4;
    foliage.castShadow = true;
    treeGroup.add(foliage);

    // Store foliage reference for wind animation
    (treeGroup as any).foliage = foliage;

    return treeGroup;
  }

  public update(windDirection: number): void {
    const time = Date.now() * 0.001;
    // Wind direction is where wind comes FROM, flags point where wind goes TO
    const windRadians = ((windDirection + 180) * Math.PI) / 180;

    for (const marker of this.markers) {
      // Bob the marker
      marker.mesh.position.y = Math.sin(time + marker.position.x * 0.1) * 0.3;

      // Rotate flag pivot to point in wind direction
      const flagPivot = (marker.mesh as any).flagPivot as THREE.Group;
      if (flagPivot) {
        flagPivot.rotation.y = windRadians;
      }

      // Add subtle wave animation to the flag itself
      const flag = (marker.mesh as any).flag as THREE.Mesh;
      if (flag) {
        flag.rotation.y = Math.sin(time * 3 + marker.position.x) * 0.15;
        flag.position.x = 1.5 + Math.sin(time * 3 + marker.position.x) * 0.2;
      }
    }

    // Animate trees swaying with wind
    for (const island of this.islands) {
      island.trees.forEach((tree, i) => {
        const foliage = (tree as any).foliage as THREE.Mesh;
        if (foliage) {
          // Subtle sway in wind direction
          const swayAmount = 0.1;
          const swaySpeed = 2;
          const offset = island.position.x + island.position.z + i;
          tree.rotation.x = Math.sin(time * swaySpeed + offset) * swayAmount * Math.cos(windRadians);
          tree.rotation.z = Math.sin(time * swaySpeed + offset) * swayAmount * Math.sin(windRadians);
        }
      });
    }
  }

  public getMarkerPositions(): THREE.Vector3[] {
    return this.markers.map((m) => m.position.clone());
  }

  public getCourseCenter(): THREE.Vector3 {
    // Calculate centroid of the racing triangle (starboard start, windward, wing)
    const starboard = this.markers.find(m => m.name === "Start Starboard")?.position;
    const windward = this.markers.find(m => m.name === "Windward")?.position;
    const wing = this.markers.find(m => m.name === "Wing")?.position;

    if (starboard && windward && wing) {
      return new THREE.Vector3(
        (starboard.x + windward.x + wing.x) / 3,
        0,
        (starboard.z + windward.z + wing.z) / 3
      );
    }
    return new THREE.Vector3(0, 0, 0);
  }

  /**
   * Get the ordered race waypoints for AI navigation.
   * Returns: Start line center -> Windward mark -> Wing mark -> Finish line center
   */
  public getRaceWaypoints(): { position: THREE.Vector3; name: string }[] {
    const windwardMark = this.markers.find(m => m.name === "Windward");
    const wingMark = this.markers.find(m => m.name === "Wing");

    const waypoints: { position: THREE.Vector3; name: string }[] = [];

    // 1. Start line center (go through start)
    waypoints.push({
      position: this.startLine.center.clone(),
      name: "Start",
    });

    // 2. Windward mark
    if (windwardMark) {
      waypoints.push({
        position: windwardMark.position.clone(),
        name: "Windward",
      });
    }

    // 3. Wing mark
    if (wingMark) {
      waypoints.push({
        position: wingMark.position.clone(),
        name: "Wing",
      });
    }

    // 4. Finish line center (same as start)
    waypoints.push({
      position: this.startLine.center.clone(),
      name: "Finish",
    });

    return waypoints;
  }
}
