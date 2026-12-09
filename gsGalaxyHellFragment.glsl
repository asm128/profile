bool gsGalaxyHellFragment(vec4 first,vec4 second,vec4 third) {
	float depth = first.z / first.w; if(depth <= 0.0 || depth >= 1.0) return true;
	depth = second.z / second.w; if(depth <= 0.0 || depth >= 1.0) return true;
	depth = third.z / third.w; if(depth <= 0.0 || depth >= 1.0) return true;
	return false;
}
