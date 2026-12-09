#if defined(LLC_WEB_PRESENTATION)
precision mediump float;
#define uv worldUV
#define albedo texDiffuse
#define secondary texAuxiliary
#define textured true
#define color Diffuse
#define viewNormal worldNormal
#define sunDirection normalize(LightPosition.xyz - (vec4(0.0,0.0,0.0,1.0) * Model).xyz)
const float sunlightIntensity = 2.0;
#define effect 4
#define secondaryReady false
      vec3 preserveHighlightColor(vec3 lit) {
        return lit / max(1.0, max(lit.r, max(lit.g, lit.b)));
      }


void main() {
          vec3 day = textured ? texture(albedo, uv).rgb : color.rgb;
          if(effect == 6) {
            fragmentColor = vec4(day, 1.0);
            return;
          }
          float incidence = dot(normalize(viewNormal), sunDirection);
          vec3 litDay = preserveHighlightColor(day * max(0.025, sunlightIntensity * incidence));
          vec3 extra = texture(secondary, uv).rgb;
          if(effect == 5) {
            float opacity = textured && secondaryReady ? 1.0 - extra.r : 0.0;
            fragmentColor = vec4(litDay, opacity);
          }
          else {
            float night = 1.0 - smoothstep(-0.1, 0.05, incidence);
            fragmentColor = vec4(litDay + (secondaryReady ? extra * night : vec3(0.0)), 1.0);
          }

}
#else
vec4			shaderMain(PixelShaderInput inPS) {
	vec2				relativeToCenter		= inPS.world.uv - vec2(.5, .5);
	relativeToCenter.x	*= 2.0;
	vec4				sampleColor				= texture(texDiffuse, inPS.world.uv);
	vec4				materialColor			= sampleColor;
	bool				shade					= false;
	float				ambientFactor			= LIGHT_FACTOR_AMBIENT;
	vec3		lightVecW				= normalize(LightPosition.xyz - inPS.world.position);
	vec3		normal					= normalize(inPS.world.normal);
	float			diffuseFactor			= dot(normal, lightVecW);
	if(distance(vec2(0.0, 0.0), relativeToCenter) >= .175) {
		//bool			equator					= (relativeToCenter.y < .20) && (relativeToCenter.y > -.20);
		//materialColor	= equator ? materialColor : saturate(materialColor + materialColor * abs(relativeToCenter.y));
		shade			= true;
		ambientFactor	= .35;
	}
	else {
		vec2		fetchCoord					=
			vec2( relativeToCenter.x * 2. + .5
			, relativeToCenter.y * 2. + .5
			);
		vec4				surfacecolor				= texture(texDiffuse, fetchCoord);

		if((surfacecolor.r + surfacecolor.g + surfacecolor.b) != 0.0) {
			//materialColor	+= materialColor * abs(relativeToCenter.y);
			shade = (uint(rand(inPS.world.uv * diffuseFactor) * 10.0) % 2u) != 0u;
			ambientFactor	= .35;
		}
		else {
			materialColor	= GPK_BLACK;
			shade			= true;
		}
	}
	if(shade) {
		if(diffuseFactor < 0.0) {
			ambientFactor	+= rand(inPS.world.uv * diffuseFactor) * diffuseFactor * -.25;
			materialColor	= vec4(saturate(materialColor * ambientFactor).xyz, 1.0);
		}
		else {
			vec4		specular					= lightCalcSpecular(GPK_WHITE, GPK_WHITE, CameraPositionAndAngle.xyz, LIGHT_FACTOR_SPECULAR_POWER, inPS.world.position, normal, lightVecW);
			vec4		diffuse						= materialColor * max(0.0, diffuseFactor);
			vec4		ambient						= materialColor * ambientFactor;
			materialColor	= vec4(saturate(ambient + diffuse + specular).xyz, 1.0);
		}
	}
	return vec4(materialColor.rgb, Diffuse.a);
}

void main() {
	PixelShaderInput inPS;
	inPS.position = gl_FragCoord;
	inPS.world = VertexShaderInput(worldPosition, worldNormal, worldUV);
	fragmentColor = shaderMain(inPS);
}

#endif
