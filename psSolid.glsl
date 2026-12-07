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
