import * as THREE from "three";
import { Boat } from "./boat";

export class ChaseCamera {
  public camera: THREE.PerspectiveCamera;

  private target: Boat;
  private offset: THREE.Vector3;
  private currentPosition: THREE.Vector3;
  private currentLookAt: THREE.Vector3;
  private readonly LERP_FACTOR = 3;
  private readonly HEIGHT = 12;
  private readonly DISTANCE = 25;

  constructor(target: Boat) {
    this.target = target;

    this.camera = new THREE.PerspectiveCamera(
      60, // FOV
      window.innerWidth / window.innerHeight,
      0.1,
      1000
    );

    this.offset = new THREE.Vector3(0, this.HEIGHT, -this.DISTANCE);
    this.currentPosition = new THREE.Vector3();
    this.currentLookAt = new THREE.Vector3();

    // Initialize camera position
    this.updateCameraPosition(1);

    // Handle window resize
    window.addEventListener("resize", () => this.onWindowResize());
  }

  private onWindowResize(): void {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
  }

  public update(deltaTime: number): void {
    this.updateCameraPosition(deltaTime);
  }

  private updateCameraPosition(deltaTime: number): void {
    // Calculate target camera position behind the boat
    const boatRotation = this.target.rotation;

    // Offset rotated by boat heading
    const rotatedOffset = new THREE.Vector3(
      Math.sin(boatRotation) * this.DISTANCE,
      this.HEIGHT,
      -Math.cos(boatRotation) * this.DISTANCE
    );

    const targetPosition = new THREE.Vector3()
      .copy(this.target.position)
      .add(rotatedOffset);

    // Smooth interpolation to target position
    const lerpAmount = Math.min(1, this.LERP_FACTOR * deltaTime);
    this.currentPosition.lerp(targetPosition, lerpAmount);

    // Calculate look-at point (slightly ahead of boat)
    const lookAheadDistance = 5 + this.target.speed * 0.5;
    const targetLookAt = new THREE.Vector3(
      this.target.position.x + Math.sin(boatRotation) * lookAheadDistance,
      this.target.position.y + 2,
      this.target.position.z + Math.cos(boatRotation) * lookAheadDistance
    );

    // Smooth look-at interpolation
    this.currentLookAt.lerp(targetLookAt, lerpAmount);

    // Apply to camera
    this.camera.position.copy(this.currentPosition);
    this.camera.lookAt(this.currentLookAt);
  }

  public getCamera(): THREE.PerspectiveCamera {
    return this.camera;
  }
}
