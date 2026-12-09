"use strict";

// Browser host for the direct Galaxy Hell and LLC engine translations.
// Simulation, rendering, stage setup and weapon behavior remain owned by the
// translated source modules; this file only supplies the browser surface,
// input state and presentation framebuffer.
const galaxyHellProfileDirect = (() => {
  const gameKeys = new Set(["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "KeyW", "KeyA", "KeyS", "KeyD", "ShiftLeft", "ShiftRight", "ControlLeft", "ControlRight", "KeyC", "Home", "End", "KeyE", "KeyQ", "KeyR"]);

  const start = canvas => {
    const gl = canvas.getContext("webgl2", {alpha: false, antialias: false, depth: true});
    if(!gl)
      throw new Error("WebGL2 is unavailable.");

    const game = new galaxyHellSetup.SGalaxyHell();
    const drawCache = new galaxyHellDrawDirect.SGalaxyHellDrawCache();
    const renderer = new llcEngineWebGLDirect.SEngineWebGLRenderer(gl, galaxyHellWebGLDirect);
    const shipTarget = new llcEngineWebGLDirect.SWebGLRenderTarget(gl);
    const shipLabel = new galaxyHellGPUDirect.SWebGLShipLabel(gl);
    const keyState = {};
    const input = {KeyboardCurrent: {KeyState: keyState}};
    game.DrawCache = drawCache;
    drawCache.UseGPU = true;
    drawCache.DrawShips = (solarSystem, cache, matrixVP) =>
      galaxyHellGPUDirect.drawShipsGPU(renderer, shipTarget, shipLabel, solarSystem, cache, matrixVP);

    const controls = document.createElement("div");
    controls.className = "solar-camera-controls";
    const timeRate = document.createElement("input");
    timeRate.type = "range";
    timeRate.min = "0";
    timeRate.max = "2.5";
    timeRate.step = ".01";
    timeRate.value = "1";
    timeRate.setAttribute("aria-label", "Simulation speed");
    timeRate.title = "Simulation speed: 0x to 2.5x";
    const websiteToggle = document.createElement("button");
    websiteToggle.type = "button";
    websiteToggle.className = "website-toggle";
    websiteToggle.setAttribute("aria-label", "Toggle website");
    websiteToggle.setAttribute("aria-pressed", "false");
    controls.append(timeRate, websiteToggle);
    document.body.append(controls);

    timeRate.addEventListener("input", () => {
      game.CustomTimeScale = Number(timeRate.value);
    });
    websiteToggle.addEventListener("click", () => {
      const hidden = document.body.classList.toggle("website-hidden");
      websiteToggle.setAttribute("aria-pressed", String(hidden));
    });

    const setKey = (event, value) => {
      if(!gameKeys.has(event.code))
        return;
      if(event.code === "ArrowUp" || event.code === "KeyW") keyState.W = keyState.ArrowUp = value;
      else if(event.code === "ArrowDown" || event.code === "KeyS") keyState.S = keyState.ArrowDown = value;
      else if(event.code === "ArrowLeft" || event.code === "KeyA") keyState.A = keyState.ArrowLeft = value;
      else if(event.code === "ArrowRight" || event.code === "KeyD") keyState.D = keyState.ArrowRight = value;
      else if(event.code === "ShiftLeft" || event.code === "ShiftRight") keyState.Shift = value;
      else if(event.code === "ControlLeft" || event.code === "ControlRight") keyState.Control = value;
      else if(event.code === "KeyC") keyState.C = value;
      else if(event.code === "Home") keyState.Home = value;
      else if(event.code === "End") keyState.End = value;
      else if(event.code === "KeyE") keyState.E = value;
      else if(event.code === "KeyQ") keyState.Q = value;
      else if(event.code === "KeyR") keyState.R = value;
      event.preventDefault();
    };
    window.addEventListener("keydown", event => setKey(event, true));
    window.addEventListener("keyup", event => setKey(event, false));
    window.addEventListener("blur", () => Object.keys(keyState).forEach(key => { keyState[key] = false; }));

    const resize = () => {
      const pixelRatio = window.devicePixelRatio || 1;
      const surfaceWidth = Math.max(1, Math.round(canvas.clientWidth * pixelRatio));
      const surfaceHeight = Math.max(1, Math.round(canvas.clientHeight * pixelRatio));
      if(canvas.width === surfaceWidth && canvas.height === surfaceHeight && drawCache.RenderTarget)
        return;
      canvas.width = surfaceWidth;
      canvas.height = surfaceHeight;
      const targetRatioY = 9 / 16;
      const currentRatio = surfaceHeight / surfaceWidth;
      drawCache.RenderTargetMetrics = currentRatio >= targetRatioY
        ? {x: surfaceWidth, y: Math.trunc(surfaceWidth * targetRatioY + .1)}
        : {x: Math.trunc(surfaceHeight / targetRatioY + .1), y: surfaceHeight};
      drawCache.RenderTarget = null;
    };

    resize();
    galaxyHellSetup.solarSystemSetup(game, drawCache.RenderTargetMetrics);
    game.PlayState.GlobalState.Stage = 27;
    galaxyHellSetup.stageSetup(game);
    canvas.dataset.galaxyHellStage = String(game.PlayState.GlobalState.Stage);
    canvas.dataset.galaxyHellShips = String(game.ShipState.SpaceshipManager.ShipCores.length);

    let previous = performance.now();
    const frame = now => {
      resize();
      const elapsed = (now - previous) / 1000;
      previous = now;
      const controller = game.ShipControllers[0];
      controller.Forward = !!(keyState.ArrowUp || keyState.W);
      controller.Back = !!(keyState.ArrowDown || keyState.S);
      controller.Left = !!(keyState.ArrowLeft || keyState.A);
      controller.Right = !!(keyState.ArrowRight || keyState.D);
      controller.Turbo = !!(keyState.Control || keyState.Shift);
      galaxyHellUpdate.solarSystemUpdate(game, elapsed, input);
      galaxyHellDrawDirect.solarSystemDraw(game, drawCache);
      shipTarget.Upload(drawCache.RenderTarget.Color);
      const left = Math.trunc((canvas.width - drawCache.RenderTargetMetrics.x) * .5);
      const bottom = Math.trunc((canvas.height - drawCache.RenderTargetMetrics.y) * .5);
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, shipTarget.Target);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, null);
      gl.clearColor(0, 0, 0, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.blitFramebuffer(0, 0, drawCache.RenderTargetMetrics.x, drawCache.RenderTargetMetrics.y,
        left, bottom, left + drawCache.RenderTargetMetrics.x, bottom + drawCache.RenderTargetMetrics.y,
        gl.COLOR_BUFFER_BIT, gl.NEAREST);
      canvas.dataset.galaxyHellFrame = String(now);
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
    return game;
  };

  return Object.freeze({start});
})();
