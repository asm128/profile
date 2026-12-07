(function(llc){"use strict";
// llc_bit.h scalar operations used by native control state.
llc.bit_all=(state,bits)=>(state&bits)===bits;
llc.bit_clear=(state,bits)=>(state&bits)?state&~bits:state;
llc.bit_set=function(state,bits,value=true){return value?((state&bits)!==bits?state|bits:state):llc.bit_clear(state,bits);};
llc.bit_test=(state,bits)=>llc.bit_all(state,bits)?state:0;
llc.bit_set_masked=function(state,mask,bits,value){const masked=mask&bits;return masked?llc.bit_set(state,masked,value):state;};
llc.bit_test_masked=function(state,mask,bits){const masked=mask&bits;return masked?llc.bit_test(state,masked):0;};
})(globalThis.llc||(globalThis.llc={}));
