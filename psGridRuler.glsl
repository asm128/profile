vec4					shaderMain(PixelShaderInput inPS) {
	vec2						scaledUV				= vec2(inPS.world.uv.x * NodeSize.x, inPS.world.uv.y * NodeSize.z);
	
	if( .05 >= distance(scaledUV, vec2(0.0, 0.0))
	 || .05 >= distance(scaledUV, vec2(NodeSize.x, 0.0))
	 || .05 >= distance(scaledUV, vec2(0.0, NodeSize.z))
	 || .05 >= distance(scaledUV, vec2(NodeSize.x, NodeSize.z))
	 || .05 >= distance(scaledUV, vec2(NodeSize.x * .5, NodeSize.z))
	 || .05 >= distance(scaledUV, vec2(NodeSize.x * .5, 0.0))
	 || .05 >= distance(scaledUV, vec2(NodeSize.x, NodeSize.z * .5))
	 || .05 >= distance(scaledUV, vec2(0.0, NodeSize.z * .5))
	) {
		discard;
		return vec4(0.0,0.0,0.0,0.0);
	}
	else {
		vec3						lightVecW				= normalize(LightPosition.xyz - inPS.world.position);
		float						diffuseFactor			= max(dot(lightVecW, normalize(inPS.world.normal)), 0.0);
		vec4						materialColor			= 
			 ( (scaledUV.x > NodeSize.x * .5 - .005 && scaledUV.x < NodeSize.x * .5 + .005) 
			|| (scaledUV.y > NodeSize.z * .5 - .005 && scaledUV.y < NodeSize.z * .5 + .005)
			)	? vec4(GPK_WHITE.xyz, Diffuse.a)
				: Diffuse
				;

		vec4						diffuse					= (diffuseFactor != 0.0) ? vec4((materialColor * diffuseFactor).rgb * max(.65, rand(inPS.world.uv)), materialColor.a) : vec4(0.0, 0.0, 0.0, materialColor.a);

		return vec4(saturate(diffuse).xyz, diffuse.a);
	}
}

void main() {
	PixelShaderInput inPS;
	inPS.position = gl_FragCoord;
	inPS.world = VertexShaderInput(worldPosition, worldNormal, worldUV);
	fragmentColor = shaderMain(inPS);
}
