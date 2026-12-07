"use strict";

// Direct WebGL2 translation of GalaxyHellShader.hlsli,
// GalaxyHellLighting.hlsli, vsGalaxyHell.hlsl, psGalaxyHell.hlsl and
// psGalaxyHellFragment.hlsl.
const galaxyHellWebGLDirect = (() => {
  const vertexShader = `#version 300 es
    precision highp float;
    layout(location = 0) in vec3 position;
    layout(location = 1) in vec3 normal;
    layout(location = 2) in vec2 texCoord;
    uniform mat4 mvp;
    uniform mat4 model;
    uniform mat4 screen;
    out highp vec3 worldPositionTimesClipW;
    out highp vec2 uvTimesClipW;
    flat out highp vec3 worldNormal;
    void main() {
      gl_Position = mvp * vec4(position, 1.0);
      gl_Position.xy += vec2(0.5 / screen[0][0], 0.5 / screen[1][1]) * gl_Position.w;
      gl_Position.z = gl_Position.z * 2.0 - gl_Position.w;
      worldPositionTimesClipW = (model * vec4(position, 1.0)).xyz * gl_Position.w;
      worldNormal = normalize((model * vec4(normal, 0.0)).xyz);
      uvTimesClipW = texCoord * gl_Position.w;
    }
  `;

  const fragmentShader = fragment => `#version 300 es
    precision highp float;
    precision highp int;
    uniform sampler2D texDiffuse;
    uniform sampler2D engineLights;
    uniform int engineLightCount;
    uniform vec3 lightDirection;
    uniform vec3 emission;
    in highp vec3 worldPositionTimesClipW;
    in highp vec2 uvTimesClipW;
    flat in highp vec3 worldNormal;
    out vec4 outputColor;

    vec3 shadeGalaxyHell(vec3 normal) {
      vec3 worldPosition = worldPositionTimesClipW * gl_FragCoord.w;
      vec2 uv = uvTimesClipW * gl_FragCoord.w;
      ivec2 dimensions = textureSize(texDiffuse, 0);
      vec2 unit = vec2(dimensions) - vec2(0.000001);
      uvec2 texel = uvec2(uv * unit) % uvec2(dimensions);
      vec3 color = texelFetch(texDiffuse, ivec2(texel), 0).rgb;
      vec3 accumulated = vec3(0.0);
      vec3 ambient = engineLightCount != 0 ? color / (10.0 * float(engineLightCount)) : vec3(0.0);
      for(int iLight = 0; iLight < engineLightCount; ++iLight) {
        vec4 positionAndRange = texelFetch(engineLights, ivec2(iLight * 2, 0), 0);
        vec3 diffuse = texelFetch(engineLights, ivec2(iLight * 2 + 1, 0), 0).rgb;
        vec3 offset = positionAndRange.xyz - worldPosition;
        float distanceSquared = dot(offset, offset);
        float rangeSquared = positionAndRange.w * positionAndRange.w;
        if(distanceSquared > rangeSquared)
          continue;
        accumulated += ambient;
        if(dot(offset, normal) <= 0.0)
          continue;
        accumulated += color * diffuse * max(0.0, 1.0 - distanceSquared / rangeSquared);
      }
      vec3 shaded = clamp(color * 0.2 + clamp(color * dot(normal, lightDirection), 0.0, 1.0) + clamp(accumulated, 0.0, 1.0), 0.0, 1.0);
      return floor(shaded * 255.0) * (1.0 / 255.0);
    }

    void main() {
      vec3 normal = worldNormal;
      ${fragment ? "if(!gl_FrontFacing) normal = -normal;" : ""}
      vec3 shaded = shadeGalaxyHell(normal);
      ${fragment ? "" : "shaded = floor(clamp(shaded + emission, 0.0, 1.0) * 255.0) * (1.0 / 255.0);"}
      outputColor = vec4(shaded, 1.0);
    }
  `;

  return Object.freeze({
    vertexShader,
    fragmentShaders: Object.freeze({
      psGalaxyHell: fragmentShader(false),
      psGalaxyHellFragment: fragmentShader(true),
    }),
  });
})();
