#if defined(LLC_WEB_PRESENTATION)
void main(){fragmentColor=vec4(0.0);}
#else
vec4			shaderMain(PixelShaderInput inPS) {
	float			margin2					= .00025;
	bool			markCenter				=
		 ( (inPS.world.uv.x > 0.0 && inPS.world.uv.x < margin2)
		|| (inPS.world.uv.x > .25 - margin2 && inPS.world.uv.x < .25 + margin2)
		|| (inPS.world.uv.x > .50 - margin2 && inPS.world.uv.x < .50 + margin2)
		|| (inPS.world.uv.x > .75 - margin2 && inPS.world.uv.x < .75 + margin2)
		|| (inPS.world.uv.x > 1.0 - margin2 && inPS.world.uv.x < 1.0)
		);
	float				diffuseFactor			= wave3(inPS.world.position.xyz, vec3(0.0, 0.0, 0.0), 1200.0, 10.0);
	vec2				scaledUV				= vec2(inPS.world.uv.x * NodeSize.x, inPS.world.uv.y * NodeSize.z);
	float				randFactor				= wave2(scaledUV, NodeSize.xyz, 1.0, 100.0); //
	vec4				materialColor			= Diffuse * 2.0;
	materialColor	= markCenter
		? saturate(vec4(materialColor.r + max(0.0, Diffuse.b * diffuseFactor * 2.0) + max(0.0, Diffuse.g * randFactor), materialColor.g + max(0.0, Diffuse.r * diffuseFactor * 2.0) + max(0.0, Diffuse.b * randFactor), materialColor.b + max(0.0, Diffuse.g * diffuseFactor * 2.0) + max(0.0, Diffuse.r * randFactor), max(Diffuse.a * diffuseFactor * 4.0, .25)))
		: saturate(vec4(materialColor.rgb, Diffuse.a * diffuseFactor * (1.0 - abs(inPS.world.uv.y - .5) * 2.0)))
		;
	materialColor	+= materialColor * randFactor;
	return vec4(saturate(materialColor).xyz, materialColor.a);
}

void main() {
	PixelShaderInput inPS;
	inPS.position = gl_FragCoord;
	inPS.world = VertexShaderInput(worldPosition, worldNormal, worldUV);
	fragmentColor = shaderMain(inPS);
}

#endif
