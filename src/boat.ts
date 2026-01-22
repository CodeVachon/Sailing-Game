import * as THREE from "three";
import { Wind } from "./wind";

export interface BoatControls {
  tillerLeft: boolean;
  tillerRight: boolean;
  sailIn: boolean;
  sailOut: boolean;
}

export class Boat {
  public mesh: THREE.Group;
  public position: THREE.Vector3;
  public rotation: number = 0; // Heading in radians (0 = north/+Z)
  public speed: number = 0;
  public tillerAngle: number = 0; // -1 to 1
  public sailTrim: number = 0.5; // 0 to 1 (0 = fully in, 1 = fully out)

  private hull!: THREE.Mesh;
  private mast!: THREE.Mesh;
  private sail!: THREE.Mesh;
  private boomPivot!: THREE.Group;
  private boom!: THREE.Mesh;

  // Physics constants
  private readonly BASE_SPEED = 8;
  private readonly TURN_RATE = 1.5;
  private readonly TILLER_RESPONSE = 3;
  private readonly SAIL_TRIM_SPEED = 1;

  constructor(scene: THREE.Scene, startPosition: THREE.Vector3, hullColor: number = 0xf5f5f5) {
    this.position = startPosition.clone();
    this.mesh = new THREE.Group();

    this.createBoatGeometry(hullColor);
    this.mesh.position.copy(this.position);
    scene.add(this.mesh);
  }

  private createBoatGeometry(hullColor: number): void {
    // Hull - simple boat shape
    const hullShape = new THREE.Shape();
    hullShape.moveTo(0, -3);
    hullShape.quadraticCurveTo(1.5, -2.5, 1.5, 0);
    hullShape.quadraticCurveTo(1.5, 2.5, 0.5, 3);
    hullShape.lineTo(-0.5, 3);
    hullShape.quadraticCurveTo(-1.5, 2.5, -1.5, 0);
    hullShape.quadraticCurveTo(-1.5, -2.5, 0, -3);

    const extrudeSettings = {
      depth: 1.2,
      bevelEnabled: true,
      bevelThickness: 0.2,
      bevelSize: 0.1,
      bevelSegments: 3,
    };

    const hullGeometry = new THREE.ExtrudeGeometry(hullShape, extrudeSettings);
    hullGeometry.rotateX(-Math.PI / 2);
    hullGeometry.translate(0, 0.6, 0);

    const hullMaterial = new THREE.MeshStandardMaterial({
      color: hullColor,
      roughness: 0.3,
      metalness: 0.1,
    });

    this.hull = new THREE.Mesh(hullGeometry, hullMaterial);
    this.hull.castShadow = true;
    this.hull.receiveShadow = true;
    this.mesh.add(this.hull);

    // Deck detail
    const deckGeometry = new THREE.BoxGeometry(2.5, 0.1, 5);
    const deckMaterial = new THREE.MeshStandardMaterial({
      color: 0x8b4513,
      roughness: 0.8,
    });
    const deck = new THREE.Mesh(deckGeometry, deckMaterial);
    deck.position.set(0, 1.2, 0);
    deck.castShadow = true;
    this.mesh.add(deck);

    // Mast
    const mastGeometry = new THREE.CylinderGeometry(0.08, 0.1, 8, 8);
    const mastMaterial = new THREE.MeshStandardMaterial({
      color: 0x8b7355,
      roughness: 0.6,
    });
    this.mast = new THREE.Mesh(mastGeometry, mastMaterial);
    this.mast.position.set(0, 5, 0.5);
    this.mast.castShadow = true;
    this.mesh.add(this.mast);

    // Sail - triangular shape
    const sailGeometry = new THREE.BufferGeometry();
    const sailVertices = new Float32Array([
      0, 0, 0,      // Bottom at mast
      0, 7, 0,      // Top of mast
      0, 1, -4,     // Boom end (back of boat)
    ]);
    sailGeometry.setAttribute("position", new THREE.BufferAttribute(sailVertices, 3));
    sailGeometry.computeVertexNormals();

    const sailMaterial = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      side: THREE.DoubleSide,
      roughness: 0.8,
    });

    this.sail = new THREE.Mesh(sailGeometry, sailMaterial);
    this.sail.position.set(0, 1.3, 0.5);
    this.sail.castShadow = true;
    this.mesh.add(this.sail);

    // Boom with pivot at mast
    this.boomPivot = new THREE.Group();
    this.boomPivot.position.set(0, 2.3, 0.5); // Position at mast base
    this.mesh.add(this.boomPivot);

    const boomGeometry = new THREE.CylinderGeometry(0.05, 0.05, 4, 8);
    const boomMaterial = new THREE.MeshStandardMaterial({
      color: 0x8b7355,
      roughness: 0.6,
    });
    this.boom = new THREE.Mesh(boomGeometry, boomMaterial);
    this.boom.rotation.x = Math.PI / 2;
    this.boom.position.set(0, 0, -2); // Offset from pivot (half boom length back)
    this.boom.castShadow = true;
    this.boomPivot.add(this.boom);

    // Rudder
    const rudderGeometry = new THREE.BoxGeometry(0.1, 1, 0.8);
    const rudderMaterial = new THREE.MeshStandardMaterial({
      color: 0x8b4513,
      roughness: 0.7,
    });
    const rudder = new THREE.Mesh(rudderGeometry, rudderMaterial);
    rudder.position.set(0, 0.2, -3);
    this.mesh.add(rudder);
  }

  public handleInput(controls: BoatControls, deltaTime: number): void {
    // Update tiller angle
    if (controls.tillerLeft) {
      this.tillerAngle = Math.max(-1, this.tillerAngle - this.TILLER_RESPONSE * deltaTime);
    } else if (controls.tillerRight) {
      this.tillerAngle = Math.min(1, this.tillerAngle + this.TILLER_RESPONSE * deltaTime);
    } else {
      // Return to center when no input
      if (Math.abs(this.tillerAngle) < 0.05) {
        this.tillerAngle = 0;
      } else {
        this.tillerAngle -= Math.sign(this.tillerAngle) * this.TILLER_RESPONSE * deltaTime * 0.5;
      }
    }

    // Update sail trim
    if (controls.sailIn) {
      this.sailTrim = Math.max(0, this.sailTrim - this.SAIL_TRIM_SPEED * deltaTime);
    } else if (controls.sailOut) {
      this.sailTrim = Math.min(1, this.sailTrim + this.SAIL_TRIM_SPEED * deltaTime);
    }
  }

  public updatePhysics(wind: Wind, deltaTime: number): void {
    // Calculate angle between boat heading and wind direction
    const boatHeading = this.rotation;
    const windAngle = wind.direction * (Math.PI / 180);

    // Relative wind angle (how wind hits the sail)
    let relativeWindAngle = windAngle - boatHeading;

    // Normalize to -PI to PI
    while (relativeWindAngle > Math.PI) relativeWindAngle -= 2 * Math.PI;
    while (relativeWindAngle < -Math.PI) relativeWindAngle += 2 * Math.PI;

    // Calculate sail efficiency based on relative wind angle
    // Best when wind is from the side (beam reach), worst when directly upwind
    const absRelativeAngle = Math.abs(relativeWindAngle);

    // Arcade physics: always some forward motion, but reduced upwind
    let sailEfficiency: number;
    if (absRelativeAngle < Math.PI * 0.25) {
      // Upwind - reduced but not zero (arcade mode)
      sailEfficiency = 0.3 + 0.3 * (absRelativeAngle / (Math.PI * 0.25));
    } else if (absRelativeAngle < Math.PI * 0.75) {
      // Beam reach to broad reach - optimal
      sailEfficiency = 0.6 + 0.4 * Math.sin((absRelativeAngle - Math.PI * 0.25) * 2);
    } else {
      // Running downwind - good but not optimal
      sailEfficiency = 0.7;
    }

    // Sail trim affects efficiency
    // Optimal trim depends on relative wind angle
    const optimalTrim = Math.min(1, absRelativeAngle / Math.PI);
    const trimDifference = Math.abs(this.sailTrim - optimalTrim);
    const trimFactor = 1 - trimDifference * 0.5;

    sailEfficiency *= trimFactor;

    // Calculate speed
    const targetSpeed = this.BASE_SPEED * sailEfficiency * (wind.speed / 15);
    this.speed += (targetSpeed - this.speed) * deltaTime * 2;

    // Apply turn from tiller (only when moving)
    const turnAmount = this.tillerAngle * this.TURN_RATE * (this.speed / this.BASE_SPEED);
    this.rotation -= turnAmount * deltaTime;

    // Update position
    this.position.x += Math.sin(this.rotation) * this.speed * deltaTime;
    this.position.z += Math.cos(this.rotation) * this.speed * deltaTime;

    // Update mesh position and rotation
    this.mesh.position.copy(this.position);
    this.mesh.rotation.y = this.rotation;

    // Add boat bobbing effect based on speed
    const bobAmount = Math.sin(Date.now() * 0.003) * 0.1 * (1 + this.speed * 0.1);
    this.mesh.position.y = bobAmount;

    // Heel (lean) to leeward based on wind pressure
    // Boat heels away from the wind (toward leeward)
    const heelAngle = -Math.sign(relativeWindAngle) * sailEfficiency * this.speed * 0.02;
    this.mesh.rotation.z = heelAngle;

    // Update sail and boom angle based on wind
    // Sail always goes to leeward (opposite side from where wind comes from)
    // Negative relativeWindAngle = wind from port, sail to starboard (positive angle)
    // Positive relativeWindAngle = wind from starboard, sail to port (negative angle)
    const sailAngle = -Math.sign(relativeWindAngle) * this.sailTrim * Math.PI * 0.4;
    this.sail.rotation.y = sailAngle;
    this.boomPivot.rotation.y = sailAngle; // Rotate the pivot, boom follows
  }

  public getSpeedKnots(): number {
    return this.speed * 1.944; // Convert m/s to knots
  }

  public reset(startPosition: THREE.Vector3): void {
    this.position.copy(startPosition);
    this.rotation = 0;
    this.speed = 0;
    this.tillerAngle = 0;
    this.sailTrim = 0.5;
    this.mesh.position.copy(this.position);
    this.mesh.rotation.set(0, 0, 0);
  }

  public setHullColor(color: number): void {
    const material = this.hull.material as THREE.MeshStandardMaterial;
    material.color.setHex(color);
  }
}
