"use strict";

// WebGL2 platform translation of the existing LLC D3D engine resource and
// d3dDrawEngineNode() paths. Gameplay state remains owned by llcEngineDirect.
const llcEngineWebGLDirect = (() => {
  const {BUFFER_USAGE, SEngineRenderCache, SRenderMaterial, SRenderNodeConstants, lightFilter} = llcEngineDirect;

  const compileShader = (gl, type, source) => {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if(!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
      throw new Error(gl.getShaderInfoLog(shader));
    return shader;
  };

  const createProgram = (gl, vertexSource, fragmentSource) => {
    const program = gl.createProgram();
    gl.attachShader(program, compileShader(gl, gl.VERTEX_SHADER, vertexSource));
    gl.attachShader(program, compileShader(gl, gl.FRAGMENT_SHADER, fragmentSource));
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program, gl.LINK_STATUS))
      throw new Error(gl.getProgramInfoLog(program));
    return program;
  };

  class SWebGLRenderTarget {
    constructor(gl) {
      this.GL = gl;
      this.Color = gl.createTexture();
      this.Depth = gl.createTexture();
      this.Target = gl.createFramebuffer();
      this.Metrics = {x: 0, y: 0};
      this.ColorUpload = new Uint8Array();
      this.ColorRead = new Uint8Array();
      this.DepthRead = new Float32Array();
    }

    Resize(metrics) {
      const gl = this.GL;
      if(this.Metrics.x === metrics.x && this.Metrics.y === metrics.y)
        return 0;
      this.Metrics = {x: metrics.x >>> 0, y: metrics.y >>> 0};
      const texelCount = (this.Metrics.x * this.Metrics.y) >>> 0;
      this.ColorUpload = new Uint8Array(texelCount * 4);
      this.ColorRead = new Uint8Array(texelCount * 4);
      this.DepthRead = new Float32Array(texelCount);
      gl.bindTexture(gl.TEXTURE_2D, this.Color);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, this.Metrics.x, this.Metrics.y, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.bindTexture(gl.TEXTURE_2D, this.Depth);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT32F, this.Metrics.x, this.Metrics.y, 0, gl.DEPTH_COMPONENT, gl.FLOAT, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.Target);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.Color, 0);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.Depth, 0);
      if(gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE)
        return -1;
      return 0;
    }

    Upload(colors) {
      if(this.Resize(colors.Metrics) < 0)
        return -1;
      const width = this.Metrics.x, height = this.Metrics.y;
      for(let y = 0; y < height; ++y) {
        const sourceRow = y * width * 4;
        const targetRow = (height - y - 1) * width * 4;
        for(let x = 0; x < width; ++x) {
          const source = sourceRow + x * 4;
          const target = targetRow + x * 4;
          this.ColorUpload[target] = colors.Texels[source + 2];
          this.ColorUpload[target + 1] = colors.Texels[source + 1];
          this.ColorUpload[target + 2] = colors.Texels[source];
          this.ColorUpload[target + 3] = colors.Texels[source + 3];
        }
      }
      const gl = this.GL;
      gl.bindTexture(gl.TEXTURE_2D, this.Color);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, this.ColorUpload);
      return 0;
    }

    Begin(colors) {
      if(!colors.Texels.length || this.Upload(colors) < 0)
        return -1;
      const gl = this.GL;
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.Target);
      gl.viewport(0, 0, this.Metrics.x, this.Metrics.y);
      gl.clearDepth(1);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      return 0;
    }

    Read(colors, depth) {
      if(colors.Metrics.x !== depth.Metrics.x || colors.Metrics.y !== depth.Metrics.y || colors.Metrics.x !== this.Metrics.x || colors.Metrics.y !== this.Metrics.y)
        return -1;
      const gl = this.GL, width = this.Metrics.x, height = this.Metrics.y;
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.Target);
      gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, this.ColorRead);
      gl.readPixels(0, 0, width, height, gl.DEPTH_COMPONENT, gl.FLOAT, this.DepthRead);
      for(let y = 0; y < height; ++y) {
        const sourceRow = (height - y - 1) * width;
        const targetRow = y * width;
        for(let x = 0; x < width; ++x) {
          const source = (sourceRow + x) * 4;
          const target = (targetRow + x) * 4;
          colors.Texels[target] = this.ColorRead[source + 2];
          colors.Texels[target + 1] = this.ColorRead[source + 1];
          colors.Texels[target + 2] = this.ColorRead[source];
          colors.Texels[target + 3] = this.ColorRead[source + 3];
          const sourceDepth = this.DepthRead[sourceRow + x];
          depth.Texels[targetRow + x] = sourceDepth >= 1 ? 0xFFFFFFFF : Math.trunc(0xFFFFFFF * sourceDepth) >>> 0;
        }
      }
      return 0;
    }
  }

  const getNodeTransform = (nodeManager, iNode, sceneConstants) => {
    const nodeConstants = new SRenderNodeConstants(nodeManager.Transforms[iNode]);
    nodeConstants.Model = nodeManager.BaseTransforms[iNode].Model.Multiplied(nodeConstants.Model);
    nodeConstants.ModelInverse = nodeConstants.Model.GetInverse();
    nodeConstants.ModelInverseTranspose = nodeConstants.ModelInverse.GetTranspose();
    nodeConstants.MVP = nodeConstants.Model.Multiplied(sceneConstants.View).Multiplied(sceneConstants.Perspective);
    nodeConstants.Model = nodeConstants.Model.GetTranspose();
    nodeConstants.ModelInverse = nodeConstants.ModelInverse.GetTranspose();
    nodeConstants.ModelInverseTranspose = nodeConstants.ModelInverseTranspose.GetTranspose();
    nodeConstants.MVP = nodeConstants.MVP.GetTranspose();
    nodeConstants.NodeSize = galaxyHellState.n3f32.copy(nodeManager.BaseTransforms[iNode].NodeSize);
    return nodeConstants;
  };

  class SEngineWebGLRenderer {
    constructor(gl, shaderSource) {
      this.GL = gl;
      this.ShaderSource = shaderSource;
      this.DepthClamp = gl.getExtension("EXT_depth_clamp");
      this.Graphics = null;
      this.VertexBuffers = [];
      this.IndexBuffers = [];
      this.IndexCounts = [];
      this.Textures = [];
      this.Programs = [];
      this.ProgramUniforms = [];
      this.LightTexture = gl.createTexture();
      this.RenderCache = new SEngineRenderCache();
      this.ConstantBufferScene = new llcEngineDirect.SEngineSceneConstants();
      this.WhiteTexture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, this.WhiteTexture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255,255,255,255]));
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    }

    CreateDeviceDependentEngineResources(graphics) {
      const gl = this.GL;
      this.Graphics = graphics;
      this.VertexBuffers.length = 0;
      this.IndexBuffers.length = 0;
      this.IndexCounts.length = 0;
      for(const mesh of graphics.Meshes.Elements) {
        if(!mesh) {
          this.VertexBuffers.push(null);
          this.IndexBuffers.push(null);
          this.IndexCounts.push(0);
          continue;
        }
        let indexBuffer = null;
        const vertexBuffers = [];
        for(const iBuffer of mesh.GeometryBuffers) {
          const buffer = graphics.Buffers.Elements[iBuffer];
          if(buffer.Desc.Usage === BUFFER_USAGE.Index)
            indexBuffer = buffer;
          else
            vertexBuffers.push(buffer);
        }
        if(!indexBuffer || vertexBuffers.length !== 3)
          throw new Error("LLC engine mesh does not contain index, position, normal and UV buffers.");
        const vertexCount = vertexBuffers[0].Data.byteLength / vertexBuffers[0].Desc.Format.TotalBytes();
        const packed = new Float32Array(vertexCount * 8);
        for(let iValue = 0; iValue < vertexCount; ++iValue) {
          let iPacked = iValue * 8;
          for(const buffer of vertexBuffers) {
            if(!buffer.Desc.Format.IsFloat || buffer.Desc.Format.ElementBytes() !== 4)
              throw new Error("Galaxy Hell vertex input requires current LLC float32 buffers.");
            const values = new Float32Array(buffer.Data.buffer, buffer.Data.byteOffset, buffer.Data.byteLength / 4);
            const elementCount = buffer.Desc.Format.ElementCount + 1;
            for(let iElement = 0; iElement < elementCount; ++iElement)
              packed[iPacked++] = values[iValue * elementCount + iElement];
          }
        }
        const vertexHandle = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, vertexHandle);
        gl.bufferData(gl.ARRAY_BUFFER, packed, gl.STATIC_DRAW);
        this.VertexBuffers.push(vertexHandle);

        const indexSize = indexBuffer.Desc.Format.TotalBytes();
        let indices;
        if(indexSize === 1)
          indices = Uint16Array.from(indexBuffer.Data);
        else if(indexSize === 2)
          indices = new Uint16Array(indexBuffer.Data.buffer, indexBuffer.Data.byteOffset, indexBuffer.Data.byteLength / 2);
        else
          throw new Error("The existing LLC D3D engine path binds Galaxy Hell indices as 16-bit values.");
        const indexHandle = gl.createBuffer();
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexHandle);
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
        this.IndexBuffers.push(indexHandle);
        this.IndexCounts.push(indices.length);
      }

      this.Textures.length = 0;
      for(const surface of graphics.Surfaces.Elements) {
        if(!surface) {
          this.Textures.push(null);
          continue;
        }
        const rgba = new Uint8Array(surface.Data.length);
        for(let i = 0; i < surface.Data.length; i += 4) {
          rgba[i] = surface.Data[i + 2];
          rgba[i + 1] = surface.Data[i + 1];
          rgba[i + 2] = surface.Data[i];
          rgba[i + 3] = surface.Data[i + 3];
        }
        const texture = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, surface.Desc.Dimensions.x, surface.Desc.Dimensions.y, 0, gl.RGBA, gl.UNSIGNED_BYTE, rgba);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        this.Textures.push(texture);
      }

      const decoder = new TextDecoder();
      this.Programs.length = 0;
      this.ProgramUniforms.length = 0;
      for(const nameBytes of graphics.Shaders.Names) {
        const name = decoder.decode(nameBytes);
        const fragmentSource = this.ShaderSource.fragmentShaders[name];
        if(!fragmentSource)
          throw new Error(`Missing translated Galaxy Hell shader: ${name}`);
        const program = createProgram(gl, this.ShaderSource.vertexShader, fragmentSource);
        this.Programs.push(program);
        this.ProgramUniforms.push({
          mvp: gl.getUniformLocation(program, "mvp"),
          model: gl.getUniformLocation(program, "model"),
          screen: gl.getUniformLocation(program, "screen"),
          texDiffuse: gl.getUniformLocation(program, "texDiffuse"),
          engineLights: gl.getUniformLocation(program, "engineLights"),
          engineLightCount: gl.getUniformLocation(program, "engineLightCount"),
          lightDirection: gl.getUniformLocation(program, "lightDirection"),
          emission: gl.getUniformLocation(program, "emission"),
        });
      }
      return 0;
    }

    SetLights(program, uniforms, lights) {
      const gl = this.GL;
      const values = new Float32Array(Math.max(1, lights.length) * 8);
      for(let iLight = 0; iLight < lights.length; ++iLight) {
        const light = lights[iLight], offset = iLight * 8;
        values[offset] = light.Position.x;
        values[offset + 1] = light.Position.y;
        values[offset + 2] = light.Position.z;
        values[offset + 3] = light.Range;
        values[offset + 4] = light.Color.Diffuse.r;
        values[offset + 5] = light.Color.Diffuse.g;
        values[offset + 6] = light.Color.Diffuse.b;
        values[offset + 7] = light.Color.Diffuse.a;
      }
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, this.LightTexture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, Math.max(1, lights.length * 2), 1, 0, gl.RGBA, gl.FLOAT, values);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.uniform1i(uniforms.engineLights, 1);
      gl.uniform1i(uniforms.engineLightCount, lights.length);
      return 0;
    }

    Render(iMesh, indexRange, iTextures, iShader, alpha, nodeConstants, lights, iVertexShader = 0, cullMode = 0) {
      const gl = this.GL;
      if(!this.DepthClamp || cullMode > 2 || iVertexShader > 1 || iShader >= this.Programs.length || iMesh >= this.IndexBuffers.length || iMesh >= this.VertexBuffers.length)
        return -1;
      const program = this.Programs[iShader], uniforms = this.ProgramUniforms[iShader];
      gl.useProgram(program);
      gl.uniformMatrix4fv(uniforms.mvp, false, nodeConstants.MVP.GetTranspose().m);
      gl.uniformMatrix4fv(uniforms.model, false, nodeConstants.Model.GetTranspose().m);
      gl.uniformMatrix4fv(uniforms.screen, false, this.ConstantBufferScene.Screen.m);
      gl.uniform3f(uniforms.lightDirection, this.ConstantBufferScene.LightDirection.x, this.ConstantBufferScene.LightDirection.y, this.ConstantBufferScene.LightDirection.z);
      gl.uniform3f(uniforms.emission, nodeConstants.Material.Emission.x, nodeConstants.Material.Emission.y, nodeConstants.Material.Emission.z);
      this.SetLights(program, uniforms, lights);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, iTextures.length && this.Textures[iTextures[0]] ? this.Textures[iTextures[0]] : this.WhiteTexture);
      gl.uniform1i(uniforms.texDiffuse, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, this.VertexBuffers[iMesh]);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 32, 0);
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 32, 12);
      gl.enableVertexAttribArray(2);
      gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 32, 24);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.IndexBuffers[iMesh]);
      gl.frontFace(gl.CW);
      gl.enable(this.DepthClamp.DEPTH_CLAMP_EXT);
      if(cullMode === 2)
        gl.disable(gl.CULL_FACE);
      else {
        gl.enable(gl.CULL_FACE);
        gl.cullFace(cullMode === 0 ? gl.BACK : gl.FRONT);
      }
      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LESS);
      gl.depthMask(!alpha);
      if(alpha) {
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      }
      else
        gl.disable(gl.BLEND);
      gl.drawElements(gl.TRIANGLES, indexRange.Count, gl.UNSIGNED_SHORT, indexRange.Offset * 2);
      return 0;
    }

    DrawEngineNode(scene, iNode, lights, material, iVertexShader = 0, cullMode = 0) {
      if(iNode >= scene.RenderNodes.size() || !scene.Graphics)
        return -1;
      const node = scene.RenderNodes.RenderNodes[iNode];
      if(node.Mesh >= scene.Graphics.Meshes.size() || node.Skin >= scene.Graphics.Skins.size())
        return -1;
      const mesh = scene.Graphics.Meshes.Elements[node.Mesh];
      const skin = scene.Graphics.Skins.Elements[node.Skin];
      if(!mesh.GeometryBuffers.length)
        return -1;
      const indexCount = this.IndexCounts[node.Mesh];
      const indexRange = node.Slice < mesh.GeometrySlices.length ? mesh.GeometrySlices[node.Slice].Slice : {Offset: 0, Count: indexCount};
      if(indexRange.Offset > indexCount || indexRange.Count > indexCount - indexRange.Offset)
        return -1;
      const constants = getNodeTransform(scene.RenderNodes, iNode, this.ConstantBufferScene);
      constants.Material = material ? new SRenderMaterial(material) : new SRenderMaterial(skin.Material);
      const model = scene.RenderNodes.BaseTransforms[iNode].Model.Multiplied(scene.RenderNodes.Transforms[iNode].Model);
      lightFilter(model.GetTranslation(), lights, this.RenderCache.LightsNode);
      return this.Render(node.Mesh, indexRange, skin.Textures, node.Shader, constants.Material.Color.Diffuse.a !== 1, constants, this.RenderCache.LightsNode, iVertexShader, cullMode);
    }
  }

  return Object.freeze({compileShader, createProgram, getNodeTransform, SWebGLRenderTarget, SEngineWebGLRenderer});
})();
