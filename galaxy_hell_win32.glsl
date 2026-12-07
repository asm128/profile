precision highp float;
#ifdef GALAXY_HELL_LABEL_VERTEX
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
