layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in vec2 uv;
out vec4 galaxyWorldPosition;
out vec3 galaxyUV;
flat out vec3 galaxyNormal;
void main() {
	vec4 outputPosition = vec4(position,1.0) * MVP;
	outputPosition.xy += vec2(.5 / Screen[0][0],.5 / Screen[1][1]) * outputPosition.w;
	galaxyWorldPosition = vec4((vec4(position,1.0) * Model).xyz * outputPosition.w,outputPosition.w);
	galaxyNormal = normalize((vec4(normal,0.0) * Model).xyz);
	galaxyUV = vec3(uv * outputPosition.w,outputPosition.w);
	gl_Position = vec4(outputPosition.xy,2.0 * outputPosition.z - outputPosition.w,outputPosition.w);
}
