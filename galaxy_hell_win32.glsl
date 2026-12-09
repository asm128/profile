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
uniform float LabelDepth;
uniform highp int LabelGaugeMode;
uniform vec3 LabelGaugeRect;
out vec2 GaugePixel;
void main() {
	GaugePixel=vec2(float(gl_VertexID&1),float(gl_VertexID>>1))*vec2(145.0,48.0);
	vec2 pixel = (LabelGaugeMode!=0?LabelGaugeRect.xy+GaugePixel*LabelGaugeRect.z:LabelPosition+vec2(.5)) / LabelTargetMetrics;
	gl_Position = vec4(pixel.x*2.0-1.0,1.0-pixel.y*2.0,LabelDepth,1.0);
	gl_PointSize = 1.0;
}
#else
uniform vec4 LabelColor;
uniform highp int LabelGaugeMode;
uniform vec3 LabelGaugeRatios;
in vec2 GaugePixel;
layout(location=0) out vec4 Color;
void main() {
 if(LabelGaugeMode==0){Color=LabelColor;return;}
 // galaxy_hell_gui.cpp: 48px life dial (32 steps, 12px width), 96x16 weapon bars.
 if(GaugePixel.x<48.0){
  if(LabelGaugeRatios.x<=0.0)discard;
  vec2 delta=GaugePixel-vec2(24.0);float radius=length(delta);
  if(radius<12.0||radius>24.0)discard;
  float stepIndex=floor(mod(atan(delta.x,-delta.y)+6.28318530718,6.28318530718)*32.0/6.28318530718);
  float value=floor(LabelGaugeRatios.x*32.0),factor=value/32.0;
  vec3 life=factor<.5?mix(vec3(1,0,0),vec3(1,1,0),min(1.0,stepIndex*2.25/32.0)):mix(vec3(1,1,0),vec3(.5,1,.5),(factor-.5)*2.0);
  Color=vec4(stepIndex>=value?vec3(.2,.1115,.25):life,1.0-abs(radius-18.0)/6.0);return;
 }
 float x=GaugePixel.x-49.0;bool heat=GaugePixel.y>=24.0;float y=GaugePixel.y-(heat?25.0:7.0);
 if(x<0.0||x>=96.0||y<0.0||y>=16.0)discard;
 float ratio=heat?LabelGaugeRatios.y:LabelGaugeRatios.z;
 if(ratio<=0.0||x>95.0*ratio)discard;
 vec3 color=heat?mix(vec3(0,.25,1),vec3(1,.3235,0),ratio):mix(vec3(.25),vec3(1,1,0),ratio);
 Color=vec4(mix(color,vec3(.125),abs(y/16.0-.5)*2.0),1.0);
}
#endif
