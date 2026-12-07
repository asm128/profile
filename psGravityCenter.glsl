#if defined(LLC_WEB_PRESENTATION)
uniform int WebSurfaceKind;
#endif
vec4			shaderMain(PixelShaderInput inPS) {
	vec2				scaledUV				= vec2(inPS.world.uv.x * NodeSize.x, inPS.world.uv.y * NodeSize.z);
	float			margin2					= .00025;
	bool			markCenter				= 
		 ( (inPS.world.uv.x > 0.0 && inPS.world.uv.x < margin2) 
		|| (inPS.world.uv.x > .25 - margin2 && inPS.world.uv.x < .25 + margin2)
		|| (inPS.world.uv.x > .50 - margin2 && inPS.world.uv.x < .50 + margin2)
		|| (inPS.world.uv.x > .75 - margin2 && inPS.world.uv.x < .75 + margin2)
		|| (inPS.world.uv.x > 1.0 - margin2 && inPS.world.uv.x < 1.0)
		);
	float				diffuseFactor			= max(0.0, sin(distance(inPS.world.position.xz, vec2(0.0, 0.0)) * 1200.0 + CameraFront.w * 10.0)); 
	diffuseFactor	*= max(0.0, sin(distance(inPS.world.position.xy, vec2(0.0, 0.0)) * 1200.0 + CameraFront.w * 10.0)); 
	//float				randFactor				= max(0.0, sin(rand(inPS.world.uv + CameraFront.w) + CameraFront.w * 20.0)); 
	float				randFactor				= max(0.0, sin((distance(inPS.world.position, NodeSize.xyz * .5) - CameraFront.w * (.005 / NodeSize.z)) * 3.14159 * 100.0));
	vec4				materialColor			= Diffuse * 2.0;
	materialColor	= markCenter
		? saturate(vec4(materialColor.r + max(0.0, Diffuse.b * diffuseFactor * 2.0) + max(0.0, Diffuse.g * randFactor), materialColor.g + max(0.0, Diffuse.r * diffuseFactor * 2.0) + max(0.0, Diffuse.b * randFactor), materialColor.b + max(0.0, Diffuse.g * diffuseFactor * 2.0) + max(0.0, Diffuse.r * randFactor), max(Diffuse.a * diffuseFactor * 4.0, .25)))
		: saturate(vec4(materialColor.rgb, Diffuse.a * diffuseFactor * (1.0 - abs(inPS.world.uv.y - .5) * 2.0)))
		;
	materialColor	+= materialColor * randFactor;
	return vec4(saturate(materialColor).xyz, materialColor.a);
}

void main() {
#if defined(LLC_WEB_PRESENTATION)
    if(WebSurfaceKind!=31){fragmentColor=vec4(0.0);return;}
#endif
	PixelShaderInput inPS;
	inPS.position = gl_FragCoord;
	inPS.world = VertexShaderInput(worldPosition, worldNormal, worldUV);
	fragmentColor = shaderMain(inPS);
}
