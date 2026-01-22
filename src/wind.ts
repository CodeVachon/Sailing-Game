import * as THREE from "three";

export class Wind {
  public direction: number; // Degrees (0-360, 0 = from north)
  public speed: number; // Wind speed units

  private scene: THREE.Scene;
  private arrow!: THREE.Group;
  private targetDirection: number;
  private driftTimer: number = 0;
  private readonly DRIFT_INTERVAL = 5; // Seconds between direction changes
  private readonly DRIFT_AMOUNT = 15; // Max degrees to drift

  constructor(scene: THREE.Scene, initialDirection: number = 45, initialSpeed: number = 15) {
    this.scene = scene;
    this.direction = initialDirection;
    this.targetDirection = initialDirection;
    this.speed = initialSpeed;

    this.createWindIndicator();
  }

  private createWindIndicator(): void {
    this.arrow = new THREE.Group();

    // Create a horizontal arrow laying on the water surface
    // Arrow shaft (horizontal cylinder)
    const shaftGeometry = new THREE.CylinderGeometry(0.4, 0.4, 12, 8);
    const shaftMaterial = new THREE.MeshStandardMaterial({
      color: 0xff6b6b,
      emissive: 0xff6b6b,
      emissiveIntensity: 0.5,
    });
    const shaft = new THREE.Mesh(shaftGeometry, shaftMaterial);
    shaft.rotation.x = Math.PI / 2; // Lay horizontal
    shaft.position.z = -3; // Offset back from arrow head
    this.arrow.add(shaft);

    // Arrow head (cone pointing forward)
    const headGeometry = new THREE.ConeGeometry(1.2, 3, 8);
    const headMaterial = new THREE.MeshStandardMaterial({
      color: 0xff6b6b,
      emissive: 0xff6b6b,
      emissiveIntensity: 0.5,
    });
    const head = new THREE.Mesh(headGeometry, headMaterial);
    head.rotation.x = -Math.PI / 2; // Point forward
    head.position.z = 4.5;
    this.arrow.add(head);

    // Tail feathers for clarity
    const tailGeometry = new THREE.ConeGeometry(0.8, 2, 8);
    const tail = new THREE.Mesh(tailGeometry, headMaterial);
    tail.rotation.x = Math.PI / 2; // Point backward
    tail.position.z = -10;
    this.arrow.add(tail);

    // Position will be set by setCourseCenter()
    this.arrow.position.set(0, 2, 0);

    this.scene.add(this.arrow);
    this.updateArrowRotation();
  }

  public setCourseCenter(position: THREE.Vector3): void {
    this.arrow.position.set(position.x, 2, position.z);
  }

  private updateArrowRotation(): void {
    // Rotate arrow to point in wind direction (where wind is blowing TO)
    // Wind direction is where wind comes FROM, so add 180 to point where it's going
    const windToRadians = ((this.direction + 180) * Math.PI) / 180;
    this.arrow.rotation.y = -windToRadians;
  }

  public update(deltaTime: number): void {
    // Random wind direction drift
    this.driftTimer += deltaTime;

    if (this.driftTimer >= this.DRIFT_INTERVAL) {
      this.driftTimer = 0;
      // Set new target direction with random drift
      const drift = (Math.random() - 0.5) * 2 * this.DRIFT_AMOUNT;
      this.targetDirection = this.direction + drift;

      // Keep in 0-360 range
      if (this.targetDirection < 0) this.targetDirection += 360;
      if (this.targetDirection >= 360) this.targetDirection -= 360;
    }

    // Smoothly interpolate to target direction
    let diff = this.targetDirection - this.direction;

    // Handle wrapping around 360/0
    if (diff > 180) diff -= 360;
    if (diff < -180) diff += 360;

    this.direction += diff * deltaTime * 0.5;

    // Normalize direction
    if (this.direction < 0) this.direction += 360;
    if (this.direction >= 360) this.direction -= 360;

    this.updateArrowRotation();
  }

  public getDirectionVector(): THREE.Vector3 {
    // Returns a unit vector in the direction the wind is blowing TO
    const radians = (this.direction * Math.PI) / 180;
    return new THREE.Vector3(Math.sin(radians), 0, Math.cos(radians));
  }

  public setArrowPosition(position: THREE.Vector3): void {
    // Update arrow position to follow something (like the boat)
    this.arrow.position.x = position.x;
    this.arrow.position.z = position.z;
  }
}
