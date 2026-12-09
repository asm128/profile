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
      uniform highp vec2 orbitPixelWidths;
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
        orbitBodyOffset = vec2(0.0);
        if(effect == 7) {
          vec2 orbitFocus = vec2(orbitEccentricity * 0.5, 0.0);
          if(texCoord.y >= 2.0) {
            vec2 linkDirection = orbitBodyPosition - orbitFocus;
            vec2 linkNormal = normalize(vec2(-linkDirection.y, linkDirection.x));
            vertex.xz = mix(orbitFocus, orbitBodyPosition, texCoord.x);
          } else {
            orbitBodyOffset = (vertex.xz - orbitBodyPosition) + (positionLow.xz - orbitBodyPositionLow) + normalize(vertex.xz) * (0.5 - texCoord.y) * orbitBandWidth;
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
        if(effect == 7 && texCoord.y < 2.0) {
          vec2 radial = normalize(position.xz);
          vec4 center = gl_Position;
          gl_Position += (mvp * vec4(radial.x, 0.0, radial.y, 0.0)) * (0.5 - texCoord.y) * orbitBandWidth;
          vec4 tangent = mvp * vec4(-radial.y, 0.0, radial.x, 0.0);
          vec2 direction = (tangent.xy * center.w - center.xy * tangent.w) * linkViewport;
          float span = length(direction);
          if(center.w > 0.0 && gl_Position.w > 0.0 && span > 0.0) {
            vec2 across = vec2(-direction.y, direction.x) / span;
            vec2 offsetPixels = (gl_Position.xy / gl_Position.w - center.xy / center.w) * linkViewport * 0.5;
            float signedWidth = dot(offsetPixels, across);
            if(abs(signedWidth) < max(1.5, 0.5 * orbitPixelWidths.x / center.w)) {
              vec4 radialClip = mvp * vec4(radial.x, 0.0, radial.y, 0.0);
              float side = sign(dot(radialClip.xy * center.w - center.xy * radialClip.w, across));
              if(side == 0.0) side = 1.0;
              side *= 1.0 - 2.0 * texCoord.y;
              gl_Position.xy = center.xy + side * max(3.0, orbitPixelWidths.x / center.w) * across / linkViewport * center.w;
              gl_Position.zw = center.zw;
            }
          }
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
          gl_Position = center + mvp * vec4(linkNormal.x, 0.0, linkNormal.y, 0.0) * (texCoord.y - 2.5) * 1.57079633 * orbitDialHalfWidth;
          vec2 direction = (body.xy * focus.w - focus.xy * body.w) * linkViewport;
          float directionLength = length(direction);
          if(center.w > 0.0 && gl_Position.w > 0.0 && directionLength > 0.0) {
            vec2 across = vec2(-direction.y, direction.x) / directionLength;
            vec2 offsetPixels = (gl_Position.xy / gl_Position.w - center.xy / center.w) * linkViewport * 0.5;
            float signedWidth = dot(offsetPixels, across);
            // Keep the soft-edged link readable in proportion to the body.
            if(abs(signedWidth) < max(1.5, 0.5 * orbitPixelWidths.y / center.w)) {
              float side = signedWidth == 0.0 ? sign(texCoord.y - 2.5) : sign(signedWidth);
              gl_Position.xy = center.xy + side * max(3.0, orbitPixelWidths.y / center.w) * across / linkViewport * center.w;
              gl_Position.zw = center.zw;
            }
          }
        }
        gl_PointSize = clamp((22.0 - 10.0 * life) / max(1.0, gl_Position.w), 1.4, 5.4);
        viewNormal = normalize(mat3(modelView) * normal);
        // Keep the interpolated eye vector in mediump range for planet-local meshes.
        hullToEye = effect == 1 || effect == 8 || effect == 10 || effect == 11 || effect == 13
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
        orbitPosition = effect == 7 ? (mat3(orbitModel) * (texCoord.y < 2.0 ? position * (1.0 - .1 * texCoord.y) : position)) : vec3(0.0);
        gl_Position.z=2.0*gl_Position.z-gl_Position.w;
      }
    
#else
precision mediump float;
uniform vec4 color;uniform float orbitOpacity;uniform vec3 orbitParameters;uniform highp float orbitWaveFrequency,orbitBodyRadius;uniform mediump float time;in highp vec3 orbitPosition;in highp vec2 orbitBodyOffset;in highp vec2 uv;out vec4 fragmentColor;
      vec4 shadeOrbit() {
        bool link = uv.y >= 2.0;
        float orbitDiameter = orbitParameters.x;
        // SSiege psOrbit: world-space wave drives alpha, scaled UV wave drives RGB.
        highp float radialPhase = link ? uv.x * 31.41593 - time * 4.0 : (length(orbitPosition) * 1200.0) * orbitWaveFrequency + time * 10.0;
        float diffuseFactor = max(0.0, sin(radialPhase));
        highp float waveDiameter = orbitDiameter * orbitWaveFrequency;
        highp vec2 scaledUV = uv * waveDiameter;
        highp float uvPhase = link ? uv.x * 18.84956 - time * 2.0 : (distance(scaledUV, vec2(waveDiameter * 0.5))
          - time * (0.005 / waveDiameter)) * 3.14159 * 100.0;
        float randFactor = max(0.0, sin(uvPhase));
        vec3 base = clamp(color.rgb * 2.0, 0.0, 1.0);
        vec3 rgb = clamp(base * (1.0 + randFactor), 0.0, 1.0);
        if(orbitParameters.z > 0.0) {
          // Bring a little pale ice into the crest over Pluto's reddish terrain color.
          float wave = link ? smoothstep(0.12, 0.95, randFactor) : randFactor;
          rgb = mix(base, vec3(1.0), 0.30 * wave);
        }
        if(link) {
          float across = abs(uv.y - 2.5) * 2.0;
          float halo = exp(-5.0 * across * across) * (1.0 - smoothstep(.85,1.0,across));
          float core = exp(-90.0 * across * across),wave=pow(diffuseFactor,8.0);
          return vec4(mix(rgb,vec3(1.0),core*wave*.8),min(.50,color.a*(halo*(.18+.65*wave)+core*.45))*orbitParameters.y);
        }
        float clearance = smoothstep(orbitBodyRadius, orbitBodyRadius * 1.6, length(orbitBodyOffset));
        float edge = 1.0 - abs(uv.y - 0.5) * 2.0;
        return vec4(rgb, min(.50, color.a * diffuseFactor * edge * clearance));
      }


void main(){fragmentColor=shadeOrbit();fragmentColor.a=clamp(fragmentColor.a,0.0,1.0)*orbitOpacity;}

#endif
