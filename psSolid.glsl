#if defined(LLC_WEB_PRESENTATION)
precision mediump float;
uniform vec4 WebReactorLight;
uniform vec3 WebReactorAxis;
uniform int WebSurfaceKind;
uniform vec4 WebBoltState[3];
uniform float WebReactorPhase;
#define reactorPhase WebReactorPhase
#define boltState WebBoltState
#define color Diffuse
#define effect WebSurfaceKind
#define reactorAxis WebReactorAxis
#define hullToEye (CameraPositionAndAngle.xyz-worldPosition)
#define hullOffset ((WebReactorLight.xyz-worldPosition)*WebReactorLight.w)
#define viewNormal worldNormal
#define sunDirection normalize(LightPosition.xyz-worldPosition)
      float boltNoise(float key) {
        return fract(103.17 * sin(key));
      }

      float boltPath(float t, float seed) {
        float knot = t * (5.0 + floor(8.0 * boltNoise(seed + 1.9)));
        float k = 2.39 * floor(knot) + seed;
        return mix(boltNoise(k), boltNoise(k + 2.39), fract(knot)) * 2.0 - 1.0;
      }

      float boltFork(float t, float side, float bend, float seed) {
        float along = t - (0.23 + 0.40 * boltNoise(seed + 3.1));
        float span = 0.16 + 0.28 * boltNoise(seed + 4.9);
        float slope = (0.45 + 0.55 * boltNoise(seed + 8.6)) * sign(boltNoise(seed + 5.2) - 0.5);
        float fork = abs(side - bend - along * slope);
        float extent = smoothstep(0.0, 0.035, along) * (1.0 - smoothstep(0.55 * span, span, along));
        return extent * (1.0 - smoothstep(0.004, 0.019, fork));
      }

      vec4 shadePortal(vec2 point) {
        float r = length(point);
        float angle = dot(point, point) > 0.00001 ? atan(point.y, point.x) : 0.0;
        float spiral = 0.5 + 0.5 * sin(3.0 * angle + 14.0 * r - reactorPhase);
        float ripples = 0.5 + 0.5 * cos(32.0 * r - 2.0 * reactorPhase + 1.6 * spiral);
        float field = 0.14 + 0.25 * spiral * spiral * ripples;
        float rim = smoothstep(0.88, 0.985, r);
        float filament = 0.0, glow = 0.0;
        for(int i = 0; i < 3; ++i) {
          vec4 state = boltState[i];
          vec2 axis = vec2(cos(state.x), sin(state.x));
          float t = dot(point, axis), side = dot(point, vec2(-axis.y, axis.x));
          if(t <= 0.0) continue;
          // Taper the jagged displacement to zero where the discharge meets the rim and core.
          float blend = smoothstep(0.0, 1.0, state.w);
          float bend = 0.88 * t * (1.0 - t) * mix(boltPath(t, state.y), boltPath(t, state.z), blend);
          float gap = abs(side - bend);
          float branch = mix(boltFork(t, side, bend, state.y), boltFork(t, side, bend, state.z), blend);
          float crest = 0.5 + 0.5 * cos(12.0 * t - 6.2831853 * state.w + state.x);
          float pulse = 0.74 + 0.26 * crest * crest;
          filament = max(filament, pulse * max(1.0 - smoothstep(0.009, 0.029, gap), branch));
          glow = max(glow, pulse * (1.0 - smoothstep(0.012, 0.079, gap)));
        }
        vec3 tint = mix(vec3(0.015, 0.65, 0.88), vec3(0.87, 1.0, 1.0), filament);
        return vec4(tint, min(1.0, field + 0.38 * rim + 0.34 * glow * glow + 0.88 * filament));
      }


void main(){
if(effect==12){fragmentColor=shadePortal(worldUV*2.0-1.0);return;}
        if(effect == 11 || effect == 13) {

          float facing = clamp(dot(normalize(viewNormal), normalize(hullToEye)), 0.0, 1.0);
          float r = sqrt(max(0.0, 1.0 - facing * facing));
          if(effect == 13) {
            float haze = 1.0 - smoothstep(0.05, 1.0, r);
            fragmentColor = vec4(0.12, 0.92, 1.0, 0.64 * haze * haze);
          } else {
            float hot = 1.0 - smoothstep(0.45, 1.0, r);
            fragmentColor = vec4(mix(vec3(0.10, 0.93, 1.0), vec3(0.97, 1.0, 1.0), hot), 1.0);
          }
          return;
        }
        if(effect == 10) {
          // The reflected camera basis presents LLC's outside faces clockwise.

          vec3 n = normalize(viewNormal), eye = normalize(hullToEye);
          vec3 reflected = reflect(-eye, n);
          float incidence = max(0.0, dot(n, sunDirection));
          float sunGlint = max(0.0, dot(reflected, sunDirection));
          float value = dot(color.rgb, vec3(0.2126, 0.7152, 0.0722));
          vec3 steel = mix(vec3(0.14, 0.15, 0.16), vec3(0.32, 0.34, 0.35), value);
          float edge = pow(1.0 - clamp(dot(n, eye), 0.0, 1.0), 3.0);
          float distance2 = dot(hullOffset, hullOffset);
          vec3 toCore = hullOffset * inversesqrt(max(0.0001, distance2));
          float coreFill = max(0.0, dot(n, toCore)) / (1.0 + distance2);
          float coreGlint = max(0.0, dot(reflected, toCore));
          vec3 metal = steel * (0.29 + 0.51 * incidence) + vec3(0.20, 0.22, 0.24) * edge;
          metal += vec3(1.0) * smoothstep(0.0, 0.22, incidence) * (0.5 * pow(sunGlint, 9.0) + 2.4 * pow(sunGlint, 78.0));
          metal += vec3(0.68, 0.91, 1.0) * coreFill * (0.12 + 0.65 * pow(coreGlint, 6.0) + 4.0 * pow(coreGlint, 36.0));
          // Where the reflection ray crosses the actual ring, give the rim a polished highlight.
          float slope = dot(reflected, reactorAxis);
          if(distance2 > 0.0 && abs(slope) > 0.001) {
            float t = dot(hullOffset, reactorAxis) / slope;
            if(t > 0.0) {
              float r = length(reflected * t - hullOffset);
              float rim = 1.0 - smoothstep(0.025, 0.14, abs(r - 1.0));
              metal += vec3(0.55, 0.84, 0.94) * rim / (1.0 + 0.3 * t * t);
            }
          }
          fragmentColor = vec4(metal, color.a);
          return;
        }

}
#else
vec4 shaderMain(PixelShaderInput inPS) {
	vec4 vDiffuse = texture(texDiffuse, inPS.world.uv );
	
	float fLighting = saturate(dot(normalize(LightDirectionAndSpotPower.xyz), normalize(inPS.world.normal)));
	fLighting = min( max( fLighting, .1 ), 0.5);
	return vec4((vDiffuse * fLighting).rgb, Diffuse.a * vDiffuse.a);
}

void main() {
	PixelShaderInput inPS;
	inPS.position = gl_FragCoord;
	inPS.world = VertexShaderInput(worldPosition, worldNormal, worldUV);
	fragmentColor = shaderMain(inPS);
}

#endif
