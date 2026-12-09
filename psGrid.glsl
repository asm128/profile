vec4			shaderMain(PixelShaderInput inPS) {
	vec3				lightVecW				= normalize(LightPosition.xyz - inPS.world.position);
	float				diffuseFactor			= max(dot(lightVecW, normalize(inPS.world.normal)), 0.0);
	vec4				materialColor			
		= (inPS.world.uv.x > .2485 && inPS.world.uv.x < .2515) ? vec4(GPK_WHITE.xyz, Diffuse.a)
		: Diffuse
		;

	vec4				diffuse					= (diffuseFactor != 0.0) ? vec4((materialColor * diffuseFactor).rgb * max(.65, rand(inPS.world.uv)), materialColor.a) : vec4(0.0, 0.0, 0.0, materialColor.a);
	vec2				scaledUV				= vec2(inPS.world.uv.x * 2.0, inPS.world.uv.y);
	if( distance(scaledUV, vec2(0.0, 0.0)) < .05
	 || distance(scaledUV, vec2(1.0, 1.0)) < .05
	 || distance(scaledUV, vec2(1.0, 0.0)) < .05
	 || distance(scaledUV, vec2(2.0, 1.0)) < .05
	 || distance(scaledUV, vec2(2.0, 0.0)) < .05
	 || distance(scaledUV, vec2(0.0, 1.0)) < .05
	) {
		discard;
		return vec4(0.0,0.0,0.0,0.0);
	}
	else {
		return vec4(saturate(diffuse).xyz, diffuse.a);
	}
}

void main() {
	PixelShaderInput inPS;
	inPS.position = gl_FragCoord;
	inPS.world = VertexShaderInput(worldPosition, worldNormal, worldUV);
	fragmentColor = shaderMain(inPS);
}
