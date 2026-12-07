layout(std140) uniform SRenderNodeConstants {
	vec4 Diffuse;
	vec4 Ambient;
	vec4 Specular;
	vec4 EmissionaAndSpecularPower;
	mat4 MVP;
	mat4 Model;
	mat4 ModelInverse;
	mat4 ModelInverseTranspose;
	vec4 NodeSize;
};
layout(std140) uniform SEngineSceneConstants {
	mat4 View;
	mat4 Perspective;
	mat4 Screen;
	mat4 VP;
	mat4 VPS;
	vec4 CameraPositionAndAngle;
	vec4 CameraFront;
	vec4 LightDirectionAndSpotPower;
	vec4 LightPosition;
};
struct VertexShaderInput { vec3 position; vec3 normal; vec2 uv; };
struct PixelShaderInput { vec4 position; VertexShaderInput world; };
