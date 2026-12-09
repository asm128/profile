vec4			shaderMain(PixelShaderInput inPS) {
	vec4				sampleColor				= texture(texDiffuse, inPS.world.uv);
	vec4				materialColor			= sampleColor;
	vec3				cubicColor				= materialColor.rgb * materialColor.rgb * materialColor.rgb * materialColor.rgb;

	float				randWeight				= .5 + .5 * rand(inPS.world.uv);
	float				randWaveR				= .5 + .5 * rand(inPS.world.uv * sin(CameraFront.w));
	float				randWaveG				= .5 + .5 * rand(inPS.world.uv * sin(CameraFront.w) * 2.0);
	float				randWaveB				= .5 + .5 * rand(inPS.world.uv * sin(CameraFront.w) * 3.0);
	vec4				randWaveColor			=
		vec4( max(0.0, randWaveR * .95)
		, max(0.0, randWaveG * .50)
		, max(0.0, randWaveB * .125)
		, 1.0
		);
	float				colorFactor				= abs(randWaveR - randWeight);
	if(colorFactor > .2)
		discard;

	vec2				scaledUV				= vec2(inPS.world.uv.x * NodeSize.x, inPS.world.uv.y * NodeSize.z);
	float				randFactor				= .5 * .5 + wave2(scaledUV, NodeSize.xyz, 1.0, 100.0); //

	vec4				finalColor				= vec4(cubicColor * cubicColor * randWaveColor.rgb * randFactor * 4.0 + cubicColor.rgb * colorFactor, Diffuse.a);
	return finalColor;
}

void main() {
	PixelShaderInput inPS;
	inPS.position = gl_FragCoord;
	inPS.world = VertexShaderInput(worldPosition, worldNormal, worldUV);
	fragmentColor = shaderMain(inPS);
}
