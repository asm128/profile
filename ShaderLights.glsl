struct SRenderLight { vec4 Diffuse; vec4 Ambient; vec4 Specular; vec3 Position; float Range; vec3 Direction; float SpotPower; uint Type; uvec3 Padding; };
uniform highp sampler2D EngineLights;
uniform uint EngineLightCount;
SRenderLight EngineLightAt(uint index) { int row = int(index); vec4 position = texelFetch(EngineLights,ivec2(3,row),0),direction = texelFetch(EngineLights,ivec2(4,row),0),type = texelFetch(EngineLights,ivec2(5,row),0); return SRenderLight(texelFetch(EngineLights,ivec2(0,row),0),texelFetch(EngineLights,ivec2(1,row),0),texelFetch(EngineLights,ivec2(2,row),0),position.xyz,position.w,direction.xyz,direction.w,floatBitsToUint(type.x),floatBitsToUint(type.yzw)); }
