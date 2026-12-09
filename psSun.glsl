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
#define effect 6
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
float			getSurfaceWeight		(vec2 uv) {
	return abs(rand(uv) * .75) + abs(sin(CameraFront.w) * .25);
}

vec4			getSurfaceColor			(vec2 uv) {
	float				weight					= getSurfaceWeight(uv);
	vec4				randColor				= vec4(1., .5 * weight + .5, .15 * weight, 1.);
	return randColor;
}

vec4			shaderMain(PixelShaderInput inPS) {
	vec2				relativeToCenter		= inPS.world.uv - vec2(.5, .5);
	relativeToCenter.x	*= 2.0;

	float				colorFactor				= abs(rand(inPS.world.uv * sin(CameraFront.w * 2.0))) + .5;
	vec4				sampleColor				= texture(texDiffuse, inPS.world.uv * getSurfaceWeight(inPS.world.uv));
	vec4				randColor				= getSurfaceColor(relativeToCenter);
	vec4				colorBody				= vec4(sampleColor.rgb * .25 + vec3(sampleColor.r, sampleColor.g * .25, 0.0) * abs(sin(CameraFront.w)) + randColor.rgb, Diffuse.a);
	float				randWeight				= getSurfaceWeight(relativeToCenter);
	//colorBody.r		= 1.0;
	randWeight		*= .25;
	vec4		colorMarkerX			= saturate(vec4(1.0, randWeight, randWeight, Diffuse.a));
	vec4		colorMarkerY			= saturate(vec4(randWeight, 1.0, randWeight, Diffuse.a));
	vec4		colorMarkerZ			= saturate(vec4(randWeight, randWeight, 1.0, Diffuse.a));


	float			markerRadius			= .05;
	bool			markY
		=  markerRadius >=  0.5 - relativeToCenter.y
		|| markerRadius <= -0.5 - relativeToCenter.y
		;
	bool			markX
		=  markerRadius >= distance(vec2( 0.0, 0.0), relativeToCenter)
		|| markerRadius >= distance(vec2( 1.0, 0.0), relativeToCenter)
		|| markerRadius >= distance(vec2(-1.0, 0.0), relativeToCenter)
		;
	bool			markZ
		=  markerRadius >= distance(vec2( 0.5, 0.0), relativeToCenter)
		|| markerRadius >= distance(vec2(-0.5, 0.0), relativeToCenter);
		;

	vec4		surfaceColor
		= markX	? colorMarkerX
		: markY	? colorMarkerY
		: markZ	? colorMarkerZ
		: colorBody;

	return vec4(surfaceColor.rgb * colorFactor, Diffuse.a);
}

void main() {
	PixelShaderInput inPS;
	inPS.position = gl_FragCoord;
	inPS.world = VertexShaderInput(worldPosition, worldNormal, worldUV);
	fragmentColor = shaderMain(inPS);
}

#endif
