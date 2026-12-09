"use strict";

// Direct browser translation of drawShipsGPU() in galaxy_hell_win32.cpp.
const galaxyHellGPUDirect = (() => {
  const {f32, n3f32} = galaxyHellState;
  const {m4f32} = galaxyHellPhysics;
  const {SColorBGRA, SColorFloat} = galaxyHellRasterLH;
  const {SRenderLight, SRenderMaterial} = llcEngineDirect;

  const bgraFromU32 = value => new SColorBGRA(value & 0xFF, (value >>> 8) & 0xFF, (value >>> 16) & 0xFF, (value >>> 24) & 0xFF);

  class SWebGLShipLabel {
    constructor(gl) {
      this.GL = gl;
      this.Program = llcEngineWebGLDirect.createProgram(gl, `#version 300 es
        precision highp float;
        layout(location = 0) in vec2 position;
        uniform vec2 targetMetrics;
        void main() {
          gl_Position = vec4((position.x + 0.5) * 2.0 / targetMetrics.x - 1.0, 1.0 - (position.y + 0.5) * 2.0 / targetMetrics.y, 0.0, 1.0);
          gl_PointSize = 1.0;
        }
      `, `#version 300 es
        precision highp float;
        uniform vec4 labelColor;
        out vec4 outputColor;
        void main() { outputColor = labelColor; }
      `);
      this.VertexBuffer = gl.createBuffer();
      this.TargetMetrics = gl.getUniformLocation(this.Program, "targetMetrics");
      this.LabelColor = gl.getUniformLocation(this.Program, "labelColor");
    }

    Draw(game, iShip, matrixVP, targetMetrics) {
      const pixels = galaxyHellDrawDirect.getShipLabelCoords(game, iShip, matrixVP, targetMetrics, game.DecoState.FontManager.Fonts[10]);
      if(!pixels.length)
        return 0;
      const positions = new Float32Array(pixels.length * 2);
      for(let iPixel = 0; iPixel < pixels.length; ++iPixel) {
        positions[iPixel * 2] = pixels[iPixel].x;
        positions[iPixel * 2 + 1] = pixels[iPixel].y;
      }
      const color = bgraFromU32(game.Pilots[iShip].Color);
      color.a = game.ShipState.SpaceshipManager.ShipCores[iShip].Health > 0 ? 255 : 51;
      const gl = this.GL;
      gl.useProgram(this.Program);
      gl.uniform2f(this.TargetMetrics, targetMetrics.x, targetMetrics.y);
      gl.uniform4f(this.LabelColor, color.r / 255, color.g / 255, color.b / 255, color.a / 255);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.VertexBuffer);
      gl.bufferData(gl.ARRAY_BUFFER, positions, gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 8, 0);
      gl.viewport(0, 0, targetMetrics.x, targetMetrics.y);
      gl.disable(gl.CULL_FACE);
      gl.disable(gl.DEPTH_TEST);
      gl.depthMask(false);
      gl.enable(gl.BLEND);
      gl.blendEquation(gl.FUNC_ADD);
      gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.drawArrays(gl.POINTS, 0, pixels.length);
      return 0;
    }
  }

  const drawExplosionGPU = (renderer, game, explosion) => {
    if(!explosion.Slices.length)
      return 0;
    const graphics = game.ShipState.Engine.Scene.Graphics;
    if(explosion.IndexMesh < 0 || explosion.IndexMesh >= graphics.Meshes.size() || explosion.IndexImage < 0 || explosion.IndexImage >= graphics.Skins.size())
      return -1;
    if(explosion.Slices.length !== explosion.Particles.Position.length)
      return -1;
    const mesh = graphics.Meshes.Elements[explosion.IndexMesh];
    const skin = graphics.Skins.Elements[explosion.IndexImage];
    if(!mesh.GeometryBuffers.length)
      return -1;
    const indicesBuffer = graphics.Buffers.Elements[mesh.GeometryBuffers[0]];
    const positionsBuffer = graphics.Buffers.Elements[mesh.GeometryBuffers[1]];
    const indexBytes = indicesBuffer.Desc.Format.TotalBytes();
    const indexCount = indicesBuffer.Data.length / indexBytes;
    const indices = indexBytes === 1
      ? indicesBuffer.Data
      : new Uint16Array(indicesBuffer.Data.buffer, indicesBuffer.Data.byteOffset, indexCount);
    const positions = new Float32Array(positionsBuffer.Data.buffer, positionsBuffer.Data.byteOffset, positionsBuffer.Data.byteLength / 4);
    const decoder = new TextDecoder();
    let shader = -1;
    for(let iShader = 0; iShader < graphics.Shaders.Names.length; ++iShader)
      if(decoder.decode(graphics.Shaders.Names[iShader]) === "psGalaxyHellFragment") {
        shader = iShader;
        break;
      }
    if(shader < 0)
      return -1;
    for(let iPart = 0; iPart < explosion.Particles.Position.length; ++iPart) {
      const slice = {Offset: (explosion.Slices[iPart].Offset * 3) >>> 0, Count: (explosion.Slices[iPart].Count * 3) >>> 0};
      if(slice.Offset > indexCount || slice.Count > indexCount - slice.Offset)
        return -1;
      if(!slice.Count)
        continue;
      const constants = new llcEngineDirect.SRenderNodeConstants();
      constants.Model.Identity();
      if(iPart % 5) constants.Model.RotationY(f32(game.DecoState.AnimationTime * 2));
      if(iPart % 3) constants.Model.RotationX(f32(game.DecoState.AnimationTime * 2));
      if(iPart % 2) constants.Model.RotationZ(f32(game.DecoState.AnimationTime * 2));
      constants.Model.SetTranslation(explosion.Particles.Position[iPart], false);
      llcEngineDirect.lightFilter(constants.Model.GetTranslation(), renderer.RenderCache.LightsWorld, renderer.RenderCache.LightsNode);
      const matrixMVP = constants.Model.Multiplied(renderer.ConstantBufferScene.View).Multiplied(renderer.ConstantBufferScene.Perspective);
      constants.MVP = matrixMVP.GetTranspose();
      constants.Model = constants.Model.GetTranspose();
      for(let iIndex = slice.Offset; iIndex < slice.Offset + slice.Count; iIndex += 3) {
        let clipped = false;
        for(let iVertex = 0; iVertex < 3; ++iVertex) {
          const positionOffset = indices[iIndex + iVertex] * 3;
          const x = positions[positionOffset], y = positions[positionOffset + 1], z = positions[positionOffset + 2], matrix = matrixMVP.m;
          const clipZ = f32(f32(f32(f32(x * matrix[2]) + f32(y * matrix[6])) + f32(z * matrix[10])) + matrix[14]);
          const clipW = f32(f32(f32(f32(x * matrix[3]) + f32(y * matrix[7])) + f32(z * matrix[11])) + matrix[15]);
          const depth = f32(clipZ / clipW);
          if(depth <= 0 || depth >= 1) {
            clipped = true;
            break;
          }
        }
        if(!clipped && renderer.Render(explosion.IndexMesh, {Offset: iIndex, Count: 3}, skin.Textures, shader, false, constants, renderer.RenderCache.LightsNode, 1, 2) < 0)
          return -1;
      }
    }
    return 0;
  };

  const drawExplosionsGPU = (renderer, game) => {
    if(!game.DecoState.Explosions.length)
      return 0;
    for(const explosion of game.DecoState.Explosions)
      if(drawExplosionGPU(renderer, game, explosion) < 0)
        return -1;
    return 0;
  };

  const drawShipsGPU = (renderer, shipTarget, shipLabel, game, cache, matrixVP) => {
    const scene = game.ShipState.Engine.Scene;
    const graphics = scene.Graphics;
    if(renderer.Graphics !== graphics || renderer.VertexBuffers.length !== graphics.Meshes.size() || renderer.Textures.length !== graphics.Surfaces.size() || renderer.Programs.length !== graphics.Shaders.size())
      if(renderer.CreateDeviceDependentEngineResources(graphics) < 0)
        return -1;
    const colors = cache.RenderTarget.Color;
    const depth = cache.RenderTarget.DepthStencil;
    if(shipTarget.Begin(colors) < 0)
      return -1;
    const constants = renderer.ConstantBufferScene = new llcEngineDirect.SEngineSceneConstants();
    constants.View.Identity();
    constants.Screen.ViewportLH(cache.RenderTargetMetrics);
    constants.Perspective = matrixVP.Multiplied(constants.Screen.GetInverse());
    constants.LightDirection = n3f32.copy(game.ShipState.Scene.Global.LightVector);
    constants.Time = f32(game.DecoState.AnimationTime);
    scene.BuildLightList(renderer.RenderCache.LightsWorld);
    for(let iLight = 0; iLight < cache.LightPointsWorld.length; ++iLight) {
      const light = new SRenderLight();
      light.Position = n3f32.copy(cache.LightPointsWorld[iLight]);
      const color = SColorFloat.FromBGRA(cache.LightColorsWorld[iLight]);
      light.Color.Diffuse = {r: color.r, g: color.g, b: color.b, a: color.a};
      light.Range = f32(10);
      renderer.RenderCache.LightsWorld.push(light);
    }
    const pulse = Math.abs(f32(Math.sin(f32(f32(game.DecoState.AnimationTime) * 3))));
    for(let iShip = 0; iShip < game.ShipState.SpaceshipManager.ShipCores.length; ++iShip) {
      const ship = game.ShipState.SpaceshipManager.ShipCores[iShip];
      if(ship.Health <= 0 && ship.Team)
        continue;
      const color = SColorFloat.FromBGRA(iShip < game.PlayState.Constants.Players ? bgraFromU32(game.Pilots[iShip].Color) : new SColorBGRA(0, 0, 255, 255));
      const emission = pulse < .5 ? new n3f32() : new n3f32(f32(color.r * pulse * .5), f32(color.g * pulse * .5), f32(color.b * pulse * .5));
      galaxyHellDrawDirect.getShipRenderNodes(game, iShip, cache.ShipNodes);
      for(const node of cache.ShipNodes) {
        const material = new SRenderMaterial(graphics.Skins.Elements[scene.RenderNodes.RenderNodes[node].Skin].Material);
        material.Emission = emission;
        if(renderer.DrawEngineNode(scene, node, renderer.RenderCache.LightsWorld, material, 1) < 0)
          return -1;
      }
      if(iShip < game.PlayState.Constants.Players && !ship.Team) {
        if(shipLabel.Draw(game, iShip, matrixVP, colors.Metrics) < 0)
          return -1;
      }
    }
    if(drawExplosionsGPU(renderer, game) < 0)
      return -1;
    return shipTarget.Read(colors, depth);
  };

  return Object.freeze({SWebGLShipLabel, drawExplosionGPU, drawExplosionsGPU, drawShipsGPU});
})();
