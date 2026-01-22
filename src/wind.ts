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

    // Arrow shaft
    const shaftGeometry = new THREE.CylinderGeometry(0.3, 0.3, 8, 8);
    const shaftMaterial = new THREE.MeshStandardMaterial({
      color: 0xff6b6b,
      emissive: 0xff6b6b,
      emissiveIntensity: 0.3,
    });
    const shaft = new THREE.Mesh(shaftGeometry, shaftMaterial);
    shaft.position.y = 4;
    this.arrow.add(shaft);

    // Arrow head
    const headGeometry = new THREE.ConeGeometry(0.8, 2, 8);
    const headMaterial = new THREE.MeshStandardMaterial({
      color: 0xff6b6b,
      emissive: 0xff6b6b,
      emissiveIntensity: 0.3,
    });
    const head = new THREE.Mesh(headGeometry, headMaterial);
    head.position.y = 9;
    this.arrow.add(head);

    // Position the indicator in the scene (high up so it's visible)
    this.arrow.position.set(0, 30, 0);
    this.arrow.rotation.x = Math.PI; // Point down from sky

    this.scene.add(this.arrow);
    this.updateArrowRotation();
  }

  private updateArrowRotation(): void {
    // Rotate arrow to point in wind direction
    // Wind direction is where wind comes FROM, arrow points where it's going TO
    this.arrow.rotation.z = (this.direction * Math.PI) / 180;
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
