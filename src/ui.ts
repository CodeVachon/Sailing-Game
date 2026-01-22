import { Boat } from "./boat";
import { Wind } from "./wind";

export interface RacePosition {
  name: string;
  progress: number;
  isPlayer: boolean;
}

export class UI {
  private speedElement: HTMLElement;
  private tillerMarker: HTMLElement;
  private sailTrimFill: HTMLElement;
  private windArrow: HTMLElement;
  private pauseOverlay: HTMLElement;
  private timerPanel: HTMLElement;
  private currentTimeElement: HTMLElement;
  private leaderboardElement: HTMLElement;
  private racePositionsPanel: HTMLElement;
  private racePositionsList: HTMLElement;

  constructor() {
    this.speedElement = document.getElementById("speed-value")!;
    this.tillerMarker = document.getElementById("tiller-marker")!;
    this.sailTrimFill = document.getElementById("sail-trim-fill")!;
    this.windArrow = document.getElementById("wind-arrow")!;
    this.pauseOverlay = this.createPauseOverlay();
    const { panel, currentTime, leaderboard } = this.createTimerPanel();
    this.timerPanel = panel;
    this.currentTimeElement = currentTime;
    this.leaderboardElement = leaderboard;
    const { panel: posPanel, list: posList } = this.createRacePositionsPanel();
    this.racePositionsPanel = posPanel;
    this.racePositionsList = posList;
  }

  private createTimerPanel(): { panel: HTMLElement; currentTime: HTMLElement; leaderboard: HTMLElement } {
    const panel = document.createElement("div");
    panel.id = "timer-panel";
    panel.innerHTML = `
      <div class="hud-panel">
        <div class="hud-label">Current Lap</div>
        <div class="hud-value timer-value" id="current-lap-time">0:00.0</div>
      </div>
      <div class="hud-panel leaderboard">
        <div class="hud-label">Best Laps</div>
        <ol id="lap-leaderboard"></ol>
      </div>
    `;
    panel.style.cssText = `
      position: absolute;
      top: 20px;
      left: 50%;
      transform: translateX(-50%);
      color: white;
      text-shadow: 1px 1px 2px rgba(0, 0, 0, 0.8);
      pointer-events: none;
      text-align: center;
    `;

    const hudPanels = panel.querySelectorAll(".hud-panel");
    hudPanels.forEach((p) => {
      (p as HTMLElement).style.cssText = `
        background: rgba(0, 0, 0, 0.5);
        padding: 15px 25px;
        border-radius: 8px;
        margin-bottom: 10px;
      `;
    });

    const timerValue = panel.querySelector(".timer-value") as HTMLElement;
    timerValue.style.cssText = `
      font-size: 36px;
      font-weight: bold;
      font-family: 'Courier New', monospace;
    `;

    const leaderboardPanel = panel.querySelector(".leaderboard") as HTMLElement;
    leaderboardPanel.style.display = "none";

    const leaderboardList = panel.querySelector("#lap-leaderboard") as HTMLElement;
    leaderboardList.style.cssText = `
      list-style-position: inside;
      padding: 0;
      margin: 10px 0 0 0;
      font-family: 'Courier New', monospace;
      font-size: 16px;
    `;

    document.getElementById("game-container")!.appendChild(panel);

    return {
      panel,
      currentTime: panel.querySelector("#current-lap-time")!,
      leaderboard: leaderboardList,
    };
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

  private formatTime(seconds: number): string {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toFixed(1).padStart(4, "0")}`;
  }

  public updateLapTime(currentTime: number, bestTimes: number[]): void {
    // Update current lap time
    this.currentTimeElement.textContent = this.formatTime(currentTime);

    // Update leaderboard
    const leaderboardPanel = this.timerPanel.querySelector(".leaderboard") as HTMLElement;

    if (bestTimes.length > 0) {
      leaderboardPanel.style.display = "block";
      this.leaderboardElement.innerHTML = bestTimes
        .map((time, index) => {
          const medal = index === 0 ? " \u{1F947}" : index === 1 ? " \u{1F948}" : index === 2 ? " \u{1F949}" : "";
          return `<li style="margin: 5px 0;">${this.formatTime(time)}${medal}</li>`;
        })
        .join("");
    } else {
      leaderboardPanel.style.display = "none";
    }
  }

  private createRacePositionsPanel(): { panel: HTMLElement; list: HTMLElement } {
    const panel = document.createElement("div");
    panel.id = "race-positions";
    panel.innerHTML = `
      <div class="hud-panel positions-panel">
        <div class="hud-label">Race Positions</div>
        <div id="positions-list"></div>
      </div>
    `;
    panel.style.cssText = `
      position: absolute;
      top: 160px;
      right: 20px;
      color: white;
      text-shadow: 1px 1px 2px rgba(0, 0, 0, 0.8);
      pointer-events: none;
    `;

    const positionsPanel = panel.querySelector(".positions-panel") as HTMLElement;
    positionsPanel.style.cssText = `
      background: rgba(0, 0, 0, 0.5);
      padding: 15px 20px;
      border-radius: 8px;
      min-width: 140px;
    `;

    document.getElementById("game-container")!.appendChild(panel);

    return {
      panel,
      list: panel.querySelector("#positions-list")!,
    };
  }

  public updateRacePositions(positions: RacePosition[]): void {
    this.racePositionsList.innerHTML = positions
      .map((pos, index) => {
        const positionNum = index + 1;
        const highlight = pos.isPlayer ? 'color: #4a90d9; font-weight: bold;' : '';
        const medal = positionNum === 1 ? ' \u{1F3C6}' : '';
        return `<div style="margin: 8px 0; font-size: 16px; ${highlight}">
          ${positionNum}. ${pos.name}${medal}
        </div>`;
      })
      .join("");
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
