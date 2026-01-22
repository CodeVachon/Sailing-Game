import * as THREE from "three";

export interface CourseMarker {
  position: THREE.Vector3;
  mesh: THREE.Group;
  flag: THREE.Mesh;
  flagPole: THREE.Mesh;
  color: number;
  name: string;
}

export class Course {
  public markers: CourseMarker[] = [];
  private scene: THREE.Scene;

  constructor(scene: THREE.Scene, size: number = 100) {
    this.scene = scene;
    this.createTriangularCourse(size);
  }

  private createTriangularCourse(size: number): void {
    // Create equilateral triangle course
    // Marker 1 (Start/Finish) - Orange
    const marker1Pos = new THREE.Vector3(0, 0, -size * 0.5);

    // Marker 2 (Windward) - Yellow
    const marker2Pos = new THREE.Vector3(0, 0, size * 0.5);

    // Marker 3 (Wing) - Blue
    const marker3Pos = new THREE.Vector3(size * 0.866, 0, 0);

    this.createMarker(marker1Pos, 0xff6600, "Start/Finish");
    this.createMarker(marker2Pos, 0xffcc00, "Windward");
    this.createMarker(marker3Pos, 0x0066ff, "Wing");

    // Create course boundary lines (optional visual aid)
    this.createCourseLine(marker1Pos, marker2Pos);
    this.createCourseLine(marker2Pos, marker3Pos);
    this.createCourseLine(marker3Pos, marker1Pos);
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
  }

  public getMarkerPositions(): THREE.Vector3[] {
    return this.markers.map((m) => m.position.clone());
  }
}
