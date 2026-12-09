#if defined(LLC_SPACESHIP_PLUME_VERTEX) || defined(GALAXY_HELL_GUIDED_VERTEX)
precision highp float;

#if defined(GALAXY_HELL_GUIDED_VERTEX)
      layout(location=0) in vec4 nozzle;
      layout(location=1) in vec3 jetAxis;
#else
      layout(location=0) in vec3 corner;
      layout(location=1) in vec4 nozzle;
      layout(location=2) in vec3 jetAxis;
#endif
      uniform mat4 projection;
      uniform vec2 viewport;
      out mediump vec2 offset;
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
#if defined(GALAXY_HELL_GUIDED_VERTEX)
        // shadePlume places the core inside 0.60 of the billboard radius.
        coreRadius /= 0.60;
#endif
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
#if defined(GALAXY_HELL_GUIDED_VERTEX)
        const vec3 corners[8]=vec3[8](vec3(-1,-1,0),vec3(1,-1,0),vec3(-1,0,0),vec3(1,0,0),vec3(-1,0,1),vec3(1,0,1),vec3(-1,1,1),vec3(1,1,1));
        vec3 corner=corners[gl_VertexID];
#endif
        vec4 tail = projection * vec4(nozzle.xyz - jetAxis, 1.0);
#if defined(GALAXY_HELL_GUIDED_VERTEX)
        float radius = nozzle.w * length(vec3(projection[0].x,projection[1].x,projection[2].x)) * viewport.x * 0.5;
#else
        float radius = nozzle.w * projection[1].y * viewport.y * 0.5;
#endif
        plumeAlong = corner.z;
        offset = corner.xy;
        gl_Position = expandPlume(tail, projection * vec4(jetAxis, 0.0), offset, plumeAlong, radius, viewport);
        gl_Position.z=2.0*gl_Position.z-gl_Position.w;
      }
    
#else

      precision mediump float;
      in mediump vec2 offset;
      in mediump float plumeAlong;
      
      vec4 shadePlume(vec3 tint, vec3 hot, vec2 corner, float along) {
        float radius = length(corner) / mix(0.16, 1.0, along);
        float core = 1.0 - smoothstep(0.12, 0.60, radius);
        float halo = pow(max(0.0, 1.0 - radius), 1.25);
        float heat = smoothstep(0.0, 1.0, along);
        return vec4(mix(tint, hot, core * heat * heat),
          mix(0.18, 1.0, smoothstep(0.0, 0.75, along)) * (core + (1.0 - core) * halo));
      }
    
      out vec4 fragmentColor;
#if defined(GALAXY_HELL_GUIDED_PIXEL)
      uniform vec4 ShotColor;
#endif
      void main() {
#if defined(GALAXY_HELL_GUIDED_PIXEL)
        fragmentColor = shadePlume(ShotColor.rgb, mix(ShotColor.rgb,vec3(1.0),0.80), offset, plumeAlong);
#else
        fragmentColor = shadePlume(vec3(1.0, 0.055, 0.025), vec3(1.0, 0.86, 0.68), offset, plumeAlong);
#endif
      }
    
#endif
