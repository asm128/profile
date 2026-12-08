precision highp float;
#if defined(GALAXY_HELL_DEBRIS_VERTEX)
layout(location=0) in vec4 DebrisPositionBrightness;
layout(location=1) in vec4 DebrisTint;
uniform mat4 DebrisProjection;
uniform float DebrisPixels;
out vec4 SparkColor;
void main() {
    vec4 clip=DebrisProjection*vec4(DebrisPositionBrightness.xyz,1.0);
    SparkColor=vec4(DebrisTint.rgb*DebrisPositionBrightness.w,1.0);
    if(clip.w<=0.0||clip.z<0.0||clip.z>clip.w){gl_Position=vec4(2,2,2,1);gl_PointSize=1.0;SparkColor.a=0.0;return;}
    float size=DebrisPixels/max(1e-8,clip.w);
    gl_PointSize=clamp(size*(0.08+0.12*DebrisTint.g),1.0,6.0);
    SparkColor.a=min(1.0,size*0.8);
    gl_Position=vec4(clip.xy,2.0*clip.z-clip.w,clip.w);
}
#elif defined(GALAXY_HELL_DEBRIS_PIXEL)
in vec4 SparkColor;
layout(location=0) out vec4 Color;
void main() {
    float r=length(2.0*gl_PointCoord-1.0);
    if(r>=1.0)discard;
    Color=vec4(SparkColor.rgb,SparkColor.a*(1.0-smoothstep(0.3,1.0,r)));
}
#elif defined(GALAXY_HELL_LABEL_VERTEX)
layout(location=0) in vec2 LabelPosition;
uniform vec2 LabelTargetMetrics;
void main() {
	vec2 pixel = (LabelPosition + vec2(.5)) / LabelTargetMetrics;
	gl_Position = vec4(pixel.x*2.0-1.0,1.0-pixel.y*2.0,0.0,1.0);
	gl_PointSize = 1.0;
}
#else
uniform vec4 LabelColor;
layout(location=0) out vec4 Color;
void main() { Color = LabelColor; }
#endif
