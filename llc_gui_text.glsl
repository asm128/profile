#if defined(LLC_GUI_TEXT_VERTEX)

      layout(location=0) in vec2 corner;
      uniform vec4 rectangle;
      uniform vec2 viewport;
      uniform float clipDepth;
      out vec2 panelUV;
      void main() {
        vec2 pixel = rectangle.xy + corner * rectangle.zw;
        gl_Position = vec4(2.0 * pixel.x / viewport.x - 1.0,
          1.0 - 2.0 * pixel.y / viewport.y, clipDepth, 1.0);
        panelUV = corner;
      }
    
#else

      precision mediump float;
      uniform sampler2D panelTexture;
      uniform float opacity;
      in vec2 panelUV;
out vec4 fragmentColor;
      void main() {
        vec4 sampleColor = texture(panelTexture, panelUV);
        if(sampleColor.a <= 0.0) discard;
        fragmentColor = vec4(sampleColor.rgb, sampleColor.a * opacity);
      }
    
#endif
