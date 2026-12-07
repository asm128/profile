#if defined(LLC_PLANETARY_HALO_VERTEX)

      layout(location=0) in vec2 corner;
      uniform mat4 projection;
      uniform vec3 center;
      uniform vec2 radii;
      out mediump vec2 offset;
      void main() {
        offset = corner * radii.y;
        gl_Position = projection * vec4(center + vec3(offset * radii.x, 0.0), 1.0);
        gl_Position.z = 2.0 * gl_Position.z - gl_Position.w;
      }
    
#else

      precision mediump float;
      uniform vec3 tint, lightDirection;
      uniform float solar;
      in mediump vec2 offset;
out vec4 fragmentColor;
      void main() {
        float radius = length(offset);
        float alpha;
        if(solar > 0.5) {
          alpha = 0.47 * exp(-2.1 * max(0.0, radius - 1.0)) * (1.0 - smoothstep(1.4, 3.5, radius));
        } else {
          float rim = smoothstep(0.96, 1.015, radius) * (1.0 - smoothstep(1.015, 1.16, radius));
          float shellDepth = sqrt(max(0.0, 1.16 * 1.16 - radius * radius));
          float surfaceDepth = sqrt(max(0.0, 1.0 - radius * radius));
          float frontDepth = radius < 1.0 ? surfaceDepth : -shellDepth;
          float light = 0.0;
          for(int i = 0; i < 5; ++i) {
            float depth = mix(frontDepth, shellDepth, (float(i) + 0.5) / 5.0);
            vec3 samplePosition = vec3(offset, depth);
            float towardSun = dot(samplePosition, lightDirection);
            float closestSquared = dot(samplePosition, samplePosition) - min(0.0, towardSun) * min(0.0, towardSun);
            float sunlight = towardSun >= 0.0 ? 1.0 : smoothstep(1.0, 1.035, closestSquared);
            float density = exp(-24.0 * max(0.0, length(samplePosition) - 1.0));
            light += sunlight * density;
          }
          alpha = rim * light * (shellDepth - frontDepth) * 0.10;
        }
        fragmentColor = vec4(tint, alpha);
      }
    
#endif
