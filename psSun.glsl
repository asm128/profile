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
