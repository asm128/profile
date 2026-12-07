layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in vec2 uv;
out vec3 worldPosition;
out vec3 worldNormal;
out vec2 worldUV;
void main() {
	vec4 outputPosition = vec4(position, 1.0) * MVP;
	worldPosition = (vec4(position, 1.0) * Model).xyz;
	worldNormal = (vec4(normal, 0.0) * ModelInverseTranspose).xyz;
	worldUV = uv;
	gl_Position = vec4(outputPosition.xy, 2.0 * outputPosition.z - outputPosition.w, outputPosition.w);
}
