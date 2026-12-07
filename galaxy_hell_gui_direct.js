"use strict";

// Direct translation of the Galaxy Hell gauge paths in galaxy_hell_gui.cpp.
// The surrounding SDialog control system is intentionally not reproduced here.
const galaxyHellGUIDirect = (() => {
  const {f32, math_pi, math_2pi, n3f32} = galaxyHellState;
  const {m4f32} = galaxyHellPhysics;
  const {
    SColorFloat, gridBGRA, gridU32,
    interpolateColor, setPixel, drawTriangle,
  } = galaxyHellRasterLH;

  const GHG_MENU_COLOR_MODE = 3;
  const BACKGROUND_3D_ONLY = true;
  const MODULE_CAMERA_SIZE = Object.freeze({x: 48, y: 48});
  const MODULE_VIEWPORT_SIZE = Object.freeze({x: 128, y: 64});
  const WEAPON_BAR_SIZE = Object.freeze({x: 96, y: 16});
  const PLAYER_UI_SIZE = Object.freeze({x: 320, y: 40});
  const HOME_BUTTON_SIZE = Object.freeze({x: 160, y: 24});

  const RED = new SColorFloat(1, 0, 0, 1);
  const GREEN = new SColorFloat(0, 1, 0, 1);
  const YELLOW = new SColorFloat(1, 1, 0, 1);
  const ORANGE = new SColorFloat(1, .647, 0, 1);
  const BROWN = new SColorFloat(.4, .223, 0, 1);
  const GRAY = new SColorFloat(.5, .5, .5, 1);
  const LIGHTGREEN = new SColorFloat(.5, 1, .5, 1);
  const LIGHTBLUE = new SColorFloat(.25, .25, 1, 1);
  const CYAN = new SColorFloat(0, 1, 1, 1);
  const DARKBLUE = new SColorFloat(0, 0, .5, 1);

  const COLOR_MIN_DEFAULT = GREEN;
  const COLOR_MID_DEFAULT = ORANGE;
  const COLOR_MAX_DEFAULT = RED;
  const COLOR_BKG_DEFAULT = BROWN.Multiplied(.5).Added(DARKBLUE.Multiplied(.5)).BGRA();

  const s1 = value => (Math.trunc(value) << 16) >> 16;
  const u2 = value => Math.trunc(value) >>> 0;
  const clamped = (value, minimum, maximum) => Math.max(minimum, Math.min(maximum, value));

  class SUIRadialGauge {
    constructor() {
      this.Vertices = [];
      this.Indices = [];
      this.CurrentValue = 0;
      this.MaxValue = 64;
      this.Image = new gridBGRA(0, 0);
    }
    SetValue(currentValue, maxValue) {
      const weight = 1 < arguments.length ? currentValue / maxValue : currentValue;
      this.CurrentValue = s1(f32(weight * this.MaxValue));
      return this.CurrentValue;
    }
  }

  class TRenderTarget {
    constructor(width = 0, height = 0) {
      this.Color = new gridBGRA(width, height);
      this.DepthStencil = new gridU32(width, height);
    }
  }

  class SUIPlayShipPartViewport {
    constructor() {
      this.Viewport = 0;
      this.Camera = {Position: new n3f32(), Target: new n3f32()};
      this.GaugeLife = new SUIRadialGauge();
      this.GaugeCooldown = new SUIRadialGauge();
      this.GaugeDelay = new SUIRadialGauge();
      this.MatrixProjection = new m4f32();
      this.RenderTargetOrbiter = new TRenderTarget(MODULE_CAMERA_SIZE.x, MODULE_CAMERA_SIZE.y);
      this.RenderTargetWeaponLoad = new TRenderTarget(WEAPON_BAR_SIZE.x, WEAPON_BAR_SIZE.y);
      this.RenderTargetWeaponType = new TRenderTarget(WEAPON_BAR_SIZE.x, WEAPON_BAR_SIZE.y);

      // galaxy_hell_gui.cpp assigns these two weapon targets to the opposite-named controls.
      this.ImageOrbiter = this.RenderTargetOrbiter.Color;
      this.ImageWeaponType = this.RenderTargetWeaponLoad.Color;
      this.ImageWeaponLoad = this.RenderTargetWeaponType.Color;

      this.MatrixProjection.FieldOfView(math_pi * .25, MODULE_CAMERA_SIZE.x / MODULE_CAMERA_SIZE.y, .01, 500);
      this.MatrixProjection.MultiplyInPlace(new m4f32().ViewportLH(MODULE_CAMERA_SIZE));
      gaugeBuildRadial(this.GaugeLife, {Radius: 24, Center: {x: 24, y: 24}}, 32, 12);
    }
  }

  class SUIPlayer {
    constructor() {
      this.ModuleViewports = [];
      this.DialogPlay = null;
      this.DialogHome = null;
      this.ControlsDialogPlay = [];
      this.ControlsDialogHome = [];
      this.InputBox = null;
      this.TextScore = "";
      this.TextHits = "";
      this.TextShots = "";
      this.TextBullets = "";
      this.TextDamageDone = "";
      this.TextDamageReceived = "";
      this.TextHitsSurvived = "";
      this.TextOrbitersLost = "";
      this.TextKilledShips = "";
      this.TextKilledOrbiters = "";
    }
  }

  class SUIPlay {
    constructor() {
      this.PlayerUI = [];
      this.DrawCache = {};
      this.TextLevel = "";
      this.TextTimeStage = "";
      this.TextTimeWorld = "";
      this.TextTimeReal = "";
    }
  }

  const sprintfTime = (prefix, seconds) => {
    const timeHours = u2(Math.trunc(seconds) / 3600);
    const timeMinutes = u2(Math.trunc(seconds) / 60 % 60);
    const timeSeconds = u2(Math.trunc(seconds) % 60);
    const timeCents = u2(Math.trunc(seconds * 10) % 10);
    return `${prefix}${timeHours}:${String(timeMinutes).padStart(2, "0")}:${String(timeSeconds).padStart(2, "0")}.${String(timeCents).padStart(2, "0")}`;
  };

  const sprintfScore = (shipScore, nitro) =>
    `${String.fromCharCode(4)} ${shipScore.Score}  ${String.fromCharCode(94)} ${shipScore.Shots}  ${String.fromCharCode(1)} ${BigInt(shipScore.KilledShips)}  ${String.fromCharCode(2)} ${BigInt(shipScore.KilledOrbiters)}  ${String.fromCharCode(24)} ${Number(nitro).toFixed(2)}`;

  const gaugeBuildRadial = (gauge, gaugeMetrics, resolution, width) => {
    const stepUnit = 1 / resolution * math_2pi;
    const center = new n3f32(gaugeMetrics.Center.x, gaugeMetrics.Center.y, .5);
    const finalRadius = gaugeMetrics.Radius;
    const outerRadius = finalRadius;
    const innerRadius = outerRadius - width;
    for(let iStep = 0, stepCount = resolution; iStep < stepCount; ++iStep) {
      const sin = Math.sin(iStep * stepUnit);
      const cos = -Math.cos(iStep * stepUnit);
      gauge.Vertices.push(center.Add(new n3f32(sin * innerRadius, cos * innerRadius, 0)));
      gauge.Vertices.push(center.Add(new n3f32(sin * outerRadius, cos * outerRadius, 0)));
    }
    for(let iStep = 0, stepCount = resolution * 2 - 3; iStep < stepCount; ++iStep) {
      gauge.Indices.push({A: s1(iStep), B: s1(1 + iStep), C: s1(2 + iStep)});
      gauge.Indices.push({A: s1(1 + iStep), B: s1(3 + iStep), C: s1(2 + iStep)});
    }
    const iStep = s1(gauge.Vertices.length - 2);
    gauge.Indices.push({A: s1(iStep), B: s1(1 + iStep), C: 0});
    gauge.Indices.push({A: s1(1 + iStep), B: 1, C: 0});
    gauge.MaxValue = resolution;
    return 0;
  };

  let dummyDepth = new gridU32(0, 0);
  const gaugeImageUpdate = (gauge, target, colorMin = COLOR_MIN_DEFAULT, colorMid = COLOR_MID_DEFAULT, colorMax = COLOR_MAX_DEFAULT, colorEmpty = COLOR_BKG_DEFAULT, radialColor = false) => {
    const opposite = gauge.Vertices[gauge.Vertices.length / 2 + 1];
    const center3 = gauge.Vertices[1].Subtract(opposite).Scaled(.5).Add(opposite);
    const center2 = {x: center3.x, y: center3.y};
    const radiusLarge = center3.Subtract(gauge.Vertices[1]).Length();
    const radiusSmall = center3.Subtract(gauge.Vertices[0]).Length();
    const radiusHalfWidth = (radiusLarge - radiusSmall) / 2;
    const radiusCenter = radiusHalfWidth + radiusSmall;
    if(dummyDepth.Metrics.x !== target.Metrics.x || dummyDepth.Metrics.y !== target.Metrics.y)
      dummyDepth = new gridU32(target.Metrics.x, target.Metrics.y);
    dummyDepth.Clear();
    const pixelCoords = [];
    const triangleWeights = [];
    for(let iTriangle = 0, triangleCount = gauge.Indices.length; iTriangle < triangleCount; ++iTriangle) {
      const indices = gauge.Indices[iTriangle];
      const triangleCoords = {
        A: gauge.Vertices[indices.A],
        B: gauge.Vertices[indices.B],
        C: gauge.Vertices[indices.C],
      };
      const colorFactor = radialColor ? Math.min(1, iTriangle / triangleCount) : f32(gauge.CurrentValue / f32(gauge.MaxValue));
      const isEmptyGauge = ((iTriangle + 2) >> 1) >= (gauge.CurrentValue >>> 0) * 2;
      const finalColor = (isEmptyGauge
        ? SColorFloat.FromBGRA(colorEmpty)
        : colorFactor < .5
          ? interpolateColor(colorMin, colorMid, Math.min(1, iTriangle * 2.25 / triangleCount))
          : interpolateColor(colorMid, colorMax, (colorFactor - .5) * 2)
      ).Clamp();
      pixelCoords.length = 0;
      drawTriangle(target.Metrics, triangleCoords, pixelCoords, triangleWeights, dummyDepth);
      for(let iPixelCoords = 0; iPixelCoords < pixelCoords.length; ++iPixelCoords) {
        const pixelCoord = pixelCoords[iPixelCoords];
        const distanceFromCenter = Math.hypot(pixelCoord.x - center2.x, pixelCoord.y - center2.y);
        const distanceFromRadiusCenter = Math.abs(distanceFromCenter - radiusCenter) / radiusHalfWidth;
        finalColor.a = f32(1 - distanceFromRadiusCenter);
        const targetPixel = interpolateColor(SColorFloat.FromBGRA(target.Get(pixelCoord.x, pixelCoord.y)), finalColor, finalColor.a);
        target.Set(pixelCoord.x, pixelCoord.y, targetPixel);
        target.Texels[((pixelCoord.y * target.Metrics.x + pixelCoord.x) * 4 + 3) >>> 0] = Math.trunc(finalColor.a * 255) & 0xFF;
      }
    }
    return 0;
  };

  // Direct translation of the n2s1 drawLine overload used by the two weapon bars.
  const drawLine2D = (offscreenMetrics, line, pixelCoords) => {
    let ax = s1(line.A.x), ay = s1(line.A.y);
    const bx = s1(line.B.x), by = s1(line.B.y);
    const dx = Math.trunc(Math.abs(bx - ax));
    const sx = ax < bx ? 1 : -1;
    const dy = -Math.trunc(Math.abs(by - ay));
    const sy = ay < by ? 1 : -1;
    let err = dx + dy;
    pixelCoords.push({x: ax, y: ay});
    while(true) {
      if(ax === bx && ay === by)
        break;
      const e2 = 2 * err;
      if(e2 >= dy) {
        err += dy;
        ax = s1(ax + sx);
        if(ax >= 0 && ax < offscreenMetrics.x && ay >= 0 && ay < offscreenMetrics.y)
          pixelCoords.push({x: ax, y: ay});
      }
      if(e2 <= dx) {
        err += dx;
        ay = s1(ay + sy);
        if(ax >= 0 && ax < offscreenMetrics.x && ay >= 0 && ay < offscreenMetrics.y)
          pixelCoords.push({x: ax, y: ay});
      }
    }
    return 0;
  };

  const uiPlayerUpdatePlayGauges = (viewport, orbiter, weapon) => {
    const healthRatio = f32(clamped(1 / orbiter.Health.Limit * orbiter.Health.Value, 0, 1));
    const ratioOverheat = 0 < orbiter.Health.Value ? f32(1 / weapon.Trigger.Overheat.Limit * clamped(weapon.Trigger.Overheat.Value, 0, weapon.Trigger.Overheat.Limit)) : 0;
    const ratioDelay = 0 < orbiter.Health.Value ? f32(1 / weapon.Trigger.Delay.Limit * clamped(weapon.Trigger.Delay.Value, 0, weapon.Trigger.Delay.Limit)) : 0;

    const colorLife = interpolateColor(RED, GREEN, healthRatio);
    const colorDelay = interpolateColor(GRAY.Multiplied(.5), YELLOW, ratioDelay);
    const colorCooldown = interpolateColor(LIGHTBLUE.Multiplied(CYAN), ORANGE.Multiplied(.5).Added(RED.Multiplied(.5)), ratioOverheat);
    void colorLife;

    viewport.GaugeLife.SetValue(healthRatio);
    viewport.RenderTargetOrbiter.Color.Clear();
    viewport.RenderTargetOrbiter.DepthStencil.Clear();
    if(healthRatio)
      gaugeImageUpdate(viewport.GaugeLife, viewport.RenderTargetOrbiter.Color, RED, YELLOW, LIGHTGREEN);

    const targetLoad = viewport.RenderTargetWeaponLoad;
    targetLoad.Color.Clear();
    targetLoad.DepthStencil.Clear();
    if(ratioDelay) {
      const pixelCoords = [];
      for(let iLine = 0; iLine < targetLoad.Color.Metrics.y; ++iLine)
        drawLine2D(targetLoad.Color.Metrics, {A: {x: 0, y: iLine}, B: {x: s1(f32((targetLoad.Color.Metrics.x - 1) * ratioDelay)), y: iLine}}, pixelCoords);
      for(let iPixel = 0; iPixel < pixelCoords.length; ++iPixel) {
        const pixelCoord = pixelCoords[iPixel];
        const distanceFromCenter = Math.abs(pixelCoord.y / targetLoad.Color.Metrics.y - .5) * 2;
        setPixel(targetLoad.Color, pixelCoord, interpolateColor(colorDelay, GRAY.Multiplied(.25), distanceFromCenter));
      }
    }

    const targetType = viewport.RenderTargetWeaponType;
    targetType.Color.Clear();
    targetType.DepthStencil.Clear();
    if(ratioOverheat) {
      const pixelCoords = [];
      for(let iLine = 0; iLine < targetType.Color.Metrics.y; ++iLine)
        drawLine2D(targetType.Color.Metrics, {A: {x: 0, y: iLine}, B: {x: s1(f32((targetType.Color.Metrics.x - 1) * ratioOverheat)), y: iLine}}, pixelCoords);
      for(let iPixel = 0; iPixel < pixelCoords.length; ++iPixel) {
        const pixelCoord = pixelCoords[iPixel];
        const distanceFromCenter = Math.abs(pixelCoord.y / targetType.Color.Metrics.y - .5) * 2;
        setPixel(targetType.Color, pixelCoord, interpolateColor(colorCooldown, GRAY.Multiplied(.25), distanceFromCenter));
      }
    }
    return 0;
  };

  return {
    GHG_MENU_COLOR_MODE, BACKGROUND_3D_ONLY,
    MODULE_CAMERA_SIZE, MODULE_VIEWPORT_SIZE, WEAPON_BAR_SIZE, PLAYER_UI_SIZE, HOME_BUTTON_SIZE,
    RED, GREEN, YELLOW, ORANGE, BROWN, GRAY, LIGHTGREEN, LIGHTBLUE, CYAN, DARKBLUE,
    SUIRadialGauge, TRenderTarget, SUIPlayShipPartViewport, SUIPlayer, SUIPlay,
    sprintfTime, sprintfScore, gaugeBuildRadial, gaugeImageUpdate, uiPlayerUpdatePlayGauges,
  };
})();
