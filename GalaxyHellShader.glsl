struct GalaxyHellPixel { vec4 Position; vec3 WorldPosition; vec2 UV; vec3 Normal; };
#if !defined(LLC_WEB_ENGINE_SCENE)
in vec4 galaxyWorldPosition;
in vec3 galaxyUV;
flat in vec3 galaxyNormal;
flat in int galaxyFragmentClipped;
#endif
