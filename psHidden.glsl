vec4 shaderMain(PixelShaderInput inPS)
{
	vec4 vDiffuse = texture(texDiffuse, inPS.world.uv );
	
	float fLighting = saturate( dot( normalize(vec3(-.5, -1.0, 0.0)), inPS.world.normal ) );
	fLighting = max( fLighting, .1 );
	
	return vDiffuse * fLighting;
}

void main() {
	PixelShaderInput inPS;
	inPS.position = gl_FragCoord;
	inPS.world = VertexShaderInput(worldPosition, worldNormal, worldUV);
	fragmentColor = shaderMain(inPS);
}
