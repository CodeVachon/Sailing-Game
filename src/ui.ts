import { Boat } from "./boat";
import { Wind } from "./wind";

export class UI {
  private speedElement: HTMLElement;
  private tillerMarker: HTMLElement;
  private sailTrimFill: HTMLElement;
  private windArrow: HTMLElement;
  private pauseOverlay: HTMLElement;

  constructor() {
    this.speedElement = document.getElementById("speed-value")!;
    this.tillerMarker = document.getElementById("tiller-marker")!;
    this.sailTrimFill = document.getElementById("sail-trim-fill")!;
    this.windArrow = document.getElementById("wind-arrow")!;
    this.pauseOverlay = this.createPauseOverlay();
  }

  private createPauseOverlay(): HTMLElement {
    const overlay = document.createElement("div");
    overlay.id = "pause-overlay";
    overlay.innerHTML = `
      <div class="pause-content">
        <h2>PAUSED</h2>
        <p>Press <strong>SPACE</strong> to resume</p>
        <p>Press <strong>R</strong> to reset</p>
      </div>
    `;
    overlay.style.cssText = `
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: rgba(0, 0, 0, 0.7);
      display: none;
      justify-content: center;
      align-items: center;
      z-index: 100;
    `;
    const content = overlay.querySelector(".pause-content") as HTMLElement;
    content.style.cssText = `
      text-align: center;
      color: white;
      font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
    `;
    const h2 = overlay.querySelector("h2") as HTMLElement;
    h2.style.cssText = `
      font-size: 48px;
      margin-bottom: 20px;
      text-shadow: 2px 2px 4px rgba(0, 0, 0, 0.5);
    `;
    const paragraphs = overlay.querySelectorAll("p");
    paragraphs.forEach((p) => {
      (p as HTMLElement).style.cssText = `
        font-size: 18px;
        margin: 10px 0;
      `;
    });
    document.getElementById("game-container")!.appendChild(overlay);
    return overlay;
  }

  public setPaused(paused: boolean): void {
    this.pauseOverlay.style.display = paused ? "flex" : "none";
  }

  public update(boat: Boat, wind: Wind): void {
    // Update speed display
    const speedKnots = boat.getSpeedKnots();
    this.speedElement.textContent = speedKnots.toFixed(1);

    // Update tiller position (center = 50%, range 0-100%)
    const tillerPercent = 50 + boat.tillerAngle * 45;
    this.tillerMarker.style.left = `${tillerPercent}%`;

    // Update sail trim fill (0-100%)
    const sailTrimPercent = boat.sailTrim * 100;
    this.sailTrimFill.style.width = `${sailTrimPercent}%`;

    // Update wind arrow rotation
    // Wind direction is where wind comes FROM, arrow should point where it's going TO
    // Add 180 degrees since the arrow visual points in the direction it's going
    const windRotation = wind.direction + 180;
    this.windArrow.style.transform = `rotate(${windRotation}deg)`;
  }
}
