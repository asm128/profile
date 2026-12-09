#if !defined(LLC_PLANETARY_SKY_FRAGMENT)
#define saturate(value) clamp(value, 0.0, 1.0)
in vec3 worldPosition;
in vec3 worldNormal;
in vec2 worldUV;
layout(location=0) out vec4 fragmentColor;
uniform sampler2D texDiffuse;
uniform sampler2D texAuxiliary;


const float		LIGHT_FACTOR_AMBIENT			= .025;
const float		LIGHT_FACTOR_SPECULAR_POWER		= 30.0;

vec4					lightCalcDiffuse				(vec4 diffuseMaterial, vec3 normalW, vec3 lightVecW) {
	float						lightFactor						= max(dot(lightVecW, normalW), 0.0);
	return (lightFactor != 0.0) ? vec4((diffuseMaterial * float(lightFactor)).rgb, diffuseMaterial.a) : vec4(0.0, 0.0, 0.0, diffuseMaterial.a);
}

vec4					lightCalcAmbient				(vec4 ambientMaterial, vec4 ambientLight) {
	return vec4((ambientMaterial * ambientLight).rgb, ambientMaterial.a);
}

float					lightCalcAttenuation			(vec3 attenuation012, vec3 lightPosW, vec3 posW) {
	float						d								= distance(lightPosW, posW);
	return attenuation012.x + attenuation012.y * d + attenuation012.z * d * d; // attenuation
}

vec4					lightCalcSpecular				(vec4 specularMaterial, vec4 specularLight, vec3 eyePosW, float specularPower, vec3 posW, vec3 normalW, vec3 lightVecW) {
	vec3				pointToEye						= normalize(eyePosW - posW);
	vec3				reflected						= reflect(-lightVecW, normalW);
	float					reflectedFactor					= max(dot(reflected, pointToEye), 0.0);
	if(0.0 >= reflectedFactor) 
		return vec4(0.0, 0.0, 0.0, specularMaterial.a);
	else {
		float					factor							= pow(reflectedFactor, specularPower);
		return specularMaterial * specularLight * factor;
	}
}

#endif
float					rand							(vec2 uv) {
	return fract(sin(dot(uv,vec2(12.9898,78.233)))*43758.5453123);
}

#if !defined(LLC_PLANETARY_SKY_FRAGMENT)
float					wave3							(vec3 position, vec3 center, float distanceScale, float timeScale) {
	return max(0.0, sin(distance(position, center) * distanceScale + CameraFront.w * timeScale));
}

float					wave2							(vec2 position, vec3 center, float distanceScale, float timeScale) {
	return max(0.0, sin((distance(position, center.xz * .5) * distanceScale - CameraFront.w * (.005 / center.z)) * 3.14159 * timeScale));
}
#endif
