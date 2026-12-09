#if defined(LLC_PLANETARY_SKY_VERTEX)
precision highp float;

      layout(location=0) in vec4 star;
      uniform mat4 skyView, skyProjection;
      uniform highp float skyTime;
      out mediump vec4 skyColor;
      out mediump float cloudTile;

      void main() {
        gl_Position = skyProjection * vec4(mat3(skyView) * star.xyz, 1.0);
        gl_Position.z = gl_Position.w;
        bool cloud = star.w < 0.0;
        float style = abs(star.w);
        cloudTile = cloud ? floor(style) - 1.0 : -1.0;
        float tint = cloud ? mod(cloudTile, 3.0) + 1.0 : mod(floor(style), 4.0);
        float seed = fract(style);
        vec3 hue = tint < 1.0 ? vec3(0.86, 0.92, 1.0)
          : tint < 2.0 ? vec3(1.0, 0.61, 0.36)
          : tint < 3.0 ? vec3(0.49, 0.71, 1.0)
          : vec3(0.76, 0.79, 0.83);
        float shine = seed < 0.72 ? 0.66 : 0.64 + 0.33 * sin(skyTime * (1.1 + seed) + seed * 67.0);
        skyColor = vec4(hue, cloud ? mix(0.25, 0.40, seed) : shine);
        gl_PointSize = cloud ? mix(145.0, 245.0, seed) : ((seed < 0.85 ? 1.0 : 2.0) + float(style >= 4.0));
      }
    
#elif defined(LLC_PLANETARY_SKY_FRAGMENT)

      precision mediump float;
      uniform sampler2D cloudMap;
      uniform highp float skyTime;
      uniform vec2 skyNoiseStrength;
      in mediump vec4 skyColor;
      in mediump float cloudTile;

      out vec4 fragmentColor;
      void main() {
        float opacity = skyColor.a;
        if(cloudTile >= 0.0) {
          vec2 tile = vec2(mod(cloudTile, 3.0), floor(cloudTile / 3.0));
          vec2 uv = (tile + mix(vec2(0.5 / 24.0), vec2(23.5 / 24.0), gl_PointCoord)) / vec2(3.0, 2.0);
          float smoothNoise = texture(cloudMap, uv).r;
          float randWeight = .5 + .5 * rand(gl_PointCoord);
          float randWave = .5 + .5 * rand(gl_PointCoord * sin(skyTime));
          float radioNoise = 1.0 - step(.2, abs(randWave - randWeight));
          opacity *= smoothNoise * (skyNoiseStrength.x + skyNoiseStrength.y * radioNoise);
        }
        fragmentColor = vec4(skyColor.rgb, opacity);
      }
    
#else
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

#endif
