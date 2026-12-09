#if defined(LLC_PLANETARY_ORBIT_VERTEX)
precision highp float;

      layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
      layout(location=2) in vec2 texCoord;
      layout(location=3) in vec3 positionLow;
      uniform mat4 modelView;
      uniform float hullScale;
      uniform float exhaustScale;
      uniform vec4 reactorLight; // view-space center and inverse portal radius
      uniform mat4 orbitModel;
      uniform highp float orbitDialHalfWidth;
      uniform highp float orbitBodyRadius;
      uniform highp float orbitBandWidth;
      uniform mediump float orbitGlow;
      uniform highp float orbitGlowRadius;
      uniform highp vec4 orbitBodyClip;
      uniform highp vec2 orbitBodyPosition;
      uniform highp vec2 orbitBodyPositionLow;
      uniform highp float orbitEccentricity;
      uniform mediump int effect;
      uniform mediump float time;
      out mediump vec3 viewNormal;
      out mediump vec3 hullToEye;
      out mediump vec3 hullOffset;
      out mediump vec3 toExhaust;
      out mediump float life;
      uniform mat4 mvp;
      uniform vec2 linkViewport;
      out vec3 surfaceNormal;
      out highp vec3 orbitPosition;
      out highp vec2 orbitBodyOffset;
      out vec2 uv;
      out mediump float plumeAlong;
      
      vec4 expandPlume(vec4 tail, vec4 axis, inout vec2 corner, inout float along, float radius, vec2 viewport) {
        vec4 head = tail + axis;
        vec4 nearest = tail.w < head.w ? tail : head;
        vec2 direction = (axis.xy * tail.w - tail.xy * axis.w) * viewport;
        float span = length(direction);
        direction = span > 0.0 ? direction / span : vec2(0.0, 1.0);
        vec2 across = vec2(-direction.y, direction.x);
        // Keep the bright core of a resolved jet, then let its width shrink with its projected length.
        float axisPixels = 0.5 * span / max(1e-20, abs(tail.w * head.w));
        float coreRadius = min(1.10, 0.5 * axisPixels);
        float nearWidth = max(radius, coreRadius * abs(nearest.w));
        float sideView = smoothstep(0.0, 1.0, span / max(1e-20, 4.0 * abs(nearest.w) * nearWidth));
        vec4 center = mix(nearest, tail + along * axis, sideView);
        float fullWidth = max(radius, coreRadius * abs(center.w));
        along = mix(1.0, along, sideView);
        corner *= mix(0.16, 1.0, along);
        center.xy += (corner.x * across + corner.y * direction) * (2.0 * fullWidth) / viewport;
        return center;
      }
    
      void main() {
        vec3 vertex = position;
        uv = texCoord;
        if(effect == 7 && orbitGlow > .5) {
          vec3 center = vec3(normalize(position.xz).x * .5, 0.0, normalize(position.xz).y * .5);
          vertex = center + (position - center) * (orbitGlowRadius / .025);
        }
        orbitBodyOffset = vec2(0.0);
        if(effect == 7) {
          vec2 orbitFocus = vec2(orbitEccentricity * 0.5, 0.0);
          if(texCoord.y >= 2.0) {
            vec2 linkDirection = orbitBodyPosition - orbitFocus;
            vec2 linkNormal = normalize(vec2(-linkDirection.y, linkDirection.x));
            vertex.xz = mix(orbitFocus, orbitBodyPosition, texCoord.x);
          } else {
            orbitBodyOffset = (vertex.xz - orbitBodyPosition) + (positionLow.xz - orbitBodyPositionLow);
          }
        }
        life = fract(time * (0.7 + texCoord.y * 0.6) + texCoord.x);
        if(effect == 2) {
          vertex.xz *= 1.0 + life * 3.5;
          vertex.y -= life * (2.5 + texCoord.y);
        }
        gl_Position = mvp * vec4(vertex, 1.0);
        if(effect == 7) {
          gl_Position = orbitBodyClip + mvp * vec4(vertex.x - orbitBodyPosition.x, vertex.y, vertex.z - orbitBodyPosition.y, 0.0);
          if(texCoord.y < 2.0) gl_Position += mvp * vec4(positionLow.x - orbitBodyPositionLow.x, positionLow.y, positionLow.z - orbitBodyPositionLow.y, 0.0);
        }
        if(effect == 7 && texCoord.y < 2.0 && orbitGlow < .5) {
          vec2 radial = normalize(position.xz);
          vec4 across = mvp * vec4(radial.x, 0.0, radial.y, 0.0);
          vec2 pixelDerivative = .5 * linkViewport * (across.xy * gl_Position.w - gl_Position.xy * across.w) / max(1e-20, gl_Position.w * gl_Position.w);
          // A distant ring needs coverage, but every widened vertex stays in its orbital plane.
          float width = max(orbitBandWidth, min(.02, 5.0 / max(length(pixelDerivative), 1e-12)));
          orbitBodyOffset += radial * (0.5 - texCoord.y) * width;
          gl_Position += across * (0.5 - texCoord.y) * width;
        }
        plumeAlong = 0.0;
        if(effect == 9) {
          plumeAlong = 0.5 * position.y;
          float radius = 0.22 * length(vec3(mvp[0].x, mvp[1].x, mvp[2].x)) * linkViewport.x * 0.5;
          gl_Position = expandPlume(mvp[3], 2.0 * mvp[1], uv, plumeAlong, radius, linkViewport);
        }
        if(effect == 7 && texCoord.y >= 2.0) {
          vec2 orbitFocus = vec2(orbitEccentricity * 0.5, 0.0);
          vec2 linkCenter = mix(orbitFocus, orbitBodyPosition, texCoord.x);
          vec4 center = orbitBodyClip + mvp * vec4(linkCenter.x - orbitBodyPosition.x, vertex.y, linkCenter.y - orbitBodyPosition.y, 0.0);
          vec4 focus = orbitBodyClip + mvp * vec4(orbitFocus.x - orbitBodyPosition.x, vertex.y, orbitFocus.y - orbitBodyPosition.y, 0.0);
          vec4 body = orbitBodyClip;
          vec2 linkNormal = normalize(vec2(-(orbitBodyPosition.y - orbitFocus.y), orbitBodyPosition.x - orbitFocus.x));
          vec4 across = mvp * vec4(linkNormal.x, 0.0, linkNormal.y, 0.0);
          vec2 pixelDerivative = .5 * linkViewport * (across.xy * center.w - center.xy * across.w) / max(1e-20, center.w * center.w);
          float width = max(1.57079633 * orbitDialHalfWidth, min(.02, 5.0 / max(length(pixelDerivative), 1e-12)));
          gl_Position = center + across * (texCoord.y - 2.5) * width;
        }
        gl_PointSize = clamp((22.0 - 10.0 * life) / max(1.0, gl_Position.w), 1.4, 5.4);
        viewNormal = normalize(mat3(modelView) * normal);
        // Keep the interpolated eye vector in mediump range for planet-local meshes.
        hullToEye = effect == 1 || effect == 8 || effect == 10 || effect == 11 || effect == 13 || orbitGlow > .5
          ? -(modelView * vec4(vertex, 1.0)).xyz / max(length(modelView[3].xyz), 1e-12)
          : vec3(0.0, 0.0, 1.0);
        hullOffset = effect == 1 ? (mat3(modelView) * vertex) / hullScale : vec3(0.0);
        if(effect == 10) hullOffset = (reactorLight.xyz - (modelView * vec4(vertex, 1.0)).xyz) * reactorLight.w;
        // In units of the spill radius, relative to the luminous gas just aft of the nozzle.
        toExhaust = vec3(2.0);
        if(effect == 1 && exhaustScale > 0.0) {
          vec3 delta = vec3(0.0, -1.1 - 0.38, 0.0) - vertex / exhaustScale;
          toExhaust = mat3(modelView) * delta / (1.85 * length(modelView[1].xyz));
        }
        surfaceNormal = normal;
        orbitPosition = effect == 7 ? mat3(orbitModel) * vec3(orbitBodyOffset.x, 0.0, orbitBodyOffset.y) : vec3(0.0);
        gl_Position.z=2.0*gl_Position.z-gl_Position.w;
      }
    
#else
precision mediump float;
uniform vec4 color;uniform float orbitOpacity,orbitGlow,orbitGlowStrength;uniform vec3 orbitParameters;uniform highp float orbitWaveFrequency,orbitBodyRadius,linkWaveFrequency;uniform highp vec4 orbitWaveReference;uniform highp vec3 orbitWavePhase;uniform mediump float time;in highp vec3 orbitPosition;in highp vec2 orbitBodyOffset;in highp vec2 uv;in mediump vec3 viewNormal;in mediump vec3 hullToEye;out vec4 fragmentColor;
      vec4 shadeOrbit() {
        bool link = uv.y >= 2.0;
        vec3 base = clamp(color.rgb * 2.0, 0.0, 1.0);
        if(orbitGlow > .5) {
          float facing = max(0.0, dot(normalize(viewNormal), normalize(hullToEye)));
          return vec4(base, .14 * orbitGlowStrength * facing * facing);
        }
        // Subtract radial distances through their squared difference to retain local precision.
        highp float radialDelta = (2.0 * dot(orbitWaveReference.xyz, orbitPosition) + dot(orbitPosition, orbitPosition) * orbitWaveReference.w) / (length(orbitWaveReference.xyz + orbitPosition * orbitWaveReference.w) + 1.0);
        highp float cycles = link ? uv.x * linkWaveFrequency : radialDelta * orbitWaveFrequency;
        // Rings: 1,000/10,000/100,000 km from their orbital centre; links: 10,000/100,000/1,000,000 km from their parent endpoint.
        highp vec3 phase = (cycles * 6.283185307 - time * 10.0) * vec3(1.0, .1, .01) + (link ? vec3(0.0) : orbitWavePhase);
        vec3 contrast = vec3(1.0) - smoothstep(vec3(1.570796327), vec3(6.283185307), fwidth(phase));
        vec3 waves = mix(vec3(.5), .5 + .5 * sin(phase), contrast) * vec3(.2, .35, .45);
        float diffuseFactor = waves.x + waves.y + waves.z, randFactor = diffuseFactor;
        float neutral = 1.0 - (max(base.r, max(base.g, base.b)) - min(base.r, min(base.g, base.b)));
        vec3 fineTint = mix(base, mix(base.gbr, vec3(1.0, .84, .55), neutral), .28);
        vec3 broadTint = mix(base, mix(base.brg, vec3(.5, .75, 1.0), neutral), .28);
        vec3 rgb = (fineTint * waves.x + base * waves.y + broadTint * waves.z) / max(waves.x + waves.y + waves.z, 1e-5);
        float across = abs(uv.y - (link ? 2.5 : .5)) * 2.0;
        float edge = exp(-4.33217 * across * across) * (1.0 - smoothstep(.8, 1.0, across));
        if(link) return vec4(rgb * .8, min(.50, mix(color.a * .42, .48, orbitGlowStrength) * diffuseFactor * edge) * orbitParameters.y);
        if(orbitParameters.z > 0.0) {
          // Bring a little pale ice into the crest over Pluto's reddish terrain color.
          rgb = mix(base, vec3(1.0), 0.30 * randFactor);
        }
        float clearance = smoothstep(orbitBodyRadius, orbitBodyRadius * 1.6, length(orbitBodyOffset));
        return vec4(rgb, min(.50, mix(color.a * .65, .75, orbitGlowStrength) * diffuseFactor * edge * clearance));
      }


void main(){fragmentColor=shadeOrbit();fragmentColor.a=clamp(fragmentColor.a,0.0,1.0)*orbitOpacity;}

#endif
