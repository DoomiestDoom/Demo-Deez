import{c as Wa,N as Ct,S as Xa,C as $e,F as pa,M as Xt,V as Ue,R as Ya,a as pt,w as un,W as Yt,b as it,L as jt,H as Sn,U as Ot,D as At,B as vt,d as en,t as Ka,e as qa,f as Mn,p as Za,g as $a,E as ja,h as qe,P as pn,A as Qa,i as bn,j as Rt,k as gn,l as $n,m as tn,n as nn,o as ha,q as Ja,r as Gt,s as vn,u as er,v as tr,x as $t,O as nr,y as ir,z as ar,G as rr,I as or,J as sr,K as lr,Q as cr,T as fr,X as dr,Y as ur,Z as pr,_ as hr,$ as _r,a0 as mr,a1 as gr,a2 as vr,a3 as Er,a4 as Cn,a5 as Vt,a6 as sn,a7 as Sr,a8 as Jt,a9 as Mr,aa as Tr,ab as xr,ac as Ar,ad as _a,ae as Rr,af as br,ag as Cr,ah as ma,ai as Be,aj as Pr,ak as Dr,al as Lr,am as Ft,an as ga,ao as hn,ap as bt,aq as va,ar as Nt,as as xt,at as En,au as Ea,av as Sa,aw as Ma,ax as Ta,ay as Ur,az as wr,aA as yr,aB as xa,aC as It,aD as Ir,aE as Nr,aF as Or,aG as Aa,aH as Fr,aI as Ra,aJ as ba,aK as Pn,aL as Dn,aM as Ln,aN as Un,aO as Ke,aP as oi,aQ as si,aR as li,aS as ci,aT as fi,aU as di,aV as ui,aW as pi,aX as hi,aY as _i,aZ as mi,a_ as gi,a$ as vi,b0 as Ei,b1 as Si,b2 as Mi,b3 as Ti,b4 as xi,b5 as Ai,b6 as Ri,b7 as bi,b8 as wn,b9 as Ci,ba as Pi,bb as Br,bc as Di,bd as Li,be as Ui,bf as Gn,bg as Vn,bh as kn,bi as zn,bj as Wn,bk as Xn,bl as Yn,bm as Hr,bn as wi,bo as Gr,bp as _n,bq as Vr,br as yi,bs as Ii,bt as Ni,bu as Kn,bv as qn,bw as kr,bx as Ca,by as zr,bz as Tn,bA as Wr,bB as Xr,bC as Pa,bD as Da,bE as Oi,bF as La,bG as Fi,bH as Ua,bI as an,bJ as Kt,bK as Yr,bL as Kr,bM as qr,bN as Zr,bO as $r,bP as Bi,bQ as ut,bR as jr,bS as Qr,bT as Jr,bU as eo,bV as to,bW as no,bX as io,bY as ao,bZ as ro,b_ as oo,b$ as so,c0 as lo,c1 as co,c2 as fo,c3 as uo,c4 as po,c5 as ho,c6 as _o,c7 as Wt,c8 as kt,c9 as Hi,ca as Gi,cb as mo,cc as go}from"./three-core-qQBGkQFm.js";/**
 * @license
 * Copyright 2010-2025 Three.js Authors
 * SPDX-License-Identifier: MIT
 */function wa(){let e=null,n=!1,t=null,i=null;function s(r,h){t(r,h),i=e.requestAnimationFrame(s)}return{start:function(){n!==!0&&t!==null&&(i=e.requestAnimationFrame(s),n=!0)},stop:function(){e.cancelAnimationFrame(i),n=!1},setAnimationLoop:function(r){t=r},setContext:function(r){e=r}}}function vo(e){const n=new WeakMap;function t(d,b){const S=d.array,U=d.usage,T=S.byteLength,v=e.createBuffer();e.bindBuffer(b,v),e.bufferData(b,S,U),d.onUploadCallback();let A;if(S instanceof Float32Array)A=e.FLOAT;else if(S instanceof Uint16Array)d.isFloat16BufferAttribute?A=e.HALF_FLOAT:A=e.UNSIGNED_SHORT;else if(S instanceof Int16Array)A=e.SHORT;else if(S instanceof Uint32Array)A=e.UNSIGNED_INT;else if(S instanceof Int32Array)A=e.INT;else if(S instanceof Int8Array)A=e.BYTE;else if(S instanceof Uint8Array)A=e.UNSIGNED_BYTE;else if(S instanceof Uint8ClampedArray)A=e.UNSIGNED_BYTE;else throw new Error("THREE.WebGLAttributes: Unsupported buffer data format: "+S);return{buffer:v,type:A,bytesPerElement:S.BYTES_PER_ELEMENT,version:d.version,size:T}}function i(d,b,S){const U=b.array,T=b.updateRanges;if(e.bindBuffer(S,d),T.length===0)e.bufferSubData(S,0,U);else{T.sort((A,O)=>A.start-O.start);let v=0;for(let A=1;A<T.length;A++){const O=T[v],D=T[A];D.start<=O.start+O.count+1?O.count=Math.max(O.count,D.start+D.count-O.start):(++v,T[v]=D)}T.length=v+1;for(let A=0,O=T.length;A<O;A++){const D=T[A];e.bufferSubData(S,D.start*U.BYTES_PER_ELEMENT,U,D.start,D.count)}b.clearUpdateRanges()}b.onUploadCallback()}function s(d){return d.isInterleavedBufferAttribute&&(d=d.data),n.get(d)}function r(d){d.isInterleavedBufferAttribute&&(d=d.data);const b=n.get(d);b&&(e.deleteBuffer(b.buffer),n.delete(d))}function h(d,b){if(d.isInterleavedBufferAttribute&&(d=d.data),d.isGLBufferAttribute){const U=n.get(d);(!U||U.version<d.version)&&n.set(d,{buffer:d.buffer,type:d.type,bytesPerElement:d.elementSize,version:d.version});return}const S=n.get(d);if(S===void 0)n.set(d,t(d,b));else if(S.version<d.version){if(S.size!==d.array.byteLength)throw new Error("THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.");i(S.buffer,d,b),S.version=d.version}}return{get:s,remove:r,update:h}}var Eo=`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,So=`#ifdef USE_ALPHAHASH
	const float ALPHA_HASH_SCALE = 0.05;
	float hash2D( vec2 value ) {
		return fract( 1.0e4 * sin( 17.0 * value.x + 0.1 * value.y ) * ( 0.1 + abs( sin( 13.0 * value.y + value.x ) ) ) );
	}
	float hash3D( vec3 value ) {
		return hash2D( vec2( hash2D( value.xy ), value.z ) );
	}
	float getAlphaHashThreshold( vec3 position ) {
		float maxDeriv = max(
			length( dFdx( position.xyz ) ),
			length( dFdy( position.xyz ) )
		);
		float pixScale = 1.0 / ( ALPHA_HASH_SCALE * maxDeriv );
		vec2 pixScales = vec2(
			exp2( floor( log2( pixScale ) ) ),
			exp2( ceil( log2( pixScale ) ) )
		);
		vec2 alpha = vec2(
			hash3D( floor( pixScales.x * position.xyz ) ),
			hash3D( floor( pixScales.y * position.xyz ) )
		);
		float lerpFactor = fract( log2( pixScale ) );
		float x = ( 1.0 - lerpFactor ) * alpha.x + lerpFactor * alpha.y;
		float a = min( lerpFactor, 1.0 - lerpFactor );
		vec3 cases = vec3(
			x * x / ( 2.0 * a * ( 1.0 - a ) ),
			( x - 0.5 * a ) / ( 1.0 - a ),
			1.0 - ( ( 1.0 - x ) * ( 1.0 - x ) / ( 2.0 * a * ( 1.0 - a ) ) )
		);
		float threshold = ( x < ( 1.0 - a ) )
			? ( ( x < a ) ? cases.x : cases.y )
			: cases.z;
		return clamp( threshold , 1.0e-6, 1.0 );
	}
#endif`,Mo=`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,To=`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,xo=`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,Ao=`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,Ro=`#ifdef USE_AOMAP
	float ambientOcclusion = ( texture2D( aoMap, vAoMapUv ).r - 1.0 ) * aoMapIntensity + 1.0;
	reflectedLight.indirectDiffuse *= ambientOcclusion;
	#if defined( USE_CLEARCOAT ) 
		clearcoatSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_SHEEN ) 
		sheenSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_ENVMAP ) && defined( STANDARD )
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		reflectedLight.indirectSpecular *= computeSpecularOcclusion( dotNV, ambientOcclusion, material.roughness );
	#endif
#endif`,bo=`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,Co=`#ifdef USE_BATCHING
	#if ! defined( GL_ANGLE_multi_draw )
	#define gl_DrawID _gl_DrawID
	uniform int _gl_DrawID;
	#endif
	uniform highp sampler2D batchingTexture;
	uniform highp usampler2D batchingIdTexture;
	mat4 getBatchingMatrix( const in float i ) {
		int size = textureSize( batchingTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( batchingTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( batchingTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( batchingTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( batchingTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
	float getIndirectIndex( const in int i ) {
		int size = textureSize( batchingIdTexture, 0 ).x;
		int x = i % size;
		int y = i / size;
		return float( texelFetch( batchingIdTexture, ivec2( x, y ), 0 ).r );
	}
#endif
#ifdef USE_BATCHING_COLOR
	uniform sampler2D batchingColorTexture;
	vec3 getBatchingColor( const in float i ) {
		int size = textureSize( batchingColorTexture, 0 ).x;
		int j = int( i );
		int x = j % size;
		int y = j / size;
		return texelFetch( batchingColorTexture, ivec2( x, y ), 0 ).rgb;
	}
#endif`,Po=`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,Do=`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,Lo=`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,Uo=`float G_BlinnPhong_Implicit( ) {
	return 0.25;
}
float D_BlinnPhong( const in float shininess, const in float dotNH ) {
	return RECIPROCAL_PI * ( shininess * 0.5 + 1.0 ) * pow( dotNH, shininess );
}
vec3 BRDF_BlinnPhong( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 specularColor, const in float shininess ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( specularColor, 1.0, dotVH );
	float G = G_BlinnPhong_Implicit( );
	float D = D_BlinnPhong( shininess, dotNH );
	return F * ( G * D );
} // validated`,wo=`#ifdef USE_IRIDESCENCE
	const mat3 XYZ_TO_REC709 = mat3(
		 3.2404542, -0.9692660,  0.0556434,
		-1.5371385,  1.8760108, -0.2040259,
		-0.4985314,  0.0415560,  1.0572252
	);
	vec3 Fresnel0ToIor( vec3 fresnel0 ) {
		vec3 sqrtF0 = sqrt( fresnel0 );
		return ( vec3( 1.0 ) + sqrtF0 ) / ( vec3( 1.0 ) - sqrtF0 );
	}
	vec3 IorToFresnel0( vec3 transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - vec3( incidentIor ) ) / ( transmittedIor + vec3( incidentIor ) ) );
	}
	float IorToFresnel0( float transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - incidentIor ) / ( transmittedIor + incidentIor ));
	}
	vec3 evalSensitivity( float OPD, vec3 shift ) {
		float phase = 2.0 * PI * OPD * 1.0e-9;
		vec3 val = vec3( 5.4856e-13, 4.4201e-13, 5.2481e-13 );
		vec3 pos = vec3( 1.6810e+06, 1.7953e+06, 2.2084e+06 );
		vec3 var = vec3( 4.3278e+09, 9.3046e+09, 6.6121e+09 );
		vec3 xyz = val * sqrt( 2.0 * PI * var ) * cos( pos * phase + shift ) * exp( - pow2( phase ) * var );
		xyz.x += 9.7470e-14 * sqrt( 2.0 * PI * 4.5282e+09 ) * cos( 2.2399e+06 * phase + shift[ 0 ] ) * exp( - 4.5282e+09 * pow2( phase ) );
		xyz /= 1.0685e-7;
		vec3 rgb = XYZ_TO_REC709 * xyz;
		return rgb;
	}
	vec3 evalIridescence( float outsideIOR, float eta2, float cosTheta1, float thinFilmThickness, vec3 baseF0 ) {
		vec3 I;
		float iridescenceIOR = mix( outsideIOR, eta2, smoothstep( 0.0, 0.03, thinFilmThickness ) );
		float sinTheta2Sq = pow2( outsideIOR / iridescenceIOR ) * ( 1.0 - pow2( cosTheta1 ) );
		float cosTheta2Sq = 1.0 - sinTheta2Sq;
		if ( cosTheta2Sq < 0.0 ) {
			return vec3( 1.0 );
		}
		float cosTheta2 = sqrt( cosTheta2Sq );
		float R0 = IorToFresnel0( iridescenceIOR, outsideIOR );
		float R12 = F_Schlick( R0, 1.0, cosTheta1 );
		float T121 = 1.0 - R12;
		float phi12 = 0.0;
		if ( iridescenceIOR < outsideIOR ) phi12 = PI;
		float phi21 = PI - phi12;
		vec3 baseIOR = Fresnel0ToIor( clamp( baseF0, 0.0, 0.9999 ) );		vec3 R1 = IorToFresnel0( baseIOR, iridescenceIOR );
		vec3 R23 = F_Schlick( R1, 1.0, cosTheta2 );
		vec3 phi23 = vec3( 0.0 );
		if ( baseIOR[ 0 ] < iridescenceIOR ) phi23[ 0 ] = PI;
		if ( baseIOR[ 1 ] < iridescenceIOR ) phi23[ 1 ] = PI;
		if ( baseIOR[ 2 ] < iridescenceIOR ) phi23[ 2 ] = PI;
		float OPD = 2.0 * iridescenceIOR * thinFilmThickness * cosTheta2;
		vec3 phi = vec3( phi21 ) + phi23;
		vec3 R123 = clamp( R12 * R23, 1e-5, 0.9999 );
		vec3 r123 = sqrt( R123 );
		vec3 Rs = pow2( T121 ) * R23 / ( vec3( 1.0 ) - R123 );
		vec3 C0 = R12 + Rs;
		I = C0;
		vec3 Cm = Rs - T121;
		for ( int m = 1; m <= 2; ++ m ) {
			Cm *= r123;
			vec3 Sm = 2.0 * evalSensitivity( float( m ) * OPD, float( m ) * phi );
			I += Cm * Sm;
		}
		return max( I, vec3( 0.0 ) );
	}
#endif`,yo=`#ifdef USE_BUMPMAP
	uniform sampler2D bumpMap;
	uniform float bumpScale;
	vec2 dHdxy_fwd() {
		vec2 dSTdx = dFdx( vBumpMapUv );
		vec2 dSTdy = dFdy( vBumpMapUv );
		float Hll = bumpScale * texture2D( bumpMap, vBumpMapUv ).x;
		float dBx = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdx ).x - Hll;
		float dBy = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdy ).x - Hll;
		return vec2( dBx, dBy );
	}
	vec3 perturbNormalArb( vec3 surf_pos, vec3 surf_norm, vec2 dHdxy, float faceDirection ) {
		vec3 vSigmaX = normalize( dFdx( surf_pos.xyz ) );
		vec3 vSigmaY = normalize( dFdy( surf_pos.xyz ) );
		vec3 vN = surf_norm;
		vec3 R1 = cross( vSigmaY, vN );
		vec3 R2 = cross( vN, vSigmaX );
		float fDet = dot( vSigmaX, R1 ) * faceDirection;
		vec3 vGrad = sign( fDet ) * ( dHdxy.x * R1 + dHdxy.y * R2 );
		return normalize( abs( fDet ) * surf_norm - vGrad );
	}
#endif`,Io=`#if NUM_CLIPPING_PLANES > 0
	vec4 plane;
	#ifdef ALPHA_TO_COVERAGE
		float distanceToPlane, distanceGradient;
		float clipOpacity = 1.0;
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
			distanceGradient = fwidth( distanceToPlane ) / 2.0;
			clipOpacity *= smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			if ( clipOpacity == 0.0 ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			float unionClipOpacity = 1.0;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
				distanceGradient = fwidth( distanceToPlane ) / 2.0;
				unionClipOpacity *= 1.0 - smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			}
			#pragma unroll_loop_end
			clipOpacity *= 1.0 - unionClipOpacity;
		#endif
		diffuseColor.a *= clipOpacity;
		if ( diffuseColor.a == 0.0 ) discard;
	#else
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			if ( dot( vClipPosition, plane.xyz ) > plane.w ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			bool clipped = true;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				clipped = ( dot( vClipPosition, plane.xyz ) > plane.w ) && clipped;
			}
			#pragma unroll_loop_end
			if ( clipped ) discard;
		#endif
	#endif
#endif`,No=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,Oo=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,Fo=`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,Bo=`#if defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#elif defined( USE_COLOR )
	diffuseColor.rgb *= vColor;
#endif`,Ho=`#if defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#elif defined( USE_COLOR )
	varying vec3 vColor;
#endif`,Go=`#if defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#elif defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec3 vColor;
#endif`,Vo=`#if defined( USE_COLOR_ALPHA )
	vColor = vec4( 1.0 );
#elif defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	vColor = vec3( 1.0 );
#endif
#ifdef USE_COLOR
	vColor *= color;
#endif
#ifdef USE_INSTANCING_COLOR
	vColor.xyz *= instanceColor.xyz;
#endif
#ifdef USE_BATCHING_COLOR
	vec3 batchingColor = getBatchingColor( getIndirectIndex( gl_DrawID ) );
	vColor.xyz *= batchingColor.xyz;
#endif`,ko=`#define PI 3.141592653589793
#define PI2 6.283185307179586
#define PI_HALF 1.5707963267948966
#define RECIPROCAL_PI 0.3183098861837907
#define RECIPROCAL_PI2 0.15915494309189535
#define EPSILON 1e-6
#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
#define whiteComplement( a ) ( 1.0 - saturate( a ) )
float pow2( const in float x ) { return x*x; }
vec3 pow2( const in vec3 x ) { return x*x; }
float pow3( const in float x ) { return x*x*x; }
float pow4( const in float x ) { float x2 = x*x; return x2*x2; }
float max3( const in vec3 v ) { return max( max( v.x, v.y ), v.z ); }
float average( const in vec3 v ) { return dot( v, vec3( 0.3333333 ) ); }
highp float rand( const in vec2 uv ) {
	const highp float a = 12.9898, b = 78.233, c = 43758.5453;
	highp float dt = dot( uv.xy, vec2( a,b ) ), sn = mod( dt, PI );
	return fract( sin( sn ) * c );
}
#ifdef HIGH_PRECISION
	float precisionSafeLength( vec3 v ) { return length( v ); }
#else
	float precisionSafeLength( vec3 v ) {
		float maxComponent = max3( abs( v ) );
		return length( v / maxComponent ) * maxComponent;
	}
#endif
struct IncidentLight {
	vec3 color;
	vec3 direction;
	bool visible;
};
struct ReflectedLight {
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
};
#ifdef USE_ALPHAHASH
	varying vec3 vPosition;
#endif
vec3 transformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );
}
vec3 inverseTransformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( vec4( dir, 0.0 ) * matrix ).xyz );
}
mat3 transposeMat3( const in mat3 m ) {
	mat3 tmp;
	tmp[ 0 ] = vec3( m[ 0 ].x, m[ 1 ].x, m[ 2 ].x );
	tmp[ 1 ] = vec3( m[ 0 ].y, m[ 1 ].y, m[ 2 ].y );
	tmp[ 2 ] = vec3( m[ 0 ].z, m[ 1 ].z, m[ 2 ].z );
	return tmp;
}
bool isPerspectiveMatrix( mat4 m ) {
	return m[ 2 ][ 3 ] == - 1.0;
}
vec2 equirectUv( in vec3 dir ) {
	float u = atan( dir.z, dir.x ) * RECIPROCAL_PI2 + 0.5;
	float v = asin( clamp( dir.y, - 1.0, 1.0 ) ) * RECIPROCAL_PI + 0.5;
	return vec2( u, v );
}
vec3 BRDF_Lambert( const in vec3 diffuseColor ) {
	return RECIPROCAL_PI * diffuseColor;
}
vec3 F_Schlick( const in vec3 f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
}
float F_Schlick( const in float f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
} // validated`,zo=`#ifdef ENVMAP_TYPE_CUBE_UV
	#define cubeUV_minMipLevel 4.0
	#define cubeUV_minTileSize 16.0
	float getFace( vec3 direction ) {
		vec3 absDirection = abs( direction );
		float face = - 1.0;
		if ( absDirection.x > absDirection.z ) {
			if ( absDirection.x > absDirection.y )
				face = direction.x > 0.0 ? 0.0 : 3.0;
			else
				face = direction.y > 0.0 ? 1.0 : 4.0;
		} else {
			if ( absDirection.z > absDirection.y )
				face = direction.z > 0.0 ? 2.0 : 5.0;
			else
				face = direction.y > 0.0 ? 1.0 : 4.0;
		}
		return face;
	}
	vec2 getUV( vec3 direction, float face ) {
		vec2 uv;
		if ( face == 0.0 ) {
			uv = vec2( direction.z, direction.y ) / abs( direction.x );
		} else if ( face == 1.0 ) {
			uv = vec2( - direction.x, - direction.z ) / abs( direction.y );
		} else if ( face == 2.0 ) {
			uv = vec2( - direction.x, direction.y ) / abs( direction.z );
		} else if ( face == 3.0 ) {
			uv = vec2( - direction.z, direction.y ) / abs( direction.x );
		} else if ( face == 4.0 ) {
			uv = vec2( - direction.x, direction.z ) / abs( direction.y );
		} else {
			uv = vec2( direction.x, direction.y ) / abs( direction.z );
		}
		return 0.5 * ( uv + 1.0 );
	}
	vec3 bilinearCubeUV( sampler2D envMap, vec3 direction, float mipInt ) {
		float face = getFace( direction );
		float filterInt = max( cubeUV_minMipLevel - mipInt, 0.0 );
		mipInt = max( mipInt, cubeUV_minMipLevel );
		float faceSize = exp2( mipInt );
		highp vec2 uv = getUV( direction, face ) * ( faceSize - 2.0 ) + 1.0;
		if ( face > 2.0 ) {
			uv.y += faceSize;
			face -= 3.0;
		}
		uv.x += face * faceSize;
		uv.x += filterInt * 3.0 * cubeUV_minTileSize;
		uv.y += 4.0 * ( exp2( CUBEUV_MAX_MIP ) - faceSize );
		uv.x *= CUBEUV_TEXEL_WIDTH;
		uv.y *= CUBEUV_TEXEL_HEIGHT;
		#ifdef texture2DGradEXT
			return texture2DGradEXT( envMap, uv, vec2( 0.0 ), vec2( 0.0 ) ).rgb;
		#else
			return texture2D( envMap, uv ).rgb;
		#endif
	}
	#define cubeUV_r0 1.0
	#define cubeUV_m0 - 2.0
	#define cubeUV_r1 0.8
	#define cubeUV_m1 - 1.0
	#define cubeUV_r4 0.4
	#define cubeUV_m4 2.0
	#define cubeUV_r5 0.305
	#define cubeUV_m5 3.0
	#define cubeUV_r6 0.21
	#define cubeUV_m6 4.0
	float roughnessToMip( float roughness ) {
		float mip = 0.0;
		if ( roughness >= cubeUV_r1 ) {
			mip = ( cubeUV_r0 - roughness ) * ( cubeUV_m1 - cubeUV_m0 ) / ( cubeUV_r0 - cubeUV_r1 ) + cubeUV_m0;
		} else if ( roughness >= cubeUV_r4 ) {
			mip = ( cubeUV_r1 - roughness ) * ( cubeUV_m4 - cubeUV_m1 ) / ( cubeUV_r1 - cubeUV_r4 ) + cubeUV_m1;
		} else if ( roughness >= cubeUV_r5 ) {
			mip = ( cubeUV_r4 - roughness ) * ( cubeUV_m5 - cubeUV_m4 ) / ( cubeUV_r4 - cubeUV_r5 ) + cubeUV_m4;
		} else if ( roughness >= cubeUV_r6 ) {
			mip = ( cubeUV_r5 - roughness ) * ( cubeUV_m6 - cubeUV_m5 ) / ( cubeUV_r5 - cubeUV_r6 ) + cubeUV_m5;
		} else {
			mip = - 2.0 * log2( 1.16 * roughness );		}
		return mip;
	}
	vec4 textureCubeUV( sampler2D envMap, vec3 sampleDir, float roughness ) {
		float mip = clamp( roughnessToMip( roughness ), cubeUV_m0, CUBEUV_MAX_MIP );
		float mipF = fract( mip );
		float mipInt = floor( mip );
		vec3 color0 = bilinearCubeUV( envMap, sampleDir, mipInt );
		if ( mipF == 0.0 ) {
			return vec4( color0, 1.0 );
		} else {
			vec3 color1 = bilinearCubeUV( envMap, sampleDir, mipInt + 1.0 );
			return vec4( mix( color0, color1, mipF ), 1.0 );
		}
	}
#endif`,Wo=`vec3 transformedNormal = objectNormal;
#ifdef USE_TANGENT
	vec3 transformedTangent = objectTangent;
#endif
#ifdef USE_BATCHING
	mat3 bm = mat3( batchingMatrix );
	transformedNormal /= vec3( dot( bm[ 0 ], bm[ 0 ] ), dot( bm[ 1 ], bm[ 1 ] ), dot( bm[ 2 ], bm[ 2 ] ) );
	transformedNormal = bm * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = bm * transformedTangent;
	#endif
#endif
#ifdef USE_INSTANCING
	mat3 im = mat3( instanceMatrix );
	transformedNormal /= vec3( dot( im[ 0 ], im[ 0 ] ), dot( im[ 1 ], im[ 1 ] ), dot( im[ 2 ], im[ 2 ] ) );
	transformedNormal = im * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = im * transformedTangent;
	#endif
#endif
transformedNormal = normalMatrix * transformedNormal;
#ifdef FLIP_SIDED
	transformedNormal = - transformedNormal;
#endif
#ifdef USE_TANGENT
	transformedTangent = ( modelViewMatrix * vec4( transformedTangent, 0.0 ) ).xyz;
	#ifdef FLIP_SIDED
		transformedTangent = - transformedTangent;
	#endif
#endif`,Xo=`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,Yo=`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,Ko=`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,qo=`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,Zo="gl_FragColor = linearToOutputTexel( gl_FragColor );",$o=`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,jo=`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vec3 cameraToFrag;
		if ( isOrthographic ) {
			cameraToFrag = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToFrag = normalize( vWorldPosition - cameraPosition );
		}
		vec3 worldNormal = inverseTransformDirection( normal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vec3 reflectVec = reflect( cameraToFrag, worldNormal );
		#else
			vec3 reflectVec = refract( cameraToFrag, worldNormal, refractionRatio );
		#endif
	#else
		vec3 reflectVec = vReflect;
	#endif
	#ifdef ENVMAP_TYPE_CUBE
		vec4 envColor = textureCube( envMap, envMapRotation * vec3( flipEnvMap * reflectVec.x, reflectVec.yz ) );
	#else
		vec4 envColor = vec4( 0.0 );
	#endif
	#ifdef ENVMAP_BLENDING_MULTIPLY
		outgoingLight = mix( outgoingLight, outgoingLight * envColor.xyz, specularStrength * reflectivity );
	#elif defined( ENVMAP_BLENDING_MIX )
		outgoingLight = mix( outgoingLight, envColor.xyz, specularStrength * reflectivity );
	#elif defined( ENVMAP_BLENDING_ADD )
		outgoingLight += envColor.xyz * specularStrength * reflectivity;
	#endif
#endif`,Qo=`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform float flipEnvMap;
	uniform mat3 envMapRotation;
	#ifdef ENVMAP_TYPE_CUBE
		uniform samplerCube envMap;
	#else
		uniform sampler2D envMap;
	#endif
	
#endif`,Jo=`#ifdef USE_ENVMAP
	uniform float reflectivity;
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		varying vec3 vWorldPosition;
		uniform float refractionRatio;
	#else
		varying vec3 vReflect;
	#endif
#endif`,es=`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,ts=`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vWorldPosition = worldPosition.xyz;
	#else
		vec3 cameraToVertex;
		if ( isOrthographic ) {
			cameraToVertex = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToVertex = normalize( worldPosition.xyz - cameraPosition );
		}
		vec3 worldNormal = inverseTransformDirection( transformedNormal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vReflect = reflect( cameraToVertex, worldNormal );
		#else
			vReflect = refract( cameraToVertex, worldNormal, refractionRatio );
		#endif
	#endif
#endif`,ns=`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,is=`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,as=`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,rs=`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,os=`#ifdef USE_GRADIENTMAP
	uniform sampler2D gradientMap;
#endif
vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
	float dotNL = dot( normal, lightDirection );
	vec2 coord = vec2( dotNL * 0.5 + 0.5, 0.0 );
	#ifdef USE_GRADIENTMAP
		return vec3( texture2D( gradientMap, coord ).r );
	#else
		vec2 fw = fwidth( coord ) * 0.5;
		return mix( vec3( 0.7 ), vec3( 1.0 ), smoothstep( 0.7 - fw.x, 0.7 + fw.x, coord.x ) );
	#endif
}`,ss=`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,ls=`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,cs=`varying vec3 vViewPosition;
struct LambertMaterial {
	vec3 diffuseColor;
	float specularStrength;
};
void RE_Direct_Lambert( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Lambert( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Lambert
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,fs=`uniform bool receiveShadow;
uniform vec3 ambientLightColor;
#if defined( USE_LIGHT_PROBES )
	uniform vec3 lightProbe[ 9 ];
#endif
vec3 shGetIrradianceAt( in vec3 normal, in vec3 shCoefficients[ 9 ] ) {
	float x = normal.x, y = normal.y, z = normal.z;
	vec3 result = shCoefficients[ 0 ] * 0.886227;
	result += shCoefficients[ 1 ] * 2.0 * 0.511664 * y;
	result += shCoefficients[ 2 ] * 2.0 * 0.511664 * z;
	result += shCoefficients[ 3 ] * 2.0 * 0.511664 * x;
	result += shCoefficients[ 4 ] * 2.0 * 0.429043 * x * y;
	result += shCoefficients[ 5 ] * 2.0 * 0.429043 * y * z;
	result += shCoefficients[ 6 ] * ( 0.743125 * z * z - 0.247708 );
	result += shCoefficients[ 7 ] * 2.0 * 0.429043 * x * z;
	result += shCoefficients[ 8 ] * 0.429043 * ( x * x - y * y );
	return result;
}
vec3 getLightProbeIrradiance( const in vec3 lightProbe[ 9 ], const in vec3 normal ) {
	vec3 worldNormal = inverseTransformDirection( normal, viewMatrix );
	vec3 irradiance = shGetIrradianceAt( worldNormal, lightProbe );
	return irradiance;
}
vec3 getAmbientLightIrradiance( const in vec3 ambientLightColor ) {
	vec3 irradiance = ambientLightColor;
	return irradiance;
}
float getDistanceAttenuation( const in float lightDistance, const in float cutoffDistance, const in float decayExponent ) {
	float distanceFalloff = 1.0 / max( pow( lightDistance, decayExponent ), 0.01 );
	if ( cutoffDistance > 0.0 ) {
		distanceFalloff *= pow2( saturate( 1.0 - pow4( lightDistance / cutoffDistance ) ) );
	}
	return distanceFalloff;
}
float getSpotAttenuation( const in float coneCosine, const in float penumbraCosine, const in float angleCosine ) {
	return smoothstep( coneCosine, penumbraCosine, angleCosine );
}
#if NUM_DIR_LIGHTS > 0
	struct DirectionalLight {
		vec3 direction;
		vec3 color;
	};
	uniform DirectionalLight directionalLights[ NUM_DIR_LIGHTS ];
	void getDirectionalLightInfo( const in DirectionalLight directionalLight, out IncidentLight light ) {
		light.color = directionalLight.color;
		light.direction = directionalLight.direction;
		light.visible = true;
	}
#endif
#if NUM_POINT_LIGHTS > 0
	struct PointLight {
		vec3 position;
		vec3 color;
		float distance;
		float decay;
	};
	uniform PointLight pointLights[ NUM_POINT_LIGHTS ];
	void getPointLightInfo( const in PointLight pointLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = pointLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float lightDistance = length( lVector );
		light.color = pointLight.color;
		light.color *= getDistanceAttenuation( lightDistance, pointLight.distance, pointLight.decay );
		light.visible = ( light.color != vec3( 0.0 ) );
	}
#endif
#if NUM_SPOT_LIGHTS > 0
	struct SpotLight {
		vec3 position;
		vec3 direction;
		vec3 color;
		float distance;
		float decay;
		float coneCos;
		float penumbraCos;
	};
	uniform SpotLight spotLights[ NUM_SPOT_LIGHTS ];
	void getSpotLightInfo( const in SpotLight spotLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = spotLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float angleCos = dot( light.direction, spotLight.direction );
		float spotAttenuation = getSpotAttenuation( spotLight.coneCos, spotLight.penumbraCos, angleCos );
		if ( spotAttenuation > 0.0 ) {
			float lightDistance = length( lVector );
			light.color = spotLight.color * spotAttenuation;
			light.color *= getDistanceAttenuation( lightDistance, spotLight.distance, spotLight.decay );
			light.visible = ( light.color != vec3( 0.0 ) );
		} else {
			light.color = vec3( 0.0 );
			light.visible = false;
		}
	}
#endif
#if NUM_RECT_AREA_LIGHTS > 0
	struct RectAreaLight {
		vec3 color;
		vec3 position;
		vec3 halfWidth;
		vec3 halfHeight;
	};
	uniform sampler2D ltc_1;	uniform sampler2D ltc_2;
	uniform RectAreaLight rectAreaLights[ NUM_RECT_AREA_LIGHTS ];
#endif
#if NUM_HEMI_LIGHTS > 0
	struct HemisphereLight {
		vec3 direction;
		vec3 skyColor;
		vec3 groundColor;
	};
	uniform HemisphereLight hemisphereLights[ NUM_HEMI_LIGHTS ];
	vec3 getHemisphereLightIrradiance( const in HemisphereLight hemiLight, const in vec3 normal ) {
		float dotNL = dot( normal, hemiLight.direction );
		float hemiDiffuseWeight = 0.5 * dotNL + 0.5;
		vec3 irradiance = mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight );
		return irradiance;
	}
#endif`,ds=`#ifdef USE_ENVMAP
	vec3 getIBLIrradiance( const in vec3 normal ) {
		#ifdef ENVMAP_TYPE_CUBE_UV
			vec3 worldNormal = inverseTransformDirection( normal, viewMatrix );
			vec4 envMapColor = textureCubeUV( envMap, envMapRotation * worldNormal, 1.0 );
			return PI * envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	vec3 getIBLRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
		#ifdef ENVMAP_TYPE_CUBE_UV
			vec3 reflectVec = reflect( - viewDir, normal );
			reflectVec = normalize( mix( reflectVec, normal, roughness * roughness) );
			reflectVec = inverseTransformDirection( reflectVec, viewMatrix );
			vec4 envMapColor = textureCubeUV( envMap, envMapRotation * reflectVec, roughness );
			return envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	#ifdef USE_ANISOTROPY
		vec3 getIBLAnisotropyRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
			#ifdef ENVMAP_TYPE_CUBE_UV
				vec3 bentNormal = cross( bitangent, viewDir );
				bentNormal = normalize( cross( bentNormal, bitangent ) );
				bentNormal = normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
				return getIBLRadiance( viewDir, bentNormal, roughness );
			#else
				return vec3( 0.0 );
			#endif
		}
	#endif
#endif`,us=`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,ps=`varying vec3 vViewPosition;
struct ToonMaterial {
	vec3 diffuseColor;
};
void RE_Direct_Toon( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 irradiance = getGradientIrradiance( geometryNormal, directLight.direction ) * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Toon( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Toon
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,hs=`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,_s=`varying vec3 vViewPosition;
struct BlinnPhongMaterial {
	vec3 diffuseColor;
	vec3 specularColor;
	float specularShininess;
	float specularStrength;
};
void RE_Direct_BlinnPhong( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
	reflectedLight.directSpecular += irradiance * BRDF_BlinnPhong( directLight.direction, geometryViewDir, geometryNormal, material.specularColor, material.specularShininess ) * material.specularStrength;
}
void RE_IndirectDiffuse_BlinnPhong( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_BlinnPhong
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,ms=`PhysicalMaterial material;
material.diffuseColor = diffuseColor.rgb * ( 1.0 - metalnessFactor );
vec3 dxy = max( abs( dFdx( nonPerturbedNormal ) ), abs( dFdy( nonPerturbedNormal ) ) );
float geometryRoughness = max( max( dxy.x, dxy.y ), dxy.z );
material.roughness = max( roughnessFactor, 0.0525 );material.roughness += geometryRoughness;
material.roughness = min( material.roughness, 1.0 );
#ifdef IOR
	material.ior = ior;
	#ifdef USE_SPECULAR
		float specularIntensityFactor = specularIntensity;
		vec3 specularColorFactor = specularColor;
		#ifdef USE_SPECULAR_COLORMAP
			specularColorFactor *= texture2D( specularColorMap, vSpecularColorMapUv ).rgb;
		#endif
		#ifdef USE_SPECULAR_INTENSITYMAP
			specularIntensityFactor *= texture2D( specularIntensityMap, vSpecularIntensityMapUv ).a;
		#endif
		material.specularF90 = mix( specularIntensityFactor, 1.0, metalnessFactor );
	#else
		float specularIntensityFactor = 1.0;
		vec3 specularColorFactor = vec3( 1.0 );
		material.specularF90 = 1.0;
	#endif
	material.specularColor = mix( min( pow2( ( material.ior - 1.0 ) / ( material.ior + 1.0 ) ) * specularColorFactor, vec3( 1.0 ) ) * specularIntensityFactor, diffuseColor.rgb, metalnessFactor );
#else
	material.specularColor = mix( vec3( 0.04 ), diffuseColor.rgb, metalnessFactor );
	material.specularF90 = 1.0;
#endif
#ifdef USE_CLEARCOAT
	material.clearcoat = clearcoat;
	material.clearcoatRoughness = clearcoatRoughness;
	material.clearcoatF0 = vec3( 0.04 );
	material.clearcoatF90 = 1.0;
	#ifdef USE_CLEARCOATMAP
		material.clearcoat *= texture2D( clearcoatMap, vClearcoatMapUv ).x;
	#endif
	#ifdef USE_CLEARCOAT_ROUGHNESSMAP
		material.clearcoatRoughness *= texture2D( clearcoatRoughnessMap, vClearcoatRoughnessMapUv ).y;
	#endif
	material.clearcoat = saturate( material.clearcoat );	material.clearcoatRoughness = max( material.clearcoatRoughness, 0.0525 );
	material.clearcoatRoughness += geometryRoughness;
	material.clearcoatRoughness = min( material.clearcoatRoughness, 1.0 );
#endif
#ifdef USE_DISPERSION
	material.dispersion = dispersion;
#endif
#ifdef USE_IRIDESCENCE
	material.iridescence = iridescence;
	material.iridescenceIOR = iridescenceIOR;
	#ifdef USE_IRIDESCENCEMAP
		material.iridescence *= texture2D( iridescenceMap, vIridescenceMapUv ).r;
	#endif
	#ifdef USE_IRIDESCENCE_THICKNESSMAP
		material.iridescenceThickness = (iridescenceThicknessMaximum - iridescenceThicknessMinimum) * texture2D( iridescenceThicknessMap, vIridescenceThicknessMapUv ).g + iridescenceThicknessMinimum;
	#else
		material.iridescenceThickness = iridescenceThicknessMaximum;
	#endif
#endif
#ifdef USE_SHEEN
	material.sheenColor = sheenColor;
	#ifdef USE_SHEEN_COLORMAP
		material.sheenColor *= texture2D( sheenColorMap, vSheenColorMapUv ).rgb;
	#endif
	material.sheenRoughness = clamp( sheenRoughness, 0.07, 1.0 );
	#ifdef USE_SHEEN_ROUGHNESSMAP
		material.sheenRoughness *= texture2D( sheenRoughnessMap, vSheenRoughnessMapUv ).a;
	#endif
#endif
#ifdef USE_ANISOTROPY
	#ifdef USE_ANISOTROPYMAP
		mat2 anisotropyMat = mat2( anisotropyVector.x, anisotropyVector.y, - anisotropyVector.y, anisotropyVector.x );
		vec3 anisotropyPolar = texture2D( anisotropyMap, vAnisotropyMapUv ).rgb;
		vec2 anisotropyV = anisotropyMat * normalize( 2.0 * anisotropyPolar.rg - vec2( 1.0 ) ) * anisotropyPolar.b;
	#else
		vec2 anisotropyV = anisotropyVector;
	#endif
	material.anisotropy = length( anisotropyV );
	if( material.anisotropy == 0.0 ) {
		anisotropyV = vec2( 1.0, 0.0 );
	} else {
		anisotropyV /= material.anisotropy;
		material.anisotropy = saturate( material.anisotropy );
	}
	material.alphaT = mix( pow2( material.roughness ), 1.0, pow2( material.anisotropy ) );
	material.anisotropyT = tbn[ 0 ] * anisotropyV.x + tbn[ 1 ] * anisotropyV.y;
	material.anisotropyB = tbn[ 1 ] * anisotropyV.x - tbn[ 0 ] * anisotropyV.y;
#endif`,gs=`struct PhysicalMaterial {
	vec3 diffuseColor;
	float roughness;
	vec3 specularColor;
	float specularF90;
	float dispersion;
	#ifdef USE_CLEARCOAT
		float clearcoat;
		float clearcoatRoughness;
		vec3 clearcoatF0;
		float clearcoatF90;
	#endif
	#ifdef USE_IRIDESCENCE
		float iridescence;
		float iridescenceIOR;
		float iridescenceThickness;
		vec3 iridescenceFresnel;
		vec3 iridescenceF0;
	#endif
	#ifdef USE_SHEEN
		vec3 sheenColor;
		float sheenRoughness;
	#endif
	#ifdef IOR
		float ior;
	#endif
	#ifdef USE_TRANSMISSION
		float transmission;
		float transmissionAlpha;
		float thickness;
		float attenuationDistance;
		vec3 attenuationColor;
	#endif
	#ifdef USE_ANISOTROPY
		float anisotropy;
		float alphaT;
		vec3 anisotropyT;
		vec3 anisotropyB;
	#endif
};
vec3 clearcoatSpecularDirect = vec3( 0.0 );
vec3 clearcoatSpecularIndirect = vec3( 0.0 );
vec3 sheenSpecularDirect = vec3( 0.0 );
vec3 sheenSpecularIndirect = vec3(0.0 );
vec3 Schlick_to_F0( const in vec3 f, const in float f90, const in float dotVH ) {
    float x = clamp( 1.0 - dotVH, 0.0, 1.0 );
    float x2 = x * x;
    float x5 = clamp( x * x2 * x2, 0.0, 0.9999 );
    return ( f - vec3( f90 ) * x5 ) / ( 1.0 - x5 );
}
float V_GGX_SmithCorrelated( const in float alpha, const in float dotNL, const in float dotNV ) {
	float a2 = pow2( alpha );
	float gv = dotNL * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNV ) );
	float gl = dotNV * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNL ) );
	return 0.5 / max( gv + gl, EPSILON );
}
float D_GGX( const in float alpha, const in float dotNH ) {
	float a2 = pow2( alpha );
	float denom = pow2( dotNH ) * ( a2 - 1.0 ) + 1.0;
	return RECIPROCAL_PI * a2 / pow2( denom );
}
#ifdef USE_ANISOTROPY
	float V_GGX_SmithCorrelated_Anisotropic( const in float alphaT, const in float alphaB, const in float dotTV, const in float dotBV, const in float dotTL, const in float dotBL, const in float dotNV, const in float dotNL ) {
		float gv = dotNL * length( vec3( alphaT * dotTV, alphaB * dotBV, dotNV ) );
		float gl = dotNV * length( vec3( alphaT * dotTL, alphaB * dotBL, dotNL ) );
		float v = 0.5 / ( gv + gl );
		return saturate(v);
	}
	float D_GGX_Anisotropic( const in float alphaT, const in float alphaB, const in float dotNH, const in float dotTH, const in float dotBH ) {
		float a2 = alphaT * alphaB;
		highp vec3 v = vec3( alphaB * dotTH, alphaT * dotBH, a2 * dotNH );
		highp float v2 = dot( v, v );
		float w2 = a2 / v2;
		return RECIPROCAL_PI * a2 * pow2 ( w2 );
	}
#endif
#ifdef USE_CLEARCOAT
	vec3 BRDF_GGX_Clearcoat( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material) {
		vec3 f0 = material.clearcoatF0;
		float f90 = material.clearcoatF90;
		float roughness = material.clearcoatRoughness;
		float alpha = pow2( roughness );
		vec3 halfDir = normalize( lightDir + viewDir );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float dotNH = saturate( dot( normal, halfDir ) );
		float dotVH = saturate( dot( viewDir, halfDir ) );
		vec3 F = F_Schlick( f0, f90, dotVH );
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
		return F * ( V * D );
	}
#endif
vec3 BRDF_GGX( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material ) {
	vec3 f0 = material.specularColor;
	float f90 = material.specularF90;
	float roughness = material.roughness;
	float alpha = pow2( roughness );
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( f0, f90, dotVH );
	#ifdef USE_IRIDESCENCE
		F = mix( F, material.iridescenceFresnel, material.iridescence );
	#endif
	#ifdef USE_ANISOTROPY
		float dotTL = dot( material.anisotropyT, lightDir );
		float dotTV = dot( material.anisotropyT, viewDir );
		float dotTH = dot( material.anisotropyT, halfDir );
		float dotBL = dot( material.anisotropyB, lightDir );
		float dotBV = dot( material.anisotropyB, viewDir );
		float dotBH = dot( material.anisotropyB, halfDir );
		float V = V_GGX_SmithCorrelated_Anisotropic( material.alphaT, alpha, dotTV, dotBV, dotTL, dotBL, dotNV, dotNL );
		float D = D_GGX_Anisotropic( material.alphaT, alpha, dotNH, dotTH, dotBH );
	#else
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
	#endif
	return F * ( V * D );
}
vec2 LTC_Uv( const in vec3 N, const in vec3 V, const in float roughness ) {
	const float LUT_SIZE = 64.0;
	const float LUT_SCALE = ( LUT_SIZE - 1.0 ) / LUT_SIZE;
	const float LUT_BIAS = 0.5 / LUT_SIZE;
	float dotNV = saturate( dot( N, V ) );
	vec2 uv = vec2( roughness, sqrt( 1.0 - dotNV ) );
	uv = uv * LUT_SCALE + LUT_BIAS;
	return uv;
}
float LTC_ClippedSphereFormFactor( const in vec3 f ) {
	float l = length( f );
	return max( ( l * l + f.z ) / ( l + 1.0 ), 0.0 );
}
vec3 LTC_EdgeVectorFormFactor( const in vec3 v1, const in vec3 v2 ) {
	float x = dot( v1, v2 );
	float y = abs( x );
	float a = 0.8543985 + ( 0.4965155 + 0.0145206 * y ) * y;
	float b = 3.4175940 + ( 4.1616724 + y ) * y;
	float v = a / b;
	float theta_sintheta = ( x > 0.0 ) ? v : 0.5 * inversesqrt( max( 1.0 - x * x, 1e-7 ) ) - v;
	return cross( v1, v2 ) * theta_sintheta;
}
vec3 LTC_Evaluate( const in vec3 N, const in vec3 V, const in vec3 P, const in mat3 mInv, const in vec3 rectCoords[ 4 ] ) {
	vec3 v1 = rectCoords[ 1 ] - rectCoords[ 0 ];
	vec3 v2 = rectCoords[ 3 ] - rectCoords[ 0 ];
	vec3 lightNormal = cross( v1, v2 );
	if( dot( lightNormal, P - rectCoords[ 0 ] ) < 0.0 ) return vec3( 0.0 );
	vec3 T1, T2;
	T1 = normalize( V - N * dot( V, N ) );
	T2 = - cross( N, T1 );
	mat3 mat = mInv * transposeMat3( mat3( T1, T2, N ) );
	vec3 coords[ 4 ];
	coords[ 0 ] = mat * ( rectCoords[ 0 ] - P );
	coords[ 1 ] = mat * ( rectCoords[ 1 ] - P );
	coords[ 2 ] = mat * ( rectCoords[ 2 ] - P );
	coords[ 3 ] = mat * ( rectCoords[ 3 ] - P );
	coords[ 0 ] = normalize( coords[ 0 ] );
	coords[ 1 ] = normalize( coords[ 1 ] );
	coords[ 2 ] = normalize( coords[ 2 ] );
	coords[ 3 ] = normalize( coords[ 3 ] );
	vec3 vectorFormFactor = vec3( 0.0 );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 0 ], coords[ 1 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 1 ], coords[ 2 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 2 ], coords[ 3 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 3 ], coords[ 0 ] );
	float result = LTC_ClippedSphereFormFactor( vectorFormFactor );
	return vec3( result );
}
#if defined( USE_SHEEN )
float D_Charlie( float roughness, float dotNH ) {
	float alpha = pow2( roughness );
	float invAlpha = 1.0 / alpha;
	float cos2h = dotNH * dotNH;
	float sin2h = max( 1.0 - cos2h, 0.0078125 );
	return ( 2.0 + invAlpha ) * pow( sin2h, invAlpha * 0.5 ) / ( 2.0 * PI );
}
float V_Neubelt( float dotNV, float dotNL ) {
	return saturate( 1.0 / ( 4.0 * ( dotNL + dotNV - dotNL * dotNV ) ) );
}
vec3 BRDF_Sheen( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, vec3 sheenColor, const in float sheenRoughness ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float D = D_Charlie( sheenRoughness, dotNH );
	float V = V_Neubelt( dotNV, dotNL );
	return sheenColor * ( D * V );
}
#endif
float IBLSheenBRDF( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	float r2 = roughness * roughness;
	float a = roughness < 0.25 ? -339.2 * r2 + 161.4 * roughness - 25.9 : -8.48 * r2 + 14.3 * roughness - 9.95;
	float b = roughness < 0.25 ? 44.0 * r2 - 23.7 * roughness + 3.26 : 1.97 * r2 - 3.27 * roughness + 0.72;
	float DG = exp( a * dotNV + b ) + ( roughness < 0.25 ? 0.0 : 0.1 * ( roughness - 0.25 ) );
	return saturate( DG * RECIPROCAL_PI );
}
vec2 DFGApprox( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	const vec4 c0 = vec4( - 1, - 0.0275, - 0.572, 0.022 );
	const vec4 c1 = vec4( 1, 0.0425, 1.04, - 0.04 );
	vec4 r = roughness * c0 + c1;
	float a004 = min( r.x * r.x, exp2( - 9.28 * dotNV ) ) * r.x + r.y;
	vec2 fab = vec2( - 1.04, 1.04 ) * a004 + r.zw;
	return fab;
}
vec3 EnvironmentBRDF( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness ) {
	vec2 fab = DFGApprox( normal, viewDir, roughness );
	return specularColor * fab.x + specularF90 * fab.y;
}
#ifdef USE_IRIDESCENCE
void computeMultiscatteringIridescence( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float iridescence, const in vec3 iridescenceF0, const in float roughness, inout vec3 singleScatter, inout vec3 multiScatter ) {
#else
void computeMultiscattering( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness, inout vec3 singleScatter, inout vec3 multiScatter ) {
#endif
	vec2 fab = DFGApprox( normal, viewDir, roughness );
	#ifdef USE_IRIDESCENCE
		vec3 Fr = mix( specularColor, iridescenceF0, iridescence );
	#else
		vec3 Fr = specularColor;
	#endif
	vec3 FssEss = Fr * fab.x + specularF90 * fab.y;
	float Ess = fab.x + fab.y;
	float Ems = 1.0 - Ess;
	vec3 Favg = Fr + ( 1.0 - Fr ) * 0.047619;	vec3 Fms = FssEss * Favg / ( 1.0 - Ems * Favg );
	singleScatter += FssEss;
	multiScatter += Fms * Ems;
}
#if NUM_RECT_AREA_LIGHTS > 0
	void RE_Direct_RectArea_Physical( const in RectAreaLight rectAreaLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
		vec3 normal = geometryNormal;
		vec3 viewDir = geometryViewDir;
		vec3 position = geometryPosition;
		vec3 lightPos = rectAreaLight.position;
		vec3 halfWidth = rectAreaLight.halfWidth;
		vec3 halfHeight = rectAreaLight.halfHeight;
		vec3 lightColor = rectAreaLight.color;
		float roughness = material.roughness;
		vec3 rectCoords[ 4 ];
		rectCoords[ 0 ] = lightPos + halfWidth - halfHeight;		rectCoords[ 1 ] = lightPos - halfWidth - halfHeight;
		rectCoords[ 2 ] = lightPos - halfWidth + halfHeight;
		rectCoords[ 3 ] = lightPos + halfWidth + halfHeight;
		vec2 uv = LTC_Uv( normal, viewDir, roughness );
		vec4 t1 = texture2D( ltc_1, uv );
		vec4 t2 = texture2D( ltc_2, uv );
		mat3 mInv = mat3(
			vec3( t1.x, 0, t1.y ),
			vec3(    0, 1,    0 ),
			vec3( t1.z, 0, t1.w )
		);
		vec3 fresnel = ( material.specularColor * t2.x + ( vec3( 1.0 ) - material.specularColor ) * t2.y );
		reflectedLight.directSpecular += lightColor * fresnel * LTC_Evaluate( normal, viewDir, position, mInv, rectCoords );
		reflectedLight.directDiffuse += lightColor * material.diffuseColor * LTC_Evaluate( normal, viewDir, position, mat3( 1.0 ), rectCoords );
	}
#endif
void RE_Direct_Physical( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	#ifdef USE_CLEARCOAT
		float dotNLcc = saturate( dot( geometryClearcoatNormal, directLight.direction ) );
		vec3 ccIrradiance = dotNLcc * directLight.color;
		clearcoatSpecularDirect += ccIrradiance * BRDF_GGX_Clearcoat( directLight.direction, geometryViewDir, geometryClearcoatNormal, material );
	#endif
	#ifdef USE_SHEEN
		sheenSpecularDirect += irradiance * BRDF_Sheen( directLight.direction, geometryViewDir, geometryNormal, material.sheenColor, material.sheenRoughness );
	#endif
	reflectedLight.directSpecular += irradiance * BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Physical( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectSpecular_Physical( const in vec3 radiance, const in vec3 irradiance, const in vec3 clearcoatRadiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
	#ifdef USE_CLEARCOAT
		clearcoatSpecularIndirect += clearcoatRadiance * EnvironmentBRDF( geometryClearcoatNormal, geometryViewDir, material.clearcoatF0, material.clearcoatF90, material.clearcoatRoughness );
	#endif
	#ifdef USE_SHEEN
		sheenSpecularIndirect += irradiance * material.sheenColor * IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
	#endif
	vec3 singleScattering = vec3( 0.0 );
	vec3 multiScattering = vec3( 0.0 );
	vec3 cosineWeightedIrradiance = irradiance * RECIPROCAL_PI;
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( geometryNormal, geometryViewDir, material.specularColor, material.specularF90, material.iridescence, material.iridescenceFresnel, material.roughness, singleScattering, multiScattering );
	#else
		computeMultiscattering( geometryNormal, geometryViewDir, material.specularColor, material.specularF90, material.roughness, singleScattering, multiScattering );
	#endif
	vec3 totalScattering = singleScattering + multiScattering;
	vec3 diffuse = material.diffuseColor * ( 1.0 - max( max( totalScattering.r, totalScattering.g ), totalScattering.b ) );
	reflectedLight.indirectSpecular += radiance * singleScattering;
	reflectedLight.indirectSpecular += multiScattering * cosineWeightedIrradiance;
	reflectedLight.indirectDiffuse += diffuse * cosineWeightedIrradiance;
}
#define RE_Direct				RE_Direct_Physical
#define RE_Direct_RectArea		RE_Direct_RectArea_Physical
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Physical
#define RE_IndirectSpecular		RE_IndirectSpecular_Physical
float computeSpecularOcclusion( const in float dotNV, const in float ambientOcclusion, const in float roughness ) {
	return saturate( pow( dotNV + ambientOcclusion, exp2( - 16.0 * roughness - 1.0 ) ) - 1.0 + ambientOcclusion );
}`,vs=`
vec3 geometryPosition = - vViewPosition;
vec3 geometryNormal = normal;
vec3 geometryViewDir = ( isOrthographic ) ? vec3( 0, 0, 1 ) : normalize( vViewPosition );
vec3 geometryClearcoatNormal = vec3( 0.0 );
#ifdef USE_CLEARCOAT
	geometryClearcoatNormal = clearcoatNormal;
#endif
#ifdef USE_IRIDESCENCE
	float dotNVi = saturate( dot( normal, geometryViewDir ) );
	if ( material.iridescenceThickness == 0.0 ) {
		material.iridescence = 0.0;
	} else {
		material.iridescence = saturate( material.iridescence );
	}
	if ( material.iridescence > 0.0 ) {
		material.iridescenceFresnel = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.specularColor );
		material.iridescenceF0 = Schlick_to_F0( material.iridescenceFresnel, 1.0, dotNVi );
	}
#endif
IncidentLight directLight;
#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )
	PointLight pointLight;
	#if defined( USE_SHADOWMAP ) && NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
		pointLight = pointLights[ i ];
		getPointLightInfo( pointLight, geometryPosition, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_POINT_LIGHT_SHADOWS )
		pointLightShadow = pointLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getPointShadow( pointShadowMap[ i ], pointLightShadow.shadowMapSize, pointLightShadow.shadowIntensity, pointLightShadow.shadowBias, pointLightShadow.shadowRadius, vPointShadowCoord[ i ], pointLightShadow.shadowCameraNear, pointLightShadow.shadowCameraFar ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )
	SpotLight spotLight;
	vec4 spotColor;
	vec3 spotLightCoord;
	bool inSpotLightMap;
	#if defined( USE_SHADOWMAP ) && NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHTS; i ++ ) {
		spotLight = spotLights[ i ];
		getSpotLightInfo( spotLight, geometryPosition, directLight );
		#if ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#define SPOT_LIGHT_MAP_INDEX UNROLLED_LOOP_INDEX
		#elif ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		#define SPOT_LIGHT_MAP_INDEX NUM_SPOT_LIGHT_MAPS
		#else
		#define SPOT_LIGHT_MAP_INDEX ( UNROLLED_LOOP_INDEX - NUM_SPOT_LIGHT_SHADOWS + NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#endif
		#if ( SPOT_LIGHT_MAP_INDEX < NUM_SPOT_LIGHT_MAPS )
			spotLightCoord = vSpotLightCoord[ i ].xyz / vSpotLightCoord[ i ].w;
			inSpotLightMap = all( lessThan( abs( spotLightCoord * 2. - 1. ), vec3( 1.0 ) ) );
			spotColor = texture2D( spotLightMap[ SPOT_LIGHT_MAP_INDEX ], spotLightCoord.xy );
			directLight.color = inSpotLightMap ? directLight.color * spotColor.rgb : directLight.color;
		#endif
		#undef SPOT_LIGHT_MAP_INDEX
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		spotLightShadow = spotLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowIntensity, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
	DirectionalLight directionalLight;
	#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {
		directionalLight = directionalLights[ i ];
		getDirectionalLightInfo( directionalLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
		directionalLightShadow = directionalLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_RECT_AREA_LIGHTS > 0 ) && defined( RE_Direct_RectArea )
	RectAreaLight rectAreaLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_RECT_AREA_LIGHTS; i ++ ) {
		rectAreaLight = rectAreaLights[ i ];
		RE_Direct_RectArea( rectAreaLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if defined( RE_IndirectDiffuse )
	vec3 iblIrradiance = vec3( 0.0 );
	vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );
	#if defined( USE_LIGHT_PROBES )
		irradiance += getLightProbeIrradiance( lightProbe, geometryNormal );
	#endif
	#if ( NUM_HEMI_LIGHTS > 0 )
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {
			irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );
		}
		#pragma unroll_loop_end
	#endif
#endif
#if defined( RE_IndirectSpecular )
	vec3 radiance = vec3( 0.0 );
	vec3 clearcoatRadiance = vec3( 0.0 );
#endif`,Es=`#if defined( RE_IndirectDiffuse )
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;
		irradiance += lightMapIrradiance;
	#endif
	#if defined( USE_ENVMAP ) && defined( STANDARD ) && defined( ENVMAP_TYPE_CUBE_UV )
		iblIrradiance += getIBLIrradiance( geometryNormal );
	#endif
#endif
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
	#ifdef USE_ANISOTROPY
		radiance += getIBLAnisotropyRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
	#else
		radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );
	#endif
	#ifdef USE_CLEARCOAT
		clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness );
	#endif
#endif`,Ss=`#if defined( RE_IndirectDiffuse )
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,Ms=`#if defined( USE_LOGDEPTHBUF )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,Ts=`#if defined( USE_LOGDEPTHBUF )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,xs=`#ifdef USE_LOGDEPTHBUF
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,As=`#ifdef USE_LOGDEPTHBUF
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,Rs=`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,bs=`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,Cs=`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
	#if defined( USE_POINTS_UV )
		vec2 uv = vUv;
	#else
		vec2 uv = ( uvTransform * vec3( gl_PointCoord.x, 1.0 - gl_PointCoord.y, 1 ) ).xy;
	#endif
#endif
#ifdef USE_MAP
	diffuseColor *= texture2D( map, uv );
#endif
#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, uv ).g;
#endif`,Ps=`#if defined( USE_POINTS_UV )
	varying vec2 vUv;
#else
	#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
		uniform mat3 uvTransform;
	#endif
#endif
#ifdef USE_MAP
	uniform sampler2D map;
#endif
#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,Ds=`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,Ls=`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,Us=`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,ws=`#if defined( USE_MORPHCOLORS )
	vColor *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		#if defined( USE_COLOR_ALPHA )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ) * morphTargetInfluences[ i ];
		#elif defined( USE_COLOR )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ).rgb * morphTargetInfluences[ i ];
		#endif
	}
#endif`,ys=`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,Is=`#ifdef USE_MORPHTARGETS
	#ifndef USE_INSTANCING_MORPH
		uniform float morphTargetBaseInfluence;
		uniform float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	#endif
	uniform sampler2DArray morphTargetsTexture;
	uniform ivec2 morphTargetsTextureSize;
	vec4 getMorph( const in int vertexIndex, const in int morphTargetIndex, const in int offset ) {
		int texelIndex = vertexIndex * MORPHTARGETS_TEXTURE_STRIDE + offset;
		int y = texelIndex / morphTargetsTextureSize.x;
		int x = texelIndex - y * morphTargetsTextureSize.x;
		ivec3 morphUV = ivec3( x, y, morphTargetIndex );
		return texelFetch( morphTargetsTexture, morphUV, 0 );
	}
#endif`,Ns=`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,Os=`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
#ifdef FLAT_SHADED
	vec3 fdx = dFdx( vViewPosition );
	vec3 fdy = dFdy( vViewPosition );
	vec3 normal = normalize( cross( fdx, fdy ) );
#else
	vec3 normal = normalize( vNormal );
	#ifdef DOUBLE_SIDED
		normal *= faceDirection;
	#endif
#endif
#if defined( USE_NORMALMAP_TANGENTSPACE ) || defined( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY )
	#ifdef USE_TANGENT
		mat3 tbn = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn = getTangentFrame( - vViewPosition, normal,
		#if defined( USE_NORMALMAP )
			vNormalMapUv
		#elif defined( USE_CLEARCOAT_NORMALMAP )
			vClearcoatNormalMapUv
		#else
			vUv
		#endif
		);
	#endif
	#if defined( DOUBLE_SIDED ) && ! defined( FLAT_SHADED )
		tbn[0] *= faceDirection;
		tbn[1] *= faceDirection;
	#endif
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	#ifdef USE_TANGENT
		mat3 tbn2 = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn2 = getTangentFrame( - vViewPosition, normal, vClearcoatNormalMapUv );
	#endif
	#if defined( DOUBLE_SIDED ) && ! defined( FLAT_SHADED )
		tbn2[0] *= faceDirection;
		tbn2[1] *= faceDirection;
	#endif
#endif
vec3 nonPerturbedNormal = normal;`,Fs=`#ifdef USE_NORMALMAP_OBJECTSPACE
	normal = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#ifdef FLIP_SIDED
		normal = - normal;
	#endif
	#ifdef DOUBLE_SIDED
		normal = normal * faceDirection;
	#endif
	normal = normalize( normalMatrix * normal );
#elif defined( USE_NORMALMAP_TANGENTSPACE )
	vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	mapN.xy *= normalScale;
	normal = normalize( tbn * mapN );
#elif defined( USE_BUMPMAP )
	normal = perturbNormalArb( - vViewPosition, normal, dHdxy_fwd(), faceDirection );
#endif`,Bs=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,Hs=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,Gs=`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
	#endif
#endif`,Vs=`#ifdef USE_NORMALMAP
	uniform sampler2D normalMap;
	uniform vec2 normalScale;
#endif
#ifdef USE_NORMALMAP_OBJECTSPACE
	uniform mat3 normalMatrix;
#endif
#if ! defined ( USE_TANGENT ) && ( defined ( USE_NORMALMAP_TANGENTSPACE ) || defined ( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY ) )
	mat3 getTangentFrame( vec3 eye_pos, vec3 surf_norm, vec2 uv ) {
		vec3 q0 = dFdx( eye_pos.xyz );
		vec3 q1 = dFdy( eye_pos.xyz );
		vec2 st0 = dFdx( uv.st );
		vec2 st1 = dFdy( uv.st );
		vec3 N = surf_norm;
		vec3 q1perp = cross( q1, N );
		vec3 q0perp = cross( N, q0 );
		vec3 T = q1perp * st0.x + q0perp * st1.x;
		vec3 B = q1perp * st0.y + q0perp * st1.y;
		float det = max( dot( T, T ), dot( B, B ) );
		float scale = ( det == 0.0 ) ? 0.0 : inversesqrt( det );
		return mat3( T * scale, B * scale, N );
	}
#endif`,ks=`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,zs=`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,Ws=`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,Xs=`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,Ys=`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,Ks=`vec3 packNormalToRGB( const in vec3 normal ) {
	return normalize( normal ) * 0.5 + 0.5;
}
vec3 unpackRGBToNormal( const in vec3 rgb ) {
	return 2.0 * rgb.xyz - 1.0;
}
const float PackUpscale = 256. / 255.;const float UnpackDownscale = 255. / 256.;const float ShiftRight8 = 1. / 256.;
const float Inv255 = 1. / 255.;
const vec4 PackFactors = vec4( 1.0, 256.0, 256.0 * 256.0, 256.0 * 256.0 * 256.0 );
const vec2 UnpackFactors2 = vec2( UnpackDownscale, 1.0 / PackFactors.g );
const vec3 UnpackFactors3 = vec3( UnpackDownscale / PackFactors.rg, 1.0 / PackFactors.b );
const vec4 UnpackFactors4 = vec4( UnpackDownscale / PackFactors.rgb, 1.0 / PackFactors.a );
vec4 packDepthToRGBA( const in float v ) {
	if( v <= 0.0 )
		return vec4( 0., 0., 0., 0. );
	if( v >= 1.0 )
		return vec4( 1., 1., 1., 1. );
	float vuf;
	float af = modf( v * PackFactors.a, vuf );
	float bf = modf( vuf * ShiftRight8, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec4( vuf * Inv255, gf * PackUpscale, bf * PackUpscale, af );
}
vec3 packDepthToRGB( const in float v ) {
	if( v <= 0.0 )
		return vec3( 0., 0., 0. );
	if( v >= 1.0 )
		return vec3( 1., 1., 1. );
	float vuf;
	float bf = modf( v * PackFactors.b, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec3( vuf * Inv255, gf * PackUpscale, bf );
}
vec2 packDepthToRG( const in float v ) {
	if( v <= 0.0 )
		return vec2( 0., 0. );
	if( v >= 1.0 )
		return vec2( 1., 1. );
	float vuf;
	float gf = modf( v * 256., vuf );
	return vec2( vuf * Inv255, gf );
}
float unpackRGBAToDepth( const in vec4 v ) {
	return dot( v, UnpackFactors4 );
}
float unpackRGBToDepth( const in vec3 v ) {
	return dot( v, UnpackFactors3 );
}
float unpackRGToDepth( const in vec2 v ) {
	return v.r * UnpackFactors2.r + v.g * UnpackFactors2.g;
}
vec4 pack2HalfToRGBA( const in vec2 v ) {
	vec4 r = vec4( v.x, fract( v.x * 255.0 ), v.y, fract( v.y * 255.0 ) );
	return vec4( r.x - r.y / 255.0, r.y, r.z - r.w / 255.0, r.w );
}
vec2 unpackRGBATo2Half( const in vec4 v ) {
	return vec2( v.x + ( v.y / 255.0 ), v.z + ( v.w / 255.0 ) );
}
float viewZToOrthographicDepth( const in float viewZ, const in float near, const in float far ) {
	return ( viewZ + near ) / ( near - far );
}
float orthographicDepthToViewZ( const in float depth, const in float near, const in float far ) {
	return depth * ( near - far ) - near;
}
float viewZToPerspectiveDepth( const in float viewZ, const in float near, const in float far ) {
	return ( ( near + viewZ ) * far ) / ( ( far - near ) * viewZ );
}
float perspectiveDepthToViewZ( const in float depth, const in float near, const in float far ) {
	return ( near * far ) / ( ( far - near ) * depth - far );
}`,qs=`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,Zs=`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,$s=`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,js=`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,Qs=`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,Js=`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,el=`#if NUM_SPOT_LIGHT_COORDS > 0
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#if NUM_SPOT_LIGHT_MAPS > 0
	uniform sampler2D spotLightMap[ NUM_SPOT_LIGHT_MAPS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform sampler2D directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		uniform sampler2D spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		uniform sampler2D pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
	float texture2DCompare( sampler2D depths, vec2 uv, float compare ) {
		return step( compare, unpackRGBAToDepth( texture2D( depths, uv ) ) );
	}
	vec2 texture2DDistribution( sampler2D shadow, vec2 uv ) {
		return unpackRGBATo2Half( texture2D( shadow, uv ) );
	}
	float VSMShadow (sampler2D shadow, vec2 uv, float compare ){
		float occlusion = 1.0;
		vec2 distribution = texture2DDistribution( shadow, uv );
		float hard_shadow = step( compare , distribution.x );
		if (hard_shadow != 1.0 ) {
			float distance = compare - distribution.x ;
			float variance = max( 0.00000, distribution.y * distribution.y );
			float softness_probability = variance / (variance + distance * distance );			softness_probability = clamp( ( softness_probability - 0.3 ) / ( 0.95 - 0.3 ), 0.0, 1.0 );			occlusion = clamp( max( hard_shadow, softness_probability ), 0.0, 1.0 );
		}
		return occlusion;
	}
	float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
		float shadow = 1.0;
		shadowCoord.xyz /= shadowCoord.w;
		shadowCoord.z += shadowBias;
		bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
		bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
		if ( frustumTest ) {
		#if defined( SHADOWMAP_TYPE_PCF )
			vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
			float dx0 = - texelSize.x * shadowRadius;
			float dy0 = - texelSize.y * shadowRadius;
			float dx1 = + texelSize.x * shadowRadius;
			float dy1 = + texelSize.y * shadowRadius;
			float dx2 = dx0 / 2.0;
			float dy2 = dy0 / 2.0;
			float dx3 = dx1 / 2.0;
			float dy3 = dy1 / 2.0;
			shadow = (
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx0, dy0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx1, dy0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx2, dy2 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy2 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx3, dy2 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx0, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx2, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy, shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx3, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx1, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx2, dy3 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy3 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx3, dy3 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx0, dy1 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy1 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx1, dy1 ), shadowCoord.z )
			) * ( 1.0 / 17.0 );
		#elif defined( SHADOWMAP_TYPE_PCF_SOFT )
			vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
			float dx = texelSize.x;
			float dy = texelSize.y;
			vec2 uv = shadowCoord.xy;
			vec2 f = fract( uv * shadowMapSize + 0.5 );
			uv -= f * texelSize;
			shadow = (
				texture2DCompare( shadowMap, uv, shadowCoord.z ) +
				texture2DCompare( shadowMap, uv + vec2( dx, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, uv + vec2( 0.0, dy ), shadowCoord.z ) +
				texture2DCompare( shadowMap, uv + texelSize, shadowCoord.z ) +
				mix( texture2DCompare( shadowMap, uv + vec2( -dx, 0.0 ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, 0.0 ), shadowCoord.z ),
					 f.x ) +
				mix( texture2DCompare( shadowMap, uv + vec2( -dx, dy ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, dy ), shadowCoord.z ),
					 f.x ) +
				mix( texture2DCompare( shadowMap, uv + vec2( 0.0, -dy ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( 0.0, 2.0 * dy ), shadowCoord.z ),
					 f.y ) +
				mix( texture2DCompare( shadowMap, uv + vec2( dx, -dy ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( dx, 2.0 * dy ), shadowCoord.z ),
					 f.y ) +
				mix( mix( texture2DCompare( shadowMap, uv + vec2( -dx, -dy ), shadowCoord.z ),
						  texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, -dy ), shadowCoord.z ),
						  f.x ),
					 mix( texture2DCompare( shadowMap, uv + vec2( -dx, 2.0 * dy ), shadowCoord.z ),
						  texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, 2.0 * dy ), shadowCoord.z ),
						  f.x ),
					 f.y )
			) * ( 1.0 / 9.0 );
		#elif defined( SHADOWMAP_TYPE_VSM )
			shadow = VSMShadow( shadowMap, shadowCoord.xy, shadowCoord.z );
		#else
			shadow = texture2DCompare( shadowMap, shadowCoord.xy, shadowCoord.z );
		#endif
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	vec2 cubeToUV( vec3 v, float texelSizeY ) {
		vec3 absV = abs( v );
		float scaleToCube = 1.0 / max( absV.x, max( absV.y, absV.z ) );
		absV *= scaleToCube;
		v *= scaleToCube * ( 1.0 - 2.0 * texelSizeY );
		vec2 planar = v.xy;
		float almostATexel = 1.5 * texelSizeY;
		float almostOne = 1.0 - almostATexel;
		if ( absV.z >= almostOne ) {
			if ( v.z > 0.0 )
				planar.x = 4.0 - v.x;
		} else if ( absV.x >= almostOne ) {
			float signX = sign( v.x );
			planar.x = v.z * signX + 2.0 * signX;
		} else if ( absV.y >= almostOne ) {
			float signY = sign( v.y );
			planar.x = v.x + 2.0 * signY + 2.0;
			planar.y = v.z * signY - 2.0;
		}
		return vec2( 0.125, 0.25 ) * planar + vec2( 0.375, 0.75 );
	}
	float getPointShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		
		float lightToPositionLength = length( lightToPosition );
		if ( lightToPositionLength - shadowCameraFar <= 0.0 && lightToPositionLength - shadowCameraNear >= 0.0 ) {
			float dp = ( lightToPositionLength - shadowCameraNear ) / ( shadowCameraFar - shadowCameraNear );			dp += shadowBias;
			vec3 bd3D = normalize( lightToPosition );
			vec2 texelSize = vec2( 1.0 ) / ( shadowMapSize * vec2( 4.0, 2.0 ) );
			#if defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_PCF_SOFT ) || defined( SHADOWMAP_TYPE_VSM )
				vec2 offset = vec2( - 1, 1 ) * shadowRadius * texelSize.y;
				shadow = (
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xyy, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yyy, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xyx, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yyx, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xxy, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yxy, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xxx, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yxx, texelSize.y ), dp )
				) * ( 1.0 / 9.0 );
			#else
				shadow = texture2DCompare( shadowMap, cubeToUV( bd3D, texelSize.y ), dp );
			#endif
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
#endif`,tl=`#if NUM_SPOT_LIGHT_COORDS > 0
	uniform mat4 spotLightMatrix[ NUM_SPOT_LIGHT_COORDS ];
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		uniform mat4 pointShadowMatrix[ NUM_POINT_LIGHT_SHADOWS ];
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
#endif`,nl=`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
	vec3 shadowWorldNormal = inverseTransformDirection( transformedNormal, viewMatrix );
	vec4 shadowWorldPosition;
#endif
#if defined( USE_SHADOWMAP )
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias, 0 );
			vDirectionalShadowCoord[ i ] = directionalShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * pointLightShadows[ i ].shadowNormalBias, 0 );
			vPointShadowCoord[ i ] = pointShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
#endif
#if NUM_SPOT_LIGHT_COORDS > 0
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_COORDS; i ++ ) {
		shadowWorldPosition = worldPosition;
		#if ( defined( USE_SHADOWMAP ) && UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
			shadowWorldPosition.xyz += shadowWorldNormal * spotLightShadows[ i ].shadowNormalBias;
		#endif
		vSpotLightCoord[ i ] = spotLightMatrix[ i ] * shadowWorldPosition;
	}
	#pragma unroll_loop_end
#endif`,il=`float getShadowMask() {
	float shadow = 1.0;
	#ifdef USE_SHADOWMAP
	#if NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
		directionalLight = directionalLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( directionalShadowMap[ i ], directionalLight.shadowMapSize, directionalLight.shadowIntensity, directionalLight.shadowBias, directionalLight.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_SHADOWS; i ++ ) {
		spotLight = spotLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( spotShadowMap[ i ], spotLight.shadowMapSize, spotLight.shadowIntensity, spotLight.shadowBias, spotLight.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
		pointLight = pointLightShadows[ i ];
		shadow *= receiveShadow ? getPointShadow( pointShadowMap[ i ], pointLight.shadowMapSize, pointLight.shadowIntensity, pointLight.shadowBias, pointLight.shadowRadius, vPointShadowCoord[ i ], pointLight.shadowCameraNear, pointLight.shadowCameraFar ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#endif
	return shadow;
}`,al=`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,rl=`#ifdef USE_SKINNING
	uniform mat4 bindMatrix;
	uniform mat4 bindMatrixInverse;
	uniform highp sampler2D boneTexture;
	mat4 getBoneMatrix( const in float i ) {
		int size = textureSize( boneTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( boneTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( boneTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( boneTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( boneTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
#endif`,ol=`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,sl=`#ifdef USE_SKINNING
	mat4 skinMatrix = mat4( 0.0 );
	skinMatrix += skinWeight.x * boneMatX;
	skinMatrix += skinWeight.y * boneMatY;
	skinMatrix += skinWeight.z * boneMatZ;
	skinMatrix += skinWeight.w * boneMatW;
	skinMatrix = bindMatrixInverse * skinMatrix * bindMatrix;
	objectNormal = vec4( skinMatrix * vec4( objectNormal, 0.0 ) ).xyz;
	#ifdef USE_TANGENT
		objectTangent = vec4( skinMatrix * vec4( objectTangent, 0.0 ) ).xyz;
	#endif
#endif`,ll=`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,cl=`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,fl=`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,dl=`#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
uniform float toneMappingExposure;
vec3 LinearToneMapping( vec3 color ) {
	return saturate( toneMappingExposure * color );
}
vec3 ReinhardToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	return saturate( color / ( vec3( 1.0 ) + color ) );
}
vec3 CineonToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	color = max( vec3( 0.0 ), color - 0.004 );
	return pow( ( color * ( 6.2 * color + 0.5 ) ) / ( color * ( 6.2 * color + 1.7 ) + 0.06 ), vec3( 2.2 ) );
}
vec3 RRTAndODTFit( vec3 v ) {
	vec3 a = v * ( v + 0.0245786 ) - 0.000090537;
	vec3 b = v * ( 0.983729 * v + 0.4329510 ) + 0.238081;
	return a / b;
}
vec3 ACESFilmicToneMapping( vec3 color ) {
	const mat3 ACESInputMat = mat3(
		vec3( 0.59719, 0.07600, 0.02840 ),		vec3( 0.35458, 0.90834, 0.13383 ),
		vec3( 0.04823, 0.01566, 0.83777 )
	);
	const mat3 ACESOutputMat = mat3(
		vec3(  1.60475, -0.10208, -0.00327 ),		vec3( -0.53108,  1.10813, -0.07276 ),
		vec3( -0.07367, -0.00605,  1.07602 )
	);
	color *= toneMappingExposure / 0.6;
	color = ACESInputMat * color;
	color = RRTAndODTFit( color );
	color = ACESOutputMat * color;
	return saturate( color );
}
const mat3 LINEAR_REC2020_TO_LINEAR_SRGB = mat3(
	vec3( 1.6605, - 0.1246, - 0.0182 ),
	vec3( - 0.5876, 1.1329, - 0.1006 ),
	vec3( - 0.0728, - 0.0083, 1.1187 )
);
const mat3 LINEAR_SRGB_TO_LINEAR_REC2020 = mat3(
	vec3( 0.6274, 0.0691, 0.0164 ),
	vec3( 0.3293, 0.9195, 0.0880 ),
	vec3( 0.0433, 0.0113, 0.8956 )
);
vec3 agxDefaultContrastApprox( vec3 x ) {
	vec3 x2 = x * x;
	vec3 x4 = x2 * x2;
	return + 15.5 * x4 * x2
		- 40.14 * x4 * x
		+ 31.96 * x4
		- 6.868 * x2 * x
		+ 0.4298 * x2
		+ 0.1191 * x
		- 0.00232;
}
vec3 AgXToneMapping( vec3 color ) {
	const mat3 AgXInsetMatrix = mat3(
		vec3( 0.856627153315983, 0.137318972929847, 0.11189821299995 ),
		vec3( 0.0951212405381588, 0.761241990602591, 0.0767994186031903 ),
		vec3( 0.0482516061458583, 0.101439036467562, 0.811302368396859 )
	);
	const mat3 AgXOutsetMatrix = mat3(
		vec3( 1.1271005818144368, - 0.1413297634984383, - 0.14132976349843826 ),
		vec3( - 0.11060664309660323, 1.157823702216272, - 0.11060664309660294 ),
		vec3( - 0.016493938717834573, - 0.016493938717834257, 1.2519364065950405 )
	);
	const float AgxMinEv = - 12.47393;	const float AgxMaxEv = 4.026069;
	color *= toneMappingExposure;
	color = LINEAR_SRGB_TO_LINEAR_REC2020 * color;
	color = AgXInsetMatrix * color;
	color = max( color, 1e-10 );	color = log2( color );
	color = ( color - AgxMinEv ) / ( AgxMaxEv - AgxMinEv );
	color = clamp( color, 0.0, 1.0 );
	color = agxDefaultContrastApprox( color );
	color = AgXOutsetMatrix * color;
	color = pow( max( vec3( 0.0 ), color ), vec3( 2.2 ) );
	color = LINEAR_REC2020_TO_LINEAR_SRGB * color;
	color = clamp( color, 0.0, 1.0 );
	return color;
}
vec3 NeutralToneMapping( vec3 color ) {
	const float StartCompression = 0.8 - 0.04;
	const float Desaturation = 0.15;
	color *= toneMappingExposure;
	float x = min( color.r, min( color.g, color.b ) );
	float offset = x < 0.08 ? x - 6.25 * x * x : 0.04;
	color -= offset;
	float peak = max( color.r, max( color.g, color.b ) );
	if ( peak < StartCompression ) return color;
	float d = 1. - StartCompression;
	float newPeak = 1. - d * d / ( peak + d - StartCompression );
	color *= newPeak / peak;
	float g = 1. - 1. / ( Desaturation * ( peak - newPeak ) + 1. );
	return mix( color, vec3( newPeak ), g );
}
vec3 CustomToneMapping( vec3 color ) { return color; }`,ul=`#ifdef USE_TRANSMISSION
	material.transmission = transmission;
	material.transmissionAlpha = 1.0;
	material.thickness = thickness;
	material.attenuationDistance = attenuationDistance;
	material.attenuationColor = attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		material.transmission *= texture2D( transmissionMap, vTransmissionMapUv ).r;
	#endif
	#ifdef USE_THICKNESSMAP
		material.thickness *= texture2D( thicknessMap, vThicknessMapUv ).g;
	#endif
	vec3 pos = vWorldPosition;
	vec3 v = normalize( cameraPosition - pos );
	vec3 n = inverseTransformDirection( normal, viewMatrix );
	vec4 transmitted = getIBLVolumeRefraction(
		n, v, material.roughness, material.diffuseColor, material.specularColor, material.specularF90,
		pos, modelMatrix, viewMatrix, projectionMatrix, material.dispersion, material.ior, material.thickness,
		material.attenuationColor, material.attenuationDistance );
	material.transmissionAlpha = mix( material.transmissionAlpha, transmitted.a, material.transmission );
	totalDiffuse = mix( totalDiffuse, transmitted.rgb, material.transmission );
#endif`,pl=`#ifdef USE_TRANSMISSION
	uniform float transmission;
	uniform float thickness;
	uniform float attenuationDistance;
	uniform vec3 attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		uniform sampler2D transmissionMap;
	#endif
	#ifdef USE_THICKNESSMAP
		uniform sampler2D thicknessMap;
	#endif
	uniform vec2 transmissionSamplerSize;
	uniform sampler2D transmissionSamplerMap;
	uniform mat4 modelMatrix;
	uniform mat4 projectionMatrix;
	varying vec3 vWorldPosition;
	float w0( float a ) {
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - a + 3.0 ) - 3.0 ) + 1.0 );
	}
	float w1( float a ) {
		return ( 1.0 / 6.0 ) * ( a *  a * ( 3.0 * a - 6.0 ) + 4.0 );
	}
	float w2( float a ){
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - 3.0 * a + 3.0 ) + 3.0 ) + 1.0 );
	}
	float w3( float a ) {
		return ( 1.0 / 6.0 ) * ( a * a * a );
	}
	float g0( float a ) {
		return w0( a ) + w1( a );
	}
	float g1( float a ) {
		return w2( a ) + w3( a );
	}
	float h0( float a ) {
		return - 1.0 + w1( a ) / ( w0( a ) + w1( a ) );
	}
	float h1( float a ) {
		return 1.0 + w3( a ) / ( w2( a ) + w3( a ) );
	}
	vec4 bicubic( sampler2D tex, vec2 uv, vec4 texelSize, float lod ) {
		uv = uv * texelSize.zw + 0.5;
		vec2 iuv = floor( uv );
		vec2 fuv = fract( uv );
		float g0x = g0( fuv.x );
		float g1x = g1( fuv.x );
		float h0x = h0( fuv.x );
		float h1x = h1( fuv.x );
		float h0y = h0( fuv.y );
		float h1y = h1( fuv.y );
		vec2 p0 = ( vec2( iuv.x + h0x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p1 = ( vec2( iuv.x + h1x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p2 = ( vec2( iuv.x + h0x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		vec2 p3 = ( vec2( iuv.x + h1x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		return g0( fuv.y ) * ( g0x * textureLod( tex, p0, lod ) + g1x * textureLod( tex, p1, lod ) ) +
			g1( fuv.y ) * ( g0x * textureLod( tex, p2, lod ) + g1x * textureLod( tex, p3, lod ) );
	}
	vec4 textureBicubic( sampler2D sampler, vec2 uv, float lod ) {
		vec2 fLodSize = vec2( textureSize( sampler, int( lod ) ) );
		vec2 cLodSize = vec2( textureSize( sampler, int( lod + 1.0 ) ) );
		vec2 fLodSizeInv = 1.0 / fLodSize;
		vec2 cLodSizeInv = 1.0 / cLodSize;
		vec4 fSample = bicubic( sampler, uv, vec4( fLodSizeInv, fLodSize ), floor( lod ) );
		vec4 cSample = bicubic( sampler, uv, vec4( cLodSizeInv, cLodSize ), ceil( lod ) );
		return mix( fSample, cSample, fract( lod ) );
	}
	vec3 getVolumeTransmissionRay( const in vec3 n, const in vec3 v, const in float thickness, const in float ior, const in mat4 modelMatrix ) {
		vec3 refractionVector = refract( - v, normalize( n ), 1.0 / ior );
		vec3 modelScale;
		modelScale.x = length( vec3( modelMatrix[ 0 ].xyz ) );
		modelScale.y = length( vec3( modelMatrix[ 1 ].xyz ) );
		modelScale.z = length( vec3( modelMatrix[ 2 ].xyz ) );
		return normalize( refractionVector ) * thickness * modelScale;
	}
	float applyIorToRoughness( const in float roughness, const in float ior ) {
		return roughness * clamp( ior * 2.0 - 2.0, 0.0, 1.0 );
	}
	vec4 getTransmissionSample( const in vec2 fragCoord, const in float roughness, const in float ior ) {
		float lod = log2( transmissionSamplerSize.x ) * applyIorToRoughness( roughness, ior );
		return textureBicubic( transmissionSamplerMap, fragCoord.xy, lod );
	}
	vec3 volumeAttenuation( const in float transmissionDistance, const in vec3 attenuationColor, const in float attenuationDistance ) {
		if ( isinf( attenuationDistance ) ) {
			return vec3( 1.0 );
		} else {
			vec3 attenuationCoefficient = -log( attenuationColor ) / attenuationDistance;
			vec3 transmittance = exp( - attenuationCoefficient * transmissionDistance );			return transmittance;
		}
	}
	vec4 getIBLVolumeRefraction( const in vec3 n, const in vec3 v, const in float roughness, const in vec3 diffuseColor,
		const in vec3 specularColor, const in float specularF90, const in vec3 position, const in mat4 modelMatrix,
		const in mat4 viewMatrix, const in mat4 projMatrix, const in float dispersion, const in float ior, const in float thickness,
		const in vec3 attenuationColor, const in float attenuationDistance ) {
		vec4 transmittedLight;
		vec3 transmittance;
		#ifdef USE_DISPERSION
			float halfSpread = ( ior - 1.0 ) * 0.025 * dispersion;
			vec3 iors = vec3( ior - halfSpread, ior, ior + halfSpread );
			for ( int i = 0; i < 3; i ++ ) {
				vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, iors[ i ], modelMatrix );
				vec3 refractedRayExit = position + transmissionRay;
				vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
				vec2 refractionCoords = ndcPos.xy / ndcPos.w;
				refractionCoords += 1.0;
				refractionCoords /= 2.0;
				vec4 transmissionSample = getTransmissionSample( refractionCoords, roughness, iors[ i ] );
				transmittedLight[ i ] = transmissionSample[ i ];
				transmittedLight.a += transmissionSample.a;
				transmittance[ i ] = diffuseColor[ i ] * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance )[ i ];
			}
			transmittedLight.a /= 3.0;
		#else
			vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, ior, modelMatrix );
			vec3 refractedRayExit = position + transmissionRay;
			vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
			vec2 refractionCoords = ndcPos.xy / ndcPos.w;
			refractionCoords += 1.0;
			refractionCoords /= 2.0;
			transmittedLight = getTransmissionSample( refractionCoords, roughness, ior );
			transmittance = diffuseColor * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance );
		#endif
		vec3 attenuatedColor = transmittance * transmittedLight.rgb;
		vec3 F = EnvironmentBRDF( n, v, specularColor, specularF90, roughness );
		float transmittanceFactor = ( transmittance.r + transmittance.g + transmittance.b ) / 3.0;
		return vec4( ( 1.0 - F ) * attenuatedColor, 1.0 - ( 1.0 - transmittedLight.a ) * transmittanceFactor );
	}
#endif`,hl=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_SPECULARMAP
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,_l=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	uniform mat3 mapTransform;
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	uniform mat3 alphaMapTransform;
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	uniform mat3 lightMapTransform;
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	uniform mat3 aoMapTransform;
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	uniform mat3 bumpMapTransform;
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	uniform mat3 normalMapTransform;
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_DISPLACEMENTMAP
	uniform mat3 displacementMapTransform;
	varying vec2 vDisplacementMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	uniform mat3 emissiveMapTransform;
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	uniform mat3 metalnessMapTransform;
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	uniform mat3 roughnessMapTransform;
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	uniform mat3 anisotropyMapTransform;
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	uniform mat3 clearcoatMapTransform;
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform mat3 clearcoatNormalMapTransform;
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform mat3 clearcoatRoughnessMapTransform;
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	uniform mat3 sheenColorMapTransform;
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	uniform mat3 sheenRoughnessMapTransform;
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	uniform mat3 iridescenceMapTransform;
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform mat3 iridescenceThicknessMapTransform;
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SPECULARMAP
	uniform mat3 specularMapTransform;
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	uniform mat3 specularColorMapTransform;
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	uniform mat3 specularIntensityMapTransform;
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,ml=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	vUv = vec3( uv, 1 ).xy;
#endif
#ifdef USE_MAP
	vMapUv = ( mapTransform * vec3( MAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ALPHAMAP
	vAlphaMapUv = ( alphaMapTransform * vec3( ALPHAMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_LIGHTMAP
	vLightMapUv = ( lightMapTransform * vec3( LIGHTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_AOMAP
	vAoMapUv = ( aoMapTransform * vec3( AOMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_BUMPMAP
	vBumpMapUv = ( bumpMapTransform * vec3( BUMPMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_NORMALMAP
	vNormalMapUv = ( normalMapTransform * vec3( NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DISPLACEMENTMAP
	vDisplacementMapUv = ( displacementMapTransform * vec3( DISPLACEMENTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_EMISSIVEMAP
	vEmissiveMapUv = ( emissiveMapTransform * vec3( EMISSIVEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_METALNESSMAP
	vMetalnessMapUv = ( metalnessMapTransform * vec3( METALNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ROUGHNESSMAP
	vRoughnessMapUv = ( roughnessMapTransform * vec3( ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ANISOTROPYMAP
	vAnisotropyMapUv = ( anisotropyMapTransform * vec3( ANISOTROPYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOATMAP
	vClearcoatMapUv = ( clearcoatMapTransform * vec3( CLEARCOATMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	vClearcoatNormalMapUv = ( clearcoatNormalMapTransform * vec3( CLEARCOAT_NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	vClearcoatRoughnessMapUv = ( clearcoatRoughnessMapTransform * vec3( CLEARCOAT_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCEMAP
	vIridescenceMapUv = ( iridescenceMapTransform * vec3( IRIDESCENCEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	vIridescenceThicknessMapUv = ( iridescenceThicknessMapTransform * vec3( IRIDESCENCE_THICKNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_COLORMAP
	vSheenColorMapUv = ( sheenColorMapTransform * vec3( SHEEN_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	vSheenRoughnessMapUv = ( sheenRoughnessMapTransform * vec3( SHEEN_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULARMAP
	vSpecularMapUv = ( specularMapTransform * vec3( SPECULARMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_COLORMAP
	vSpecularColorMapUv = ( specularColorMapTransform * vec3( SPECULAR_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	vSpecularIntensityMapUv = ( specularIntensityMapTransform * vec3( SPECULAR_INTENSITYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_TRANSMISSIONMAP
	vTransmissionMapUv = ( transmissionMapTransform * vec3( TRANSMISSIONMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_THICKNESSMAP
	vThicknessMapUv = ( thicknessMapTransform * vec3( THICKNESSMAP_UV, 1 ) ).xy;
#endif`,gl=`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`;const vl=`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,El=`uniform sampler2D t2D;
uniform float backgroundIntensity;
varying vec2 vUv;
void main() {
	vec4 texColor = texture2D( t2D, vUv );
	#ifdef DECODE_VIDEO_TEXTURE
		texColor = vec4( mix( pow( texColor.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), texColor.rgb * 0.0773993808, vec3( lessThanEqual( texColor.rgb, vec3( 0.04045 ) ) ) ), texColor.w );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Sl=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,Ml=`#ifdef ENVMAP_TYPE_CUBE
	uniform samplerCube envMap;
#elif defined( ENVMAP_TYPE_CUBE_UV )
	uniform sampler2D envMap;
#endif
uniform float flipEnvMap;
uniform float backgroundBlurriness;
uniform float backgroundIntensity;
uniform mat3 backgroundRotation;
varying vec3 vWorldDirection;
#include <cube_uv_reflection_fragment>
void main() {
	#ifdef ENVMAP_TYPE_CUBE
		vec4 texColor = textureCube( envMap, backgroundRotation * vec3( flipEnvMap * vWorldDirection.x, vWorldDirection.yz ) );
	#elif defined( ENVMAP_TYPE_CUBE_UV )
		vec4 texColor = textureCubeUV( envMap, backgroundRotation * vWorldDirection, backgroundBlurriness );
	#else
		vec4 texColor = vec4( 0.0, 0.0, 0.0, 1.0 );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Tl=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,xl=`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Al=`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
varying vec2 vHighPrecisionZW;
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vHighPrecisionZW = gl_Position.zw;
}`,Rl=`#if DEPTH_PACKING == 3200
	uniform float opacity;
#endif
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
varying vec2 vHighPrecisionZW;
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#if DEPTH_PACKING == 3200
		diffuseColor.a = opacity;
	#endif
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <logdepthbuf_fragment>
	float fragCoordZ = 0.5 * vHighPrecisionZW[0] / vHighPrecisionZW[1] + 0.5;
	#if DEPTH_PACKING == 3200
		gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );
	#elif DEPTH_PACKING == 3201
		gl_FragColor = packDepthToRGBA( fragCoordZ );
	#elif DEPTH_PACKING == 3202
		gl_FragColor = vec4( packDepthToRGB( fragCoordZ ), 1.0 );
	#elif DEPTH_PACKING == 3203
		gl_FragColor = vec4( packDepthToRG( fragCoordZ ), 0.0, 1.0 );
	#endif
}`,bl=`#define DISTANCE
varying vec3 vWorldPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <worldpos_vertex>
	#include <clipping_planes_vertex>
	vWorldPosition = worldPosition.xyz;
}`,Cl=`#define DISTANCE
uniform vec3 referencePosition;
uniform float nearDistance;
uniform float farDistance;
varying vec3 vWorldPosition;
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <clipping_planes_pars_fragment>
void main () {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	float dist = length( vWorldPosition - referencePosition );
	dist = ( dist - nearDistance ) / ( farDistance - nearDistance );
	dist = saturate( dist );
	gl_FragColor = packDepthToRGBA( dist );
}`,Pl=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,Dl=`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Ll=`uniform float scale;
attribute float lineDistance;
varying float vLineDistance;
#include <common>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	vLineDistance = scale * lineDistance;
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,Ul=`uniform vec3 diffuse;
uniform float opacity;
uniform float dashSize;
uniform float totalSize;
varying float vLineDistance;
#include <common>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	if ( mod( vLineDistance, totalSize ) > dashSize ) {
		discard;
	}
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,wl=`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#if defined ( USE_ENVMAP ) || defined ( USE_SKINNING )
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinbase_vertex>
		#include <skinnormal_vertex>
		#include <defaultnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <fog_vertex>
}`,yl=`uniform vec3 diffuse;
uniform float opacity;
#ifndef FLAT_SHADED
	varying vec3 vNormal;
#endif
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		reflectedLight.indirectDiffuse += lightMapTexel.rgb * lightMapIntensity * RECIPROCAL_PI;
	#else
		reflectedLight.indirectDiffuse += vec3( 1.0 );
	#endif
	#include <aomap_fragment>
	reflectedLight.indirectDiffuse *= diffuseColor.rgb;
	vec3 outgoingLight = reflectedLight.indirectDiffuse;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Il=`#define LAMBERT
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,Nl=`#define LAMBERT
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_lambert_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_lambert_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Ol=`#define MATCAP
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <displacementmap_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
	vViewPosition = - mvPosition.xyz;
}`,Fl=`#define MATCAP
uniform vec3 diffuse;
uniform float opacity;
uniform sampler2D matcap;
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	vec3 viewDir = normalize( vViewPosition );
	vec3 x = normalize( vec3( viewDir.z, 0.0, - viewDir.x ) );
	vec3 y = cross( viewDir, x );
	vec2 uv = vec2( dot( x, normal ), dot( y, normal ) ) * 0.495 + 0.5;
	#ifdef USE_MATCAP
		vec4 matcapColor = texture2D( matcap, uv );
	#else
		vec4 matcapColor = vec4( vec3( mix( 0.2, 0.8, uv.y ) ), 1.0 );
	#endif
	vec3 outgoingLight = diffuseColor.rgb * matcapColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Bl=`#define NORMAL
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	vViewPosition = - mvPosition.xyz;
#endif
}`,Hl=`#define NORMAL
uniform float opacity;
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <packing>
#include <uv_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 0.0, 0.0, 0.0, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	gl_FragColor = vec4( packNormalToRGB( normal ), diffuseColor.a );
	#ifdef OPAQUE
		gl_FragColor.a = 1.0;
	#endif
}`,Gl=`#define PHONG
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,Vl=`#define PHONG
uniform vec3 diffuse;
uniform vec3 emissive;
uniform vec3 specular;
uniform float shininess;
uniform float opacity;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_phong_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_phong_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + reflectedLight.directSpecular + reflectedLight.indirectSpecular + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,kl=`#define STANDARD
varying vec3 vViewPosition;
#ifdef USE_TRANSMISSION
	varying vec3 vWorldPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
#ifdef USE_TRANSMISSION
	vWorldPosition = worldPosition.xyz;
#endif
}`,zl=`#define STANDARD
#ifdef PHYSICAL
	#define IOR
	#define USE_SPECULAR
#endif
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float roughness;
uniform float metalness;
uniform float opacity;
#ifdef IOR
	uniform float ior;
#endif
#ifdef USE_SPECULAR
	uniform float specularIntensity;
	uniform vec3 specularColor;
	#ifdef USE_SPECULAR_COLORMAP
		uniform sampler2D specularColorMap;
	#endif
	#ifdef USE_SPECULAR_INTENSITYMAP
		uniform sampler2D specularIntensityMap;
	#endif
#endif
#ifdef USE_CLEARCOAT
	uniform float clearcoat;
	uniform float clearcoatRoughness;
#endif
#ifdef USE_DISPERSION
	uniform float dispersion;
#endif
#ifdef USE_IRIDESCENCE
	uniform float iridescence;
	uniform float iridescenceIOR;
	uniform float iridescenceThicknessMinimum;
	uniform float iridescenceThicknessMaximum;
#endif
#ifdef USE_SHEEN
	uniform vec3 sheenColor;
	uniform float sheenRoughness;
	#ifdef USE_SHEEN_COLORMAP
		uniform sampler2D sheenColorMap;
	#endif
	#ifdef USE_SHEEN_ROUGHNESSMAP
		uniform sampler2D sheenRoughnessMap;
	#endif
#endif
#ifdef USE_ANISOTROPY
	uniform vec2 anisotropyVector;
	#ifdef USE_ANISOTROPYMAP
		uniform sampler2D anisotropyMap;
	#endif
#endif
varying vec3 vViewPosition;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <iridescence_fragment>
#include <cube_uv_reflection_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_physical_pars_fragment>
#include <transmission_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <clearcoat_pars_fragment>
#include <iridescence_pars_fragment>
#include <roughnessmap_pars_fragment>
#include <metalnessmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <roughnessmap_fragment>
	#include <metalnessmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <clearcoat_normal_fragment_begin>
	#include <clearcoat_normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_physical_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
	vec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
	#include <transmission_fragment>
	vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;
	#ifdef USE_SHEEN
		float sheenEnergyComp = 1.0 - 0.157 * max3( material.sheenColor );
		outgoingLight = outgoingLight * sheenEnergyComp + sheenSpecularDirect + sheenSpecularIndirect;
	#endif
	#ifdef USE_CLEARCOAT
		float dotNVcc = saturate( dot( geometryClearcoatNormal, geometryViewDir ) );
		vec3 Fcc = F_Schlick( material.clearcoatF0, material.clearcoatF90, dotNVcc );
		outgoingLight = outgoingLight * ( 1.0 - material.clearcoat * Fcc ) + ( clearcoatSpecularDirect + clearcoatSpecularIndirect ) * material.clearcoat;
	#endif
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Wl=`#define TOON
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,Xl=`#define TOON
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <gradientmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_toon_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_toon_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Yl=`uniform float size;
uniform float scale;
#include <common>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
#ifdef USE_POINTS_UV
	varying vec2 vUv;
	uniform mat3 uvTransform;
#endif
void main() {
	#ifdef USE_POINTS_UV
		vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	#endif
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	gl_PointSize = size;
	#ifdef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) gl_PointSize *= ( scale / - mvPosition.z );
	#endif
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <fog_vertex>
}`,Kl=`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <color_pars_fragment>
#include <map_particle_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_particle_fragment>
	#include <color_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,ql=`#include <common>
#include <batching_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <shadowmap_pars_vertex>
void main() {
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,Zl=`uniform vec3 color;
uniform float opacity;
#include <common>
#include <packing>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <logdepthbuf_pars_fragment>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
void main() {
	#include <logdepthbuf_fragment>
	gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`,$l=`uniform float rotation;
uniform vec2 center;
#include <common>
#include <uv_pars_vertex>
#include <fog_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	vec4 mvPosition = modelViewMatrix[ 3 ];
	vec2 scale = vec2( length( modelMatrix[ 0 ].xyz ), length( modelMatrix[ 1 ].xyz ) );
	#ifndef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) scale *= - mvPosition.z;
	#endif
	vec2 alignedPosition = ( position.xy - ( center - vec2( 0.5 ) ) ) * scale;
	vec2 rotatedPosition;
	rotatedPosition.x = cos( rotation ) * alignedPosition.x - sin( rotation ) * alignedPosition.y;
	rotatedPosition.y = sin( rotation ) * alignedPosition.x + cos( rotation ) * alignedPosition.y;
	mvPosition.xy += rotatedPosition;
	gl_Position = projectionMatrix * mvPosition;
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,jl=`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`,De={alphahash_fragment:Eo,alphahash_pars_fragment:So,alphamap_fragment:Mo,alphamap_pars_fragment:To,alphatest_fragment:xo,alphatest_pars_fragment:Ao,aomap_fragment:Ro,aomap_pars_fragment:bo,batching_pars_vertex:Co,batching_vertex:Po,begin_vertex:Do,beginnormal_vertex:Lo,bsdfs:Uo,iridescence_fragment:wo,bumpmap_pars_fragment:yo,clipping_planes_fragment:Io,clipping_planes_pars_fragment:No,clipping_planes_pars_vertex:Oo,clipping_planes_vertex:Fo,color_fragment:Bo,color_pars_fragment:Ho,color_pars_vertex:Go,color_vertex:Vo,common:ko,cube_uv_reflection_fragment:zo,defaultnormal_vertex:Wo,displacementmap_pars_vertex:Xo,displacementmap_vertex:Yo,emissivemap_fragment:Ko,emissivemap_pars_fragment:qo,colorspace_fragment:Zo,colorspace_pars_fragment:$o,envmap_fragment:jo,envmap_common_pars_fragment:Qo,envmap_pars_fragment:Jo,envmap_pars_vertex:es,envmap_physical_pars_fragment:ds,envmap_vertex:ts,fog_vertex:ns,fog_pars_vertex:is,fog_fragment:as,fog_pars_fragment:rs,gradientmap_pars_fragment:os,lightmap_pars_fragment:ss,lights_lambert_fragment:ls,lights_lambert_pars_fragment:cs,lights_pars_begin:fs,lights_toon_fragment:us,lights_toon_pars_fragment:ps,lights_phong_fragment:hs,lights_phong_pars_fragment:_s,lights_physical_fragment:ms,lights_physical_pars_fragment:gs,lights_fragment_begin:vs,lights_fragment_maps:Es,lights_fragment_end:Ss,logdepthbuf_fragment:Ms,logdepthbuf_pars_fragment:Ts,logdepthbuf_pars_vertex:xs,logdepthbuf_vertex:As,map_fragment:Rs,map_pars_fragment:bs,map_particle_fragment:Cs,map_particle_pars_fragment:Ps,metalnessmap_fragment:Ds,metalnessmap_pars_fragment:Ls,morphinstance_vertex:Us,morphcolor_vertex:ws,morphnormal_vertex:ys,morphtarget_pars_vertex:Is,morphtarget_vertex:Ns,normal_fragment_begin:Os,normal_fragment_maps:Fs,normal_pars_fragment:Bs,normal_pars_vertex:Hs,normal_vertex:Gs,normalmap_pars_fragment:Vs,clearcoat_normal_fragment_begin:ks,clearcoat_normal_fragment_maps:zs,clearcoat_pars_fragment:Ws,iridescence_pars_fragment:Xs,opaque_fragment:Ys,packing:Ks,premultiplied_alpha_fragment:qs,project_vertex:Zs,dithering_fragment:$s,dithering_pars_fragment:js,roughnessmap_fragment:Qs,roughnessmap_pars_fragment:Js,shadowmap_pars_fragment:el,shadowmap_pars_vertex:tl,shadowmap_vertex:nl,shadowmask_pars_fragment:il,skinbase_vertex:al,skinning_pars_vertex:rl,skinning_vertex:ol,skinnormal_vertex:sl,specularmap_fragment:ll,specularmap_pars_fragment:cl,tonemapping_fragment:fl,tonemapping_pars_fragment:dl,transmission_fragment:ul,transmission_pars_fragment:pl,uv_pars_fragment:hl,uv_pars_vertex:_l,uv_vertex:ml,worldpos_vertex:gl,background_vert:vl,background_frag:El,backgroundCube_vert:Sl,backgroundCube_frag:Ml,cube_vert:Tl,cube_frag:xl,depth_vert:Al,depth_frag:Rl,distanceRGBA_vert:bl,distanceRGBA_frag:Cl,equirect_vert:Pl,equirect_frag:Dl,linedashed_vert:Ll,linedashed_frag:Ul,meshbasic_vert:wl,meshbasic_frag:yl,meshlambert_vert:Il,meshlambert_frag:Nl,meshmatcap_vert:Ol,meshmatcap_frag:Fl,meshnormal_vert:Bl,meshnormal_frag:Hl,meshphong_vert:Gl,meshphong_frag:Vl,meshphysical_vert:kl,meshphysical_frag:zl,meshtoon_vert:Wl,meshtoon_frag:Xl,points_vert:Yl,points_frag:Kl,shadow_vert:ql,shadow_frag:Zl,sprite_vert:$l,sprite_frag:jl},ee={common:{diffuse:{value:new $e(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new Be},alphaMap:{value:null},alphaMapTransform:{value:new Be},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new Be}},envmap:{envMap:{value:null},envMapRotation:{value:new Be},flipEnvMap:{value:-1},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new Be}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new Be}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new Be},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new Be},normalScale:{value:new qe(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new Be},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new Be}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new Be}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new Be}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new $e(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMap:{value:[]},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotShadowMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMap:{value:[]},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null}},points:{diffuse:{value:new $e(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new Be},alphaTest:{value:0},uvTransform:{value:new Be}},sprite:{diffuse:{value:new $e(16777215)},opacity:{value:1},center:{value:new qe(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new Be},alphaMap:{value:null},alphaMapTransform:{value:new Be},alphaTest:{value:0}}},Mt={basic:{uniforms:ut([ee.common,ee.specularmap,ee.envmap,ee.aomap,ee.lightmap,ee.fog]),vertexShader:De.meshbasic_vert,fragmentShader:De.meshbasic_frag},lambert:{uniforms:ut([ee.common,ee.specularmap,ee.envmap,ee.aomap,ee.lightmap,ee.emissivemap,ee.bumpmap,ee.normalmap,ee.displacementmap,ee.fog,ee.lights,{emissive:{value:new $e(0)}}]),vertexShader:De.meshlambert_vert,fragmentShader:De.meshlambert_frag},phong:{uniforms:ut([ee.common,ee.specularmap,ee.envmap,ee.aomap,ee.lightmap,ee.emissivemap,ee.bumpmap,ee.normalmap,ee.displacementmap,ee.fog,ee.lights,{emissive:{value:new $e(0)},specular:{value:new $e(1118481)},shininess:{value:30}}]),vertexShader:De.meshphong_vert,fragmentShader:De.meshphong_frag},standard:{uniforms:ut([ee.common,ee.envmap,ee.aomap,ee.lightmap,ee.emissivemap,ee.bumpmap,ee.normalmap,ee.displacementmap,ee.roughnessmap,ee.metalnessmap,ee.fog,ee.lights,{emissive:{value:new $e(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:De.meshphysical_vert,fragmentShader:De.meshphysical_frag},toon:{uniforms:ut([ee.common,ee.aomap,ee.lightmap,ee.emissivemap,ee.bumpmap,ee.normalmap,ee.displacementmap,ee.gradientmap,ee.fog,ee.lights,{emissive:{value:new $e(0)}}]),vertexShader:De.meshtoon_vert,fragmentShader:De.meshtoon_frag},matcap:{uniforms:ut([ee.common,ee.bumpmap,ee.normalmap,ee.displacementmap,ee.fog,{matcap:{value:null}}]),vertexShader:De.meshmatcap_vert,fragmentShader:De.meshmatcap_frag},points:{uniforms:ut([ee.points,ee.fog]),vertexShader:De.points_vert,fragmentShader:De.points_frag},dashed:{uniforms:ut([ee.common,ee.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:De.linedashed_vert,fragmentShader:De.linedashed_frag},depth:{uniforms:ut([ee.common,ee.displacementmap]),vertexShader:De.depth_vert,fragmentShader:De.depth_frag},normal:{uniforms:ut([ee.common,ee.bumpmap,ee.normalmap,ee.displacementmap,{opacity:{value:1}}]),vertexShader:De.meshnormal_vert,fragmentShader:De.meshnormal_frag},sprite:{uniforms:ut([ee.sprite,ee.fog]),vertexShader:De.sprite_vert,fragmentShader:De.sprite_frag},background:{uniforms:{uvTransform:{value:new Be},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:De.background_vert,fragmentShader:De.background_frag},backgroundCube:{uniforms:{envMap:{value:null},flipEnvMap:{value:-1},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new Be}},vertexShader:De.backgroundCube_vert,fragmentShader:De.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:De.cube_vert,fragmentShader:De.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:De.equirect_vert,fragmentShader:De.equirect_frag},distanceRGBA:{uniforms:ut([ee.common,ee.displacementmap,{referencePosition:{value:new Ue},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:De.distanceRGBA_vert,fragmentShader:De.distanceRGBA_frag},shadow:{uniforms:ut([ee.lights,ee.fog,{color:{value:new $e(0)},opacity:{value:1}}]),vertexShader:De.shadow_vert,fragmentShader:De.shadow_frag}};Mt.physical={uniforms:ut([Mt.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new Be},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new Be},clearcoatNormalScale:{value:new qe(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new Be},dispersion:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new Be},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new Be},sheen:{value:0},sheenColor:{value:new $e(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new Be},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new Be},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new Be},transmissionSamplerSize:{value:new qe},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new Be},attenuationDistance:{value:0},attenuationColor:{value:new $e(0)},specularColor:{value:new $e(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new Be},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new Be},anisotropyVector:{value:new qe},anisotropyMap:{value:null},anisotropyMapTransform:{value:new Be}}]),vertexShader:De.meshphysical_vert,fragmentShader:De.meshphysical_frag};const ln={r:0,b:0,g:0},Lt=new La,Ql=new Xt;function Jl(e,n,t,i,s,r,h){const d=new $e(0);let b=r===!0?0:1,S,U,T=null,v=0,A=null;function O(x){let m=x.isScene===!0?x.background:null;return m&&m.isTexture&&(m=(x.backgroundBlurriness>0?t:n).get(m)),m}function D(x){let m=!1;const G=O(x);G===null?a(d,b):G&&G.isColor&&(a(G,1),m=!0);const P=e.xr.getEnvironmentBlendMode();P==="additive"?i.buffers.color.setClear(0,0,0,1,h):P==="alpha-blend"&&i.buffers.color.setClear(0,0,0,0,h),(e.autoClear||m)&&(i.buffers.depth.setTest(!0),i.buffers.depth.setMask(!0),i.buffers.color.setMask(!0),e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil))}function c(x,m){const G=O(m);G&&(G.isCubeTexture||G.mapping===Tn)?(U===void 0&&(U=new bt(new Da(1,1,1),new Ft({name:"BackgroundCubeMaterial",uniforms:Oi(Mt.backgroundCube.uniforms),vertexShader:Mt.backgroundCube.vertexShader,fragmentShader:Mt.backgroundCube.fragmentShader,side:vt,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),U.geometry.deleteAttribute("normal"),U.geometry.deleteAttribute("uv"),U.onBeforeRender=function(P,I,H){this.matrixWorld.copyPosition(H.matrixWorld)},Object.defineProperty(U.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),s.update(U)),Lt.copy(m.backgroundRotation),Lt.x*=-1,Lt.y*=-1,Lt.z*=-1,G.isCubeTexture&&G.isRenderTargetTexture===!1&&(Lt.y*=-1,Lt.z*=-1),U.material.uniforms.envMap.value=G,U.material.uniforms.flipEnvMap.value=G.isCubeTexture&&G.isRenderTargetTexture===!1?-1:1,U.material.uniforms.backgroundBlurriness.value=m.backgroundBlurriness,U.material.uniforms.backgroundIntensity.value=m.backgroundIntensity,U.material.uniforms.backgroundRotation.value.setFromMatrix4(Ql.makeRotationFromEuler(Lt)),U.material.toneMapped=it.getTransfer(G.colorSpace)!==Ke,(T!==G||v!==G.version||A!==e.toneMapping)&&(U.material.needsUpdate=!0,T=G,v=G.version,A=e.toneMapping),U.layers.enableAll(),x.unshift(U,U.geometry,U.material,0,0,null)):G&&G.isTexture&&(S===void 0&&(S=new bt(new Ta(2,2),new Ft({name:"BackgroundMaterial",uniforms:Oi(Mt.background.uniforms),vertexShader:Mt.background.vertexShader,fragmentShader:Mt.background.fragmentShader,side:en,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),S.geometry.deleteAttribute("normal"),Object.defineProperty(S.material,"map",{get:function(){return this.uniforms.t2D.value}}),s.update(S)),S.material.uniforms.t2D.value=G,S.material.uniforms.backgroundIntensity.value=m.backgroundIntensity,S.material.toneMapped=it.getTransfer(G.colorSpace)!==Ke,G.matrixAutoUpdate===!0&&G.updateMatrix(),S.material.uniforms.uvTransform.value.copy(G.matrix),(T!==G||v!==G.version||A!==e.toneMapping)&&(S.material.needsUpdate=!0,T=G,v=G.version,A=e.toneMapping),S.layers.enableAll(),x.unshift(S,S.geometry,S.material,0,0,null))}function a(x,m){x.getRGB(ln,Pa(e)),i.buffers.color.setClear(ln.r,ln.g,ln.b,m,h)}function L(){U!==void 0&&(U.geometry.dispose(),U.material.dispose(),U=void 0),S!==void 0&&(S.geometry.dispose(),S.material.dispose(),S=void 0)}return{getClearColor:function(){return d},setClearColor:function(x,m=1){d.set(x),b=m,a(d,b)},getClearAlpha:function(){return b},setClearAlpha:function(x){b=x,a(d,b)},render:D,addToRenderList:c,dispose:L}}function ec(e,n){const t=e.getParameter(e.MAX_VERTEX_ATTRIBS),i={},s=v(null);let r=s,h=!1;function d(f,R,K,V,Y){let j=!1;const W=T(V,K,R);r!==W&&(r=W,S(r.object)),j=A(f,V,K,Y),j&&O(f,V,K,Y),Y!==null&&n.update(Y,e.ELEMENT_ARRAY_BUFFER),(j||h)&&(h=!1,m(f,R,K,V),Y!==null&&e.bindBuffer(e.ELEMENT_ARRAY_BUFFER,n.get(Y).buffer))}function b(){return e.createVertexArray()}function S(f){return e.bindVertexArray(f)}function U(f){return e.deleteVertexArray(f)}function T(f,R,K){const V=K.wireframe===!0;let Y=i[f.id];Y===void 0&&(Y={},i[f.id]=Y);let j=Y[R.id];j===void 0&&(j={},Y[R.id]=j);let W=j[V];return W===void 0&&(W=v(b()),j[V]=W),W}function v(f){const R=[],K=[],V=[];for(let Y=0;Y<t;Y++)R[Y]=0,K[Y]=0,V[Y]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:R,enabledAttributes:K,attributeDivisors:V,object:f,attributes:{},index:null}}function A(f,R,K,V){const Y=r.attributes,j=R.attributes;let W=0;const J=K.getAttributes();for(const F in J)if(J[F].location>=0){const Se=Y[F];let Le=j[F];if(Le===void 0&&(F==="instanceMatrix"&&f.instanceMatrix&&(Le=f.instanceMatrix),F==="instanceColor"&&f.instanceColor&&(Le=f.instanceColor)),Se===void 0||Se.attribute!==Le||Le&&Se.data!==Le.data)return!0;W++}return r.attributesNum!==W||r.index!==V}function O(f,R,K,V){const Y={},j=R.attributes;let W=0;const J=K.getAttributes();for(const F in J)if(J[F].location>=0){let Se=j[F];Se===void 0&&(F==="instanceMatrix"&&f.instanceMatrix&&(Se=f.instanceMatrix),F==="instanceColor"&&f.instanceColor&&(Se=f.instanceColor));const Le={};Le.attribute=Se,Se&&Se.data&&(Le.data=Se.data),Y[F]=Le,W++}r.attributes=Y,r.attributesNum=W,r.index=V}function D(){const f=r.newAttributes;for(let R=0,K=f.length;R<K;R++)f[R]=0}function c(f){a(f,0)}function a(f,R){const K=r.newAttributes,V=r.enabledAttributes,Y=r.attributeDivisors;K[f]=1,V[f]===0&&(e.enableVertexAttribArray(f),V[f]=1),Y[f]!==R&&(e.vertexAttribDivisor(f,R),Y[f]=R)}function L(){const f=r.newAttributes,R=r.enabledAttributes;for(let K=0,V=R.length;K<V;K++)R[K]!==f[K]&&(e.disableVertexAttribArray(K),R[K]=0)}function x(f,R,K,V,Y,j,W){W===!0?e.vertexAttribIPointer(f,R,K,Y,j):e.vertexAttribPointer(f,R,K,V,Y,j)}function m(f,R,K,V){D();const Y=V.attributes,j=K.getAttributes(),W=R.defaultAttributeValues;for(const J in j){const F=j[J];if(F.location>=0){let he=Y[J];if(he===void 0&&(J==="instanceMatrix"&&f.instanceMatrix&&(he=f.instanceMatrix),J==="instanceColor"&&f.instanceColor&&(he=f.instanceColor)),he!==void 0){const Se=he.normalized,Le=he.itemSize,Ge=n.get(he);if(Ge===void 0)continue;const Qe=Ge.buffer,z=Ge.type,Q=Ge.bytesPerElement,de=z===e.INT||z===e.UNSIGNED_INT||he.gpuType===xa;if(he.isInterleavedBufferAttribute){const ne=he.data,ve=ne.stride,He=he.offset;if(ne.isInstancedInterleavedBuffer){for(let xe=0;xe<F.locationSize;xe++)a(F.location+xe,ne.meshPerAttribute);f.isInstancedMesh!==!0&&V._maxInstanceCount===void 0&&(V._maxInstanceCount=ne.meshPerAttribute*ne.count)}else for(let xe=0;xe<F.locationSize;xe++)c(F.location+xe);e.bindBuffer(e.ARRAY_BUFFER,Qe);for(let xe=0;xe<F.locationSize;xe++)x(F.location+xe,Le/F.locationSize,z,Se,ve*Q,(He+Le/F.locationSize*xe)*Q,de)}else{if(he.isInstancedBufferAttribute){for(let ne=0;ne<F.locationSize;ne++)a(F.location+ne,he.meshPerAttribute);f.isInstancedMesh!==!0&&V._maxInstanceCount===void 0&&(V._maxInstanceCount=he.meshPerAttribute*he.count)}else for(let ne=0;ne<F.locationSize;ne++)c(F.location+ne);e.bindBuffer(e.ARRAY_BUFFER,Qe);for(let ne=0;ne<F.locationSize;ne++)x(F.location+ne,Le/F.locationSize,z,Se,Le*Q,Le/F.locationSize*ne*Q,de)}}else if(W!==void 0){const Se=W[J];if(Se!==void 0)switch(Se.length){case 2:e.vertexAttrib2fv(F.location,Se);break;case 3:e.vertexAttrib3fv(F.location,Se);break;case 4:e.vertexAttrib4fv(F.location,Se);break;default:e.vertexAttrib1fv(F.location,Se)}}}}L()}function G(){H();for(const f in i){const R=i[f];for(const K in R){const V=R[K];for(const Y in V)U(V[Y].object),delete V[Y];delete R[K]}delete i[f]}}function P(f){if(i[f.id]===void 0)return;const R=i[f.id];for(const K in R){const V=R[K];for(const Y in V)U(V[Y].object),delete V[Y];delete R[K]}delete i[f.id]}function I(f){for(const R in i){const K=i[R];if(K[f.id]===void 0)continue;const V=K[f.id];for(const Y in V)U(V[Y].object),delete V[Y];delete K[f.id]}}function H(){p(),h=!0,r!==s&&(r=s,S(r.object))}function p(){s.geometry=null,s.program=null,s.wireframe=!1}return{setup:d,reset:H,resetDefaultState:p,dispose:G,releaseStatesOfGeometry:P,releaseStatesOfProgram:I,initAttributes:D,enableAttribute:c,disableUnusedAttributes:L}}function tc(e,n,t){let i;function s(S){i=S}function r(S,U){e.drawArrays(i,S,U),t.update(U,i,1)}function h(S,U,T){T!==0&&(e.drawArraysInstanced(i,S,U,T),t.update(U,i,T))}function d(S,U,T){if(T===0)return;n.get("WEBGL_multi_draw").multiDrawArraysWEBGL(i,S,0,U,0,T);let A=0;for(let O=0;O<T;O++)A+=U[O];t.update(A,i,1)}function b(S,U,T,v){if(T===0)return;const A=n.get("WEBGL_multi_draw");if(A===null)for(let O=0;O<S.length;O++)h(S[O],U[O],v[O]);else{A.multiDrawArraysInstancedWEBGL(i,S,0,U,0,v,0,T);let O=0;for(let D=0;D<T;D++)O+=U[D]*v[D];t.update(O,i,1)}}this.setMode=s,this.render=r,this.renderInstances=h,this.renderMultiDraw=d,this.renderMultiDrawInstances=b}function nc(e,n,t,i){let s;function r(){if(s!==void 0)return s;if(n.has("EXT_texture_filter_anisotropic")===!0){const I=n.get("EXT_texture_filter_anisotropic");s=e.getParameter(I.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else s=0;return s}function h(I){return!(I!==Rt&&i.convert(I)!==e.getParameter(e.IMPLEMENTATION_COLOR_READ_FORMAT))}function d(I){const H=I===Sn&&(n.has("EXT_color_buffer_half_float")||n.has("EXT_color_buffer_float"));return!(I!==Ot&&i.convert(I)!==e.getParameter(e.IMPLEMENTATION_COLOR_READ_TYPE)&&I!==It&&!H)}function b(I){if(I==="highp"){if(e.getShaderPrecisionFormat(e.VERTEX_SHADER,e.HIGH_FLOAT).precision>0&&e.getShaderPrecisionFormat(e.FRAGMENT_SHADER,e.HIGH_FLOAT).precision>0)return"highp";I="mediump"}return I==="mediump"&&e.getShaderPrecisionFormat(e.VERTEX_SHADER,e.MEDIUM_FLOAT).precision>0&&e.getShaderPrecisionFormat(e.FRAGMENT_SHADER,e.MEDIUM_FLOAT).precision>0?"mediump":"lowp"}let S=t.precision!==void 0?t.precision:"highp";const U=b(S);U!==S&&(console.warn("THREE.WebGLRenderer:",S,"not supported, using",U,"instead."),S=U);const T=t.logarithmicDepthBuffer===!0,v=t.reverseDepthBuffer===!0&&n.has("EXT_clip_control"),A=e.getParameter(e.MAX_TEXTURE_IMAGE_UNITS),O=e.getParameter(e.MAX_VERTEX_TEXTURE_IMAGE_UNITS),D=e.getParameter(e.MAX_TEXTURE_SIZE),c=e.getParameter(e.MAX_CUBE_MAP_TEXTURE_SIZE),a=e.getParameter(e.MAX_VERTEX_ATTRIBS),L=e.getParameter(e.MAX_VERTEX_UNIFORM_VECTORS),x=e.getParameter(e.MAX_VARYING_VECTORS),m=e.getParameter(e.MAX_FRAGMENT_UNIFORM_VECTORS),G=O>0,P=e.getParameter(e.MAX_SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:r,getMaxPrecision:b,textureFormatReadable:h,textureTypeReadable:d,precision:S,logarithmicDepthBuffer:T,reverseDepthBuffer:v,maxTextures:A,maxVertexTextures:O,maxTextureSize:D,maxCubemapSize:c,maxAttributes:a,maxVertexUniforms:L,maxVaryings:x,maxFragmentUniforms:m,vertexTextures:G,maxSamples:P}}function ic(e){const n=this;let t=null,i=0,s=!1,r=!1;const h=new ma,d=new Be,b={value:null,needsUpdate:!1};this.uniform=b,this.numPlanes=0,this.numIntersection=0,this.init=function(T,v){const A=T.length!==0||v||i!==0||s;return s=v,i=T.length,A},this.beginShadows=function(){r=!0,U(null)},this.endShadows=function(){r=!1},this.setGlobalState=function(T,v){t=U(T,v,0)},this.setState=function(T,v,A){const O=T.clippingPlanes,D=T.clipIntersection,c=T.clipShadows,a=e.get(T);if(!s||O===null||O.length===0||r&&!c)r?U(null):S();else{const L=r?0:i,x=L*4;let m=a.clippingState||null;b.value=m,m=U(O,v,x,A);for(let G=0;G!==x;++G)m[G]=t[G];a.clippingState=m,this.numIntersection=D?this.numPlanes:0,this.numPlanes+=L}};function S(){b.value!==t&&(b.value=t,b.needsUpdate=i>0),n.numPlanes=i,n.numIntersection=0}function U(T,v,A,O){const D=T!==null?T.length:0;let c=null;if(D!==0){if(c=b.value,O!==!0||c===null){const a=A+D*4,L=v.matrixWorldInverse;d.getNormalMatrix(L),(c===null||c.length<a)&&(c=new Float32Array(a));for(let x=0,m=A;x!==D;++x,m+=4)h.copy(T[x]).applyMatrix4(L,d),h.normal.toArray(c,m),c[m+3]=h.constant}b.value=c,b.needsUpdate=!0}return n.numPlanes=D,n.numIntersection=0,c}}function ac(e){let n=new WeakMap;function t(h,d){return d===Kn?h.mapping=an:d===qn&&(h.mapping=Kt),h}function i(h){if(h&&h.isTexture){const d=h.mapping;if(d===Kn||d===qn)if(n.has(h)){const b=n.get(h).texture;return t(b,h.mapping)}else{const b=h.image;if(b&&b.height>0){const S=new kr(b.height);return S.fromEquirectangularTexture(e,h),n.set(h,S),h.addEventListener("dispose",s),t(S.texture,h.mapping)}else return null}}return h}function s(h){const d=h.target;d.removeEventListener("dispose",s);const b=n.get(d);b!==void 0&&(n.delete(d),b.dispose())}function r(){n=new WeakMap}return{get:i,dispose:r}}const zt=4,Vi=[.125,.215,.35,.446,.526,.582],yt=20,yn=new Yr,ki=new $e;let In=null,Nn=0,On=0,Fn=!1;const wt=(1+Math.sqrt(5))/2,Ht=1/wt,zi=[new Ue(-wt,Ht,0),new Ue(wt,Ht,0),new Ue(-Ht,0,wt),new Ue(Ht,0,wt),new Ue(0,wt,-Ht),new Ue(0,wt,Ht),new Ue(-1,1,-1),new Ue(1,1,-1),new Ue(-1,1,1),new Ue(1,1,1)],rc=new Ue;class Wi{constructor(n){this._renderer=n,this._pingPongRenderTarget=null,this._lodMax=0,this._cubeSize=0,this._lodPlanes=[],this._sizeLods=[],this._sigmas=[],this._blurMaterial=null,this._cubemapMaterial=null,this._equirectMaterial=null,this._compileMaterial(this._blurMaterial)}fromScene(n,t=0,i=.1,s=100,r={}){const{size:h=256,position:d=rc}=r;In=this._renderer.getRenderTarget(),Nn=this._renderer.getActiveCubeFace(),On=this._renderer.getActiveMipmapLevel(),Fn=this._renderer.xr.enabled,this._renderer.xr.enabled=!1,this._setSize(h);const b=this._allocateTargets();return b.depthBuffer=!0,this._sceneToCubeUV(n,i,s,b,d),t>0&&this._blur(b,0,0,t),this._applyPMREM(b),this._cleanup(b),b}fromEquirectangular(n,t=null){return this._fromTexture(n,t)}fromCubemap(n,t=null){return this._fromTexture(n,t)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=Ki(),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=Yi(),this._compileMaterial(this._equirectMaterial))}dispose(){this._dispose(),this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose()}_setSize(n){this._lodMax=Math.floor(Math.log2(n)),this._cubeSize=Math.pow(2,this._lodMax)}_dispose(){this._blurMaterial!==null&&this._blurMaterial.dispose(),this._pingPongRenderTarget!==null&&this._pingPongRenderTarget.dispose();for(let n=0;n<this._lodPlanes.length;n++)this._lodPlanes[n].dispose()}_cleanup(n){this._renderer.setRenderTarget(In,Nn,On),this._renderer.xr.enabled=Fn,n.scissorTest=!1,cn(n,0,0,n.width,n.height)}_fromTexture(n,t){n.mapping===an||n.mapping===Kt?this._setSize(n.image.length===0?16:n.image[0].width||n.image[0].image.width):this._setSize(n.image.width/4),In=this._renderer.getRenderTarget(),Nn=this._renderer.getActiveCubeFace(),On=this._renderer.getActiveMipmapLevel(),Fn=this._renderer.xr.enabled,this._renderer.xr.enabled=!1;const i=t||this._allocateTargets();return this._textureToCubeUV(n,i),this._applyPMREM(i),this._cleanup(i),i}_allocateTargets(){const n=3*Math.max(this._cubeSize,112),t=4*this._cubeSize,i={magFilter:Vt,minFilter:Vt,generateMipmaps:!1,type:Sn,format:Rt,colorSpace:Mn,depthBuffer:!1},s=Xi(n,t,i);if(this._pingPongRenderTarget===null||this._pingPongRenderTarget.width!==n||this._pingPongRenderTarget.height!==t){this._pingPongRenderTarget!==null&&this._dispose(),this._pingPongRenderTarget=Xi(n,t,i);const{_lodMax:r}=this;({sizeLods:this._sizeLods,lodPlanes:this._lodPlanes,sigmas:this._sigmas}=oc(r)),this._blurMaterial=sc(r,n,t)}return s}_compileMaterial(n){const t=new bt(this._lodPlanes[0],n);this._renderer.compile(t,yn)}_sceneToCubeUV(n,t,i,s,r){const b=new pn(90,1,t,i),S=[1,-1,1,1,1,1],U=[1,1,1,-1,-1,-1],T=this._renderer,v=T.autoClear,A=T.toneMapping;T.getClearColor(ki),T.toneMapping=Ct,T.autoClear=!1;const O=new Kr({name:"PMREM.Background",side:vt,depthWrite:!1,depthTest:!1}),D=new bt(new Da,O);let c=!1;const a=n.background;a?a.isColor&&(O.color.copy(a),n.background=null,c=!0):(O.color.copy(ki),c=!0);for(let L=0;L<6;L++){const x=L%3;x===0?(b.up.set(0,S[L],0),b.position.set(r.x,r.y,r.z),b.lookAt(r.x+U[L],r.y,r.z)):x===1?(b.up.set(0,0,S[L]),b.position.set(r.x,r.y,r.z),b.lookAt(r.x,r.y+U[L],r.z)):(b.up.set(0,S[L],0),b.position.set(r.x,r.y,r.z),b.lookAt(r.x,r.y,r.z+U[L]));const m=this._cubeSize;cn(s,x*m,L>2?m:0,m,m),T.setRenderTarget(s),c&&T.render(D,b),T.render(n,b)}D.geometry.dispose(),D.material.dispose(),T.toneMapping=A,T.autoClear=v,n.background=a}_textureToCubeUV(n,t){const i=this._renderer,s=n.mapping===an||n.mapping===Kt;s?(this._cubemapMaterial===null&&(this._cubemapMaterial=Ki()),this._cubemapMaterial.uniforms.flipEnvMap.value=n.isRenderTargetTexture===!1?-1:1):this._equirectMaterial===null&&(this._equirectMaterial=Yi());const r=s?this._cubemapMaterial:this._equirectMaterial,h=new bt(this._lodPlanes[0],r),d=r.uniforms;d.envMap.value=n;const b=this._cubeSize;cn(t,0,0,3*b,2*b),i.setRenderTarget(t),i.render(h,yn)}_applyPMREM(n){const t=this._renderer,i=t.autoClear;t.autoClear=!1;const s=this._lodPlanes.length;for(let r=1;r<s;r++){const h=Math.sqrt(this._sigmas[r]*this._sigmas[r]-this._sigmas[r-1]*this._sigmas[r-1]),d=zi[(s-r-1)%zi.length];this._blur(n,r-1,r,h,d)}t.autoClear=i}_blur(n,t,i,s,r){const h=this._pingPongRenderTarget;this._halfBlur(n,h,t,i,s,"latitudinal",r),this._halfBlur(h,n,i,i,s,"longitudinal",r)}_halfBlur(n,t,i,s,r,h,d){const b=this._renderer,S=this._blurMaterial;h!=="latitudinal"&&h!=="longitudinal"&&console.error("blur direction must be either latitudinal or longitudinal!");const U=3,T=new bt(this._lodPlanes[s],S),v=S.uniforms,A=this._sizeLods[i]-1,O=isFinite(r)?Math.PI/(2*A):2*Math.PI/(2*yt-1),D=r/O,c=isFinite(r)?1+Math.floor(U*D):yt;c>yt&&console.warn(`sigmaRadians, ${r}, is too large and will clip, as it requested ${c} samples when the maximum is set to ${yt}`);const a=[];let L=0;for(let I=0;I<yt;++I){const H=I/D,p=Math.exp(-H*H/2);a.push(p),I===0?L+=p:I<c&&(L+=2*p)}for(let I=0;I<a.length;I++)a[I]=a[I]/L;v.envMap.value=n.texture,v.samples.value=c,v.weights.value=a,v.latitudinal.value=h==="latitudinal",d&&(v.poleAxis.value=d);const{_lodMax:x}=this;v.dTheta.value=O,v.mipInt.value=x-i;const m=this._sizeLods[s],G=3*m*(s>x-zt?s-x+zt:0),P=4*(this._cubeSize-m);cn(t,G,P,3*m,2*m),b.setRenderTarget(t),b.render(T,yn)}}function oc(e){const n=[],t=[],i=[];let s=e;const r=e-zt+1+Vi.length;for(let h=0;h<r;h++){const d=Math.pow(2,s);t.push(d);let b=1/d;h>e-zt?b=Vi[h-e+zt-1]:h===0&&(b=0),i.push(b);const S=1/(d-2),U=-S,T=1+S,v=[U,U,T,U,T,T,U,U,T,T,U,T],A=6,O=6,D=3,c=2,a=1,L=new Float32Array(D*O*A),x=new Float32Array(c*O*A),m=new Float32Array(a*O*A);for(let P=0;P<A;P++){const I=P%3*2/3-1,H=P>2?0:-1,p=[I,H,0,I+2/3,H,0,I+2/3,H+1,0,I,H,0,I+2/3,H+1,0,I,H+1,0];L.set(p,D*O*P),x.set(v,c*O*P);const f=[P,P,P,P,P,P];m.set(f,a*O*P)}const G=new ga;G.setAttribute("position",new hn(L,D)),G.setAttribute("uv",new hn(x,c)),G.setAttribute("faceIndex",new hn(m,a)),n.push(G),s>zt&&s--}return{lodPlanes:n,sizeLods:t,sigmas:i}}function Xi(e,n,t){const i=new Yt(e,n,t);return i.texture.mapping=Tn,i.texture.name="PMREM.cubeUv",i.scissorTest=!0,i}function cn(e,n,t,i,s){e.viewport.set(n,t,i,s),e.scissor.set(n,t,i,s)}function sc(e,n,t){const i=new Float32Array(yt),s=new Ue(0,1,0);return new Ft({name:"SphericalGaussianBlur",defines:{n:yt,CUBEUV_TEXEL_WIDTH:1/n,CUBEUV_TEXEL_HEIGHT:1/t,CUBEUV_MAX_MIP:`${e}.0`},uniforms:{envMap:{value:null},samples:{value:1},weights:{value:i},latitudinal:{value:!1},dTheta:{value:0},mipInt:{value:0},poleAxis:{value:s}},vertexShader:jn(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			varying vec3 vOutputDirection;

			uniform sampler2D envMap;
			uniform int samples;
			uniform float weights[ n ];
			uniform bool latitudinal;
			uniform float dTheta;
			uniform float mipInt;
			uniform vec3 poleAxis;

			#define ENVMAP_TYPE_CUBE_UV
			#include <cube_uv_reflection_fragment>

			vec3 getSample( float theta, vec3 axis ) {

				float cosTheta = cos( theta );
				// Rodrigues' axis-angle rotation
				vec3 sampleDirection = vOutputDirection * cosTheta
					+ cross( axis, vOutputDirection ) * sin( theta )
					+ axis * dot( axis, vOutputDirection ) * ( 1.0 - cosTheta );

				return bilinearCubeUV( envMap, sampleDirection, mipInt );

			}

			void main() {

				vec3 axis = latitudinal ? poleAxis : cross( poleAxis, vOutputDirection );

				if ( all( equal( axis, vec3( 0.0 ) ) ) ) {

					axis = vec3( vOutputDirection.z, 0.0, - vOutputDirection.x );

				}

				axis = normalize( axis );

				gl_FragColor = vec4( 0.0, 0.0, 0.0, 1.0 );
				gl_FragColor.rgb += weights[ 0 ] * getSample( 0.0, axis );

				for ( int i = 1; i < n; i++ ) {

					if ( i >= samples ) {

						break;

					}

					float theta = dTheta * float( i );
					gl_FragColor.rgb += weights[ i ] * getSample( -1.0 * theta, axis );
					gl_FragColor.rgb += weights[ i ] * getSample( theta, axis );

				}

			}
		`,blending:Nt,depthTest:!1,depthWrite:!1})}function Yi(){return new Ft({name:"EquirectangularToCubeUV",uniforms:{envMap:{value:null}},vertexShader:jn(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			varying vec3 vOutputDirection;

			uniform sampler2D envMap;

			#include <common>

			void main() {

				vec3 outputDirection = normalize( vOutputDirection );
				vec2 uv = equirectUv( outputDirection );

				gl_FragColor = vec4( texture2D ( envMap, uv ).rgb, 1.0 );

			}
		`,blending:Nt,depthTest:!1,depthWrite:!1})}function Ki(){return new Ft({name:"CubemapToCubeUV",uniforms:{envMap:{value:null},flipEnvMap:{value:-1}},vertexShader:jn(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			uniform float flipEnvMap;

			varying vec3 vOutputDirection;

			uniform samplerCube envMap;

			void main() {

				gl_FragColor = textureCube( envMap, vec3( flipEnvMap * vOutputDirection.x, vOutputDirection.yz ) );

			}
		`,blending:Nt,depthTest:!1,depthWrite:!1})}function jn(){return`

		precision mediump float;
		precision mediump int;

		attribute float faceIndex;

		varying vec3 vOutputDirection;

		// RH coordinate system; PMREM face-indexing convention
		vec3 getDirection( vec2 uv, float face ) {

			uv = 2.0 * uv - 1.0;

			vec3 direction = vec3( uv, 1.0 );

			if ( face == 0.0 ) {

				direction = direction.zyx; // ( 1, v, u ) pos x

			} else if ( face == 1.0 ) {

				direction = direction.xzy;
				direction.xz *= -1.0; // ( -u, 1, -v ) pos y

			} else if ( face == 2.0 ) {

				direction.x *= -1.0; // ( -u, v, 1 ) pos z

			} else if ( face == 3.0 ) {

				direction = direction.zyx;
				direction.xz *= -1.0; // ( -1, v, -u ) neg x

			} else if ( face == 4.0 ) {

				direction = direction.xzy;
				direction.xy *= -1.0; // ( -u, -1, v ) neg y

			} else if ( face == 5.0 ) {

				direction.z *= -1.0; // ( u, v, -1 ) neg z

			}

			return direction;

		}

		void main() {

			vOutputDirection = getDirection( uv, faceIndex );
			gl_Position = vec4( position, 1.0 );

		}
	`}function lc(e){let n=new WeakMap,t=null;function i(d){if(d&&d.isTexture){const b=d.mapping,S=b===Kn||b===qn,U=b===an||b===Kt;if(S||U){let T=n.get(d);const v=T!==void 0?T.texture.pmremVersion:0;if(d.isRenderTargetTexture&&d.pmremVersion!==v)return t===null&&(t=new Wi(e)),T=S?t.fromEquirectangular(d,T):t.fromCubemap(d,T),T.texture.pmremVersion=d.pmremVersion,n.set(d,T),T.texture;if(T!==void 0)return T.texture;{const A=d.image;return S&&A&&A.height>0||U&&A&&s(A)?(t===null&&(t=new Wi(e)),T=S?t.fromEquirectangular(d):t.fromCubemap(d),T.texture.pmremVersion=d.pmremVersion,n.set(d,T),d.addEventListener("dispose",r),T.texture):null}}}return d}function s(d){let b=0;const S=6;for(let U=0;U<S;U++)d[U]!==void 0&&b++;return b===S}function r(d){const b=d.target;b.removeEventListener("dispose",r);const S=n.get(b);S!==void 0&&(n.delete(b),S.dispose())}function h(){n=new WeakMap,t!==null&&(t.dispose(),t=null)}return{get:i,dispose:h}}function cc(e){const n={};function t(i){if(n[i]!==void 0)return n[i];let s;switch(i){case"WEBGL_depth_texture":s=e.getExtension("WEBGL_depth_texture")||e.getExtension("MOZ_WEBGL_depth_texture")||e.getExtension("WEBKIT_WEBGL_depth_texture");break;case"EXT_texture_filter_anisotropic":s=e.getExtension("EXT_texture_filter_anisotropic")||e.getExtension("MOZ_EXT_texture_filter_anisotropic")||e.getExtension("WEBKIT_EXT_texture_filter_anisotropic");break;case"WEBGL_compressed_texture_s3tc":s=e.getExtension("WEBGL_compressed_texture_s3tc")||e.getExtension("MOZ_WEBGL_compressed_texture_s3tc")||e.getExtension("WEBKIT_WEBGL_compressed_texture_s3tc");break;case"WEBGL_compressed_texture_pvrtc":s=e.getExtension("WEBGL_compressed_texture_pvrtc")||e.getExtension("WEBKIT_WEBGL_compressed_texture_pvrtc");break;default:s=e.getExtension(i)}return n[i]=s,s}return{has:function(i){return t(i)!==null},init:function(){t("EXT_color_buffer_float"),t("WEBGL_clip_cull_distance"),t("OES_texture_float_linear"),t("EXT_color_buffer_half_float"),t("WEBGL_multisampled_render_to_texture"),t("WEBGL_render_shared_exponent")},get:function(i){const s=t(i);return s===null&&un("THREE.WebGLRenderer: "+i+" extension not supported."),s}}}function fc(e,n,t,i){const s={},r=new WeakMap;function h(T){const v=T.target;v.index!==null&&n.remove(v.index);for(const O in v.attributes)n.remove(v.attributes[O]);v.removeEventListener("dispose",h),delete s[v.id];const A=r.get(v);A&&(n.remove(A),r.delete(v)),i.releaseStatesOfGeometry(v),v.isInstancedBufferGeometry===!0&&delete v._maxInstanceCount,t.memory.geometries--}function d(T,v){return s[v.id]===!0||(v.addEventListener("dispose",h),s[v.id]=!0,t.memory.geometries++),v}function b(T){const v=T.attributes;for(const A in v)n.update(v[A],e.ARRAY_BUFFER)}function S(T){const v=[],A=T.index,O=T.attributes.position;let D=0;if(A!==null){const L=A.array;D=A.version;for(let x=0,m=L.length;x<m;x+=3){const G=L[x+0],P=L[x+1],I=L[x+2];v.push(G,P,P,I,I,G)}}else if(O!==void 0){const L=O.array;D=O.version;for(let x=0,m=L.length/3-1;x<m;x+=3){const G=x+0,P=x+1,I=x+2;v.push(G,P,P,I,I,G)}}else return;const c=new($r(v)?qr:Zr)(v,1);c.version=D;const a=r.get(T);a&&n.remove(a),r.set(T,c)}function U(T){const v=r.get(T);if(v){const A=T.index;A!==null&&v.version<A.version&&S(T)}else S(T);return r.get(T)}return{get:d,update:b,getWireframeAttribute:U}}function dc(e,n,t){let i;function s(v){i=v}let r,h;function d(v){r=v.type,h=v.bytesPerElement}function b(v,A){e.drawElements(i,A,r,v*h),t.update(A,i,1)}function S(v,A,O){O!==0&&(e.drawElementsInstanced(i,A,r,v*h,O),t.update(A,i,O))}function U(v,A,O){if(O===0)return;n.get("WEBGL_multi_draw").multiDrawElementsWEBGL(i,A,0,r,v,0,O);let c=0;for(let a=0;a<O;a++)c+=A[a];t.update(c,i,1)}function T(v,A,O,D){if(O===0)return;const c=n.get("WEBGL_multi_draw");if(c===null)for(let a=0;a<v.length;a++)S(v[a]/h,A[a],D[a]);else{c.multiDrawElementsInstancedWEBGL(i,A,0,r,v,0,D,0,O);let a=0;for(let L=0;L<O;L++)a+=A[L]*D[L];t.update(a,i,1)}}this.setMode=s,this.setIndex=d,this.render=b,this.renderInstances=S,this.renderMultiDraw=U,this.renderMultiDrawInstances=T}function uc(e){const n={geometries:0,textures:0},t={frame:0,calls:0,triangles:0,points:0,lines:0};function i(r,h,d){switch(t.calls++,h){case e.TRIANGLES:t.triangles+=d*(r/3);break;case e.LINES:t.lines+=d*(r/2);break;case e.LINE_STRIP:t.lines+=d*(r-1);break;case e.LINE_LOOP:t.lines+=d*r;break;case e.POINTS:t.points+=d*r;break;default:console.error("THREE.WebGLInfo: Unknown draw mode:",h);break}}function s(){t.calls=0,t.triangles=0,t.points=0,t.lines=0}return{memory:n,render:t,programs:null,autoReset:!0,reset:s,update:i}}function pc(e,n,t){const i=new WeakMap,s=new pt;function r(h,d,b){const S=h.morphTargetInfluences,U=d.morphAttributes.position||d.morphAttributes.normal||d.morphAttributes.color,T=U!==void 0?U.length:0;let v=i.get(d);if(v===void 0||v.count!==T){let p=function(){I.dispose(),i.delete(d),d.removeEventListener("dispose",p)};v!==void 0&&v.texture.dispose();const A=d.morphAttributes.position!==void 0,O=d.morphAttributes.normal!==void 0,D=d.morphAttributes.color!==void 0,c=d.morphAttributes.position||[],a=d.morphAttributes.normal||[],L=d.morphAttributes.color||[];let x=0;A===!0&&(x=1),O===!0&&(x=2),D===!0&&(x=3);let m=d.attributes.position.count*x,G=1;m>n.maxTextureSize&&(G=Math.ceil(m/n.maxTextureSize),m=n.maxTextureSize);const P=new Float32Array(m*G*4*T),I=new Ca(P,m,G,T);I.type=It,I.needsUpdate=!0;const H=x*4;for(let f=0;f<T;f++){const R=c[f],K=a[f],V=L[f],Y=m*G*4*f;for(let j=0;j<R.count;j++){const W=j*H;A===!0&&(s.fromBufferAttribute(R,j),P[Y+W+0]=s.x,P[Y+W+1]=s.y,P[Y+W+2]=s.z,P[Y+W+3]=0),O===!0&&(s.fromBufferAttribute(K,j),P[Y+W+4]=s.x,P[Y+W+5]=s.y,P[Y+W+6]=s.z,P[Y+W+7]=0),D===!0&&(s.fromBufferAttribute(V,j),P[Y+W+8]=s.x,P[Y+W+9]=s.y,P[Y+W+10]=s.z,P[Y+W+11]=V.itemSize===4?s.w:1)}}v={count:T,texture:I,size:new qe(m,G)},i.set(d,v),d.addEventListener("dispose",p)}if(h.isInstancedMesh===!0&&h.morphTexture!==null)b.getUniforms().setValue(e,"morphTexture",h.morphTexture,t);else{let A=0;for(let D=0;D<S.length;D++)A+=S[D];const O=d.morphTargetsRelative?1:1-A;b.getUniforms().setValue(e,"morphTargetBaseInfluence",O),b.getUniforms().setValue(e,"morphTargetInfluences",S)}b.getUniforms().setValue(e,"morphTargetsTexture",v.texture,t),b.getUniforms().setValue(e,"morphTargetsTextureSize",v.size)}return{update:r}}function hc(e,n,t,i){let s=new WeakMap;function r(b){const S=i.render.frame,U=b.geometry,T=n.get(b,U);if(s.get(T)!==S&&(n.update(T),s.set(T,S)),b.isInstancedMesh&&(b.hasEventListener("dispose",d)===!1&&b.addEventListener("dispose",d),s.get(b)!==S&&(t.update(b.instanceMatrix,e.ARRAY_BUFFER),b.instanceColor!==null&&t.update(b.instanceColor,e.ARRAY_BUFFER),s.set(b,S))),b.isSkinnedMesh){const v=b.skeleton;s.get(v)!==S&&(v.update(),s.set(v,S))}return T}function h(){s=new WeakMap}function d(b){const S=b.target;S.removeEventListener("dispose",d),t.remove(S.instanceMatrix),S.instanceColor!==null&&t.remove(S.instanceColor)}return{update:r,dispose:h}}const ya=new Ma,qi=new ha(1,1),Ia=new Ca,Na=new so,Oa=new oo,Zi=[],$i=[],ji=new Float32Array(16),Qi=new Float32Array(9),Ji=new Float32Array(4);function qt(e,n,t){const i=e[0];if(i<=0||i>0)return e;const s=n*t;let r=Zi[s];if(r===void 0&&(r=new Float32Array(s),Zi[s]=r),n!==0){i.toArray(r,0);for(let h=1,d=0;h!==n;++h)d+=t,e[h].toArray(r,d)}return r}function rt(e,n){if(e.length!==n.length)return!1;for(let t=0,i=e.length;t<i;t++)if(e[t]!==n[t])return!1;return!0}function ot(e,n){for(let t=0,i=n.length;t<i;t++)e[t]=n[t]}function xn(e,n){let t=$i[n];t===void 0&&(t=new Int32Array(n),$i[n]=t);for(let i=0;i!==n;++i)t[i]=e.allocateTextureUnit();return t}function _c(e,n){const t=this.cache;t[0]!==n&&(e.uniform1f(this.addr,n),t[0]=n)}function mc(e,n){const t=this.cache;if(n.x!==void 0)(t[0]!==n.x||t[1]!==n.y)&&(e.uniform2f(this.addr,n.x,n.y),t[0]=n.x,t[1]=n.y);else{if(rt(t,n))return;e.uniform2fv(this.addr,n),ot(t,n)}}function gc(e,n){const t=this.cache;if(n.x!==void 0)(t[0]!==n.x||t[1]!==n.y||t[2]!==n.z)&&(e.uniform3f(this.addr,n.x,n.y,n.z),t[0]=n.x,t[1]=n.y,t[2]=n.z);else if(n.r!==void 0)(t[0]!==n.r||t[1]!==n.g||t[2]!==n.b)&&(e.uniform3f(this.addr,n.r,n.g,n.b),t[0]=n.r,t[1]=n.g,t[2]=n.b);else{if(rt(t,n))return;e.uniform3fv(this.addr,n),ot(t,n)}}function vc(e,n){const t=this.cache;if(n.x!==void 0)(t[0]!==n.x||t[1]!==n.y||t[2]!==n.z||t[3]!==n.w)&&(e.uniform4f(this.addr,n.x,n.y,n.z,n.w),t[0]=n.x,t[1]=n.y,t[2]=n.z,t[3]=n.w);else{if(rt(t,n))return;e.uniform4fv(this.addr,n),ot(t,n)}}function Ec(e,n){const t=this.cache,i=n.elements;if(i===void 0){if(rt(t,n))return;e.uniformMatrix2fv(this.addr,!1,n),ot(t,n)}else{if(rt(t,i))return;Ji.set(i),e.uniformMatrix2fv(this.addr,!1,Ji),ot(t,i)}}function Sc(e,n){const t=this.cache,i=n.elements;if(i===void 0){if(rt(t,n))return;e.uniformMatrix3fv(this.addr,!1,n),ot(t,n)}else{if(rt(t,i))return;Qi.set(i),e.uniformMatrix3fv(this.addr,!1,Qi),ot(t,i)}}function Mc(e,n){const t=this.cache,i=n.elements;if(i===void 0){if(rt(t,n))return;e.uniformMatrix4fv(this.addr,!1,n),ot(t,n)}else{if(rt(t,i))return;ji.set(i),e.uniformMatrix4fv(this.addr,!1,ji),ot(t,i)}}function Tc(e,n){const t=this.cache;t[0]!==n&&(e.uniform1i(this.addr,n),t[0]=n)}function xc(e,n){const t=this.cache;if(n.x!==void 0)(t[0]!==n.x||t[1]!==n.y)&&(e.uniform2i(this.addr,n.x,n.y),t[0]=n.x,t[1]=n.y);else{if(rt(t,n))return;e.uniform2iv(this.addr,n),ot(t,n)}}function Ac(e,n){const t=this.cache;if(n.x!==void 0)(t[0]!==n.x||t[1]!==n.y||t[2]!==n.z)&&(e.uniform3i(this.addr,n.x,n.y,n.z),t[0]=n.x,t[1]=n.y,t[2]=n.z);else{if(rt(t,n))return;e.uniform3iv(this.addr,n),ot(t,n)}}function Rc(e,n){const t=this.cache;if(n.x!==void 0)(t[0]!==n.x||t[1]!==n.y||t[2]!==n.z||t[3]!==n.w)&&(e.uniform4i(this.addr,n.x,n.y,n.z,n.w),t[0]=n.x,t[1]=n.y,t[2]=n.z,t[3]=n.w);else{if(rt(t,n))return;e.uniform4iv(this.addr,n),ot(t,n)}}function bc(e,n){const t=this.cache;t[0]!==n&&(e.uniform1ui(this.addr,n),t[0]=n)}function Cc(e,n){const t=this.cache;if(n.x!==void 0)(t[0]!==n.x||t[1]!==n.y)&&(e.uniform2ui(this.addr,n.x,n.y),t[0]=n.x,t[1]=n.y);else{if(rt(t,n))return;e.uniform2uiv(this.addr,n),ot(t,n)}}function Pc(e,n){const t=this.cache;if(n.x!==void 0)(t[0]!==n.x||t[1]!==n.y||t[2]!==n.z)&&(e.uniform3ui(this.addr,n.x,n.y,n.z),t[0]=n.x,t[1]=n.y,t[2]=n.z);else{if(rt(t,n))return;e.uniform3uiv(this.addr,n),ot(t,n)}}function Dc(e,n){const t=this.cache;if(n.x!==void 0)(t[0]!==n.x||t[1]!==n.y||t[2]!==n.z||t[3]!==n.w)&&(e.uniform4ui(this.addr,n.x,n.y,n.z,n.w),t[0]=n.x,t[1]=n.y,t[2]=n.z,t[3]=n.w);else{if(rt(t,n))return;e.uniform4uiv(this.addr,n),ot(t,n)}}function Lc(e,n,t){const i=this.cache,s=t.allocateTextureUnit();i[0]!==s&&(e.uniform1i(this.addr,s),i[0]=s);let r;this.type===e.SAMPLER_2D_SHADOW?(qi.compareFunction=_a,r=qi):r=ya,t.setTexture2D(n||r,s)}function Uc(e,n,t){const i=this.cache,s=t.allocateTextureUnit();i[0]!==s&&(e.uniform1i(this.addr,s),i[0]=s),t.setTexture3D(n||Na,s)}function wc(e,n,t){const i=this.cache,s=t.allocateTextureUnit();i[0]!==s&&(e.uniform1i(this.addr,s),i[0]=s),t.setTextureCube(n||Oa,s)}function yc(e,n,t){const i=this.cache,s=t.allocateTextureUnit();i[0]!==s&&(e.uniform1i(this.addr,s),i[0]=s),t.setTexture2DArray(n||Ia,s)}function Ic(e){switch(e){case 5126:return _c;case 35664:return mc;case 35665:return gc;case 35666:return vc;case 35674:return Ec;case 35675:return Sc;case 35676:return Mc;case 5124:case 35670:return Tc;case 35667:case 35671:return xc;case 35668:case 35672:return Ac;case 35669:case 35673:return Rc;case 5125:return bc;case 36294:return Cc;case 36295:return Pc;case 36296:return Dc;case 35678:case 36198:case 36298:case 36306:case 35682:return Lc;case 35679:case 36299:case 36307:return Uc;case 35680:case 36300:case 36308:case 36293:return wc;case 36289:case 36303:case 36311:case 36292:return yc}}function Nc(e,n){e.uniform1fv(this.addr,n)}function Oc(e,n){const t=qt(n,this.size,2);e.uniform2fv(this.addr,t)}function Fc(e,n){const t=qt(n,this.size,3);e.uniform3fv(this.addr,t)}function Bc(e,n){const t=qt(n,this.size,4);e.uniform4fv(this.addr,t)}function Hc(e,n){const t=qt(n,this.size,4);e.uniformMatrix2fv(this.addr,!1,t)}function Gc(e,n){const t=qt(n,this.size,9);e.uniformMatrix3fv(this.addr,!1,t)}function Vc(e,n){const t=qt(n,this.size,16);e.uniformMatrix4fv(this.addr,!1,t)}function kc(e,n){e.uniform1iv(this.addr,n)}function zc(e,n){e.uniform2iv(this.addr,n)}function Wc(e,n){e.uniform3iv(this.addr,n)}function Xc(e,n){e.uniform4iv(this.addr,n)}function Yc(e,n){e.uniform1uiv(this.addr,n)}function Kc(e,n){e.uniform2uiv(this.addr,n)}function qc(e,n){e.uniform3uiv(this.addr,n)}function Zc(e,n){e.uniform4uiv(this.addr,n)}function $c(e,n,t){const i=this.cache,s=n.length,r=xn(t,s);rt(i,r)||(e.uniform1iv(this.addr,r),ot(i,r));for(let h=0;h!==s;++h)t.setTexture2D(n[h]||ya,r[h])}function jc(e,n,t){const i=this.cache,s=n.length,r=xn(t,s);rt(i,r)||(e.uniform1iv(this.addr,r),ot(i,r));for(let h=0;h!==s;++h)t.setTexture3D(n[h]||Na,r[h])}function Qc(e,n,t){const i=this.cache,s=n.length,r=xn(t,s);rt(i,r)||(e.uniform1iv(this.addr,r),ot(i,r));for(let h=0;h!==s;++h)t.setTextureCube(n[h]||Oa,r[h])}function Jc(e,n,t){const i=this.cache,s=n.length,r=xn(t,s);rt(i,r)||(e.uniform1iv(this.addr,r),ot(i,r));for(let h=0;h!==s;++h)t.setTexture2DArray(n[h]||Ia,r[h])}function ef(e){switch(e){case 5126:return Nc;case 35664:return Oc;case 35665:return Fc;case 35666:return Bc;case 35674:return Hc;case 35675:return Gc;case 35676:return Vc;case 5124:case 35670:return kc;case 35667:case 35671:return zc;case 35668:case 35672:return Wc;case 35669:case 35673:return Xc;case 5125:return Yc;case 36294:return Kc;case 36295:return qc;case 36296:return Zc;case 35678:case 36198:case 36298:case 36306:case 35682:return $c;case 35679:case 36299:case 36307:return jc;case 35680:case 36300:case 36308:case 36293:return Qc;case 36289:case 36303:case 36311:case 36292:return Jc}}class tf{constructor(n,t,i){this.id=n,this.addr=i,this.cache=[],this.type=t.type,this.setValue=Ic(t.type)}}class nf{constructor(n,t,i){this.id=n,this.addr=i,this.cache=[],this.type=t.type,this.size=t.size,this.setValue=ef(t.type)}}class af{constructor(n){this.id=n,this.seq=[],this.map={}}setValue(n,t,i){const s=this.seq;for(let r=0,h=s.length;r!==h;++r){const d=s[r];d.setValue(n,t[d.id],i)}}}const Bn=/(\w+)(\])?(\[|\.)?/g;function ea(e,n){e.seq.push(n),e.map[n.id]=n}function rf(e,n,t){const i=e.name,s=i.length;for(Bn.lastIndex=0;;){const r=Bn.exec(i),h=Bn.lastIndex;let d=r[1];const b=r[2]==="]",S=r[3];if(b&&(d=d|0),S===void 0||S==="["&&h+2===s){ea(t,S===void 0?new tf(d,e,n):new nf(d,e,n));break}else{let T=t.map[d];T===void 0&&(T=new af(d),ea(t,T)),t=T}}}class mn{constructor(n,t){this.seq=[],this.map={};const i=n.getProgramParameter(t,n.ACTIVE_UNIFORMS);for(let s=0;s<i;++s){const r=n.getActiveUniform(t,s),h=n.getUniformLocation(t,r.name);rf(r,h,this)}}setValue(n,t,i,s){const r=this.map[t];r!==void 0&&r.setValue(n,i,s)}setOptional(n,t,i){const s=t[i];s!==void 0&&this.setValue(n,i,s)}static upload(n,t,i,s){for(let r=0,h=t.length;r!==h;++r){const d=t[r],b=i[d.id];b.needsUpdate!==!1&&d.setValue(n,b.value,s)}}static seqWithValue(n,t){const i=[];for(let s=0,r=n.length;s!==r;++s){const h=n[s];h.id in t&&i.push(h)}return i}}function ta(e,n,t){const i=e.createShader(n);return e.shaderSource(i,t),e.compileShader(i),i}const of=37297;let sf=0;function lf(e,n){const t=e.split(`
`),i=[],s=Math.max(n-6,0),r=Math.min(n+6,t.length);for(let h=s;h<r;h++){const d=h+1;i.push(`${d===n?">":" "} ${d}: ${t[h]}`)}return i.join(`
`)}const na=new Be;function cf(e){it._getMatrix(na,it.workingColorSpace,e);const n=`mat3( ${na.elements.map(t=>t.toFixed(4))} )`;switch(it.getTransfer(e)){case Ua:return[n,"LinearTransferOETF"];case Ke:return[n,"sRGBTransferOETF"];default:return console.warn("THREE.WebGLProgram: Unsupported color space: ",e),[n,"LinearTransferOETF"]}}function ia(e,n,t){const i=e.getShaderParameter(n,e.COMPILE_STATUS),s=e.getShaderInfoLog(n).trim();if(i&&s==="")return"";const r=/ERROR: 0:(\d+)/.exec(s);if(r){const h=parseInt(r[1]);return t.toUpperCase()+`

`+s+`

`+lf(e.getShaderSource(n),h)}else return s}function ff(e,n){const t=cf(n);return[`vec4 ${e}( vec4 value ) {`,`	return ${t[1]}( vec4( value.rgb * ${t[0]}, value.a ) );`,"}"].join(`
`)}function df(e,n){let t;switch(n){case ro:t="Linear";break;case ao:t="Reinhard";break;case io:t="Cineon";break;case no:t="ACESFilmic";break;case to:t="AgX";break;case eo:t="Neutral";break;case Jr:t="Custom";break;default:console.warn("THREE.WebGLProgram: Unsupported toneMapping:",n),t="Linear"}return"vec3 "+e+"( vec3 color ) { return "+t+"ToneMapping( color ); }"}const fn=new Ue;function uf(){it.getLuminanceCoefficients(fn);const e=fn.x.toFixed(4),n=fn.y.toFixed(4),t=fn.z.toFixed(4);return["float luminance( const in vec3 rgb ) {",`	const vec3 weights = vec3( ${e}, ${n}, ${t} );`,"	return dot( weights, rgb );","}"].join(`
`)}function pf(e){return[e.extensionClipCullDistance?"#extension GL_ANGLE_clip_cull_distance : require":"",e.extensionMultiDraw?"#extension GL_ANGLE_multi_draw : require":""].filter(Qt).join(`
`)}function hf(e){const n=[];for(const t in e){const i=e[t];i!==!1&&n.push("#define "+t+" "+i)}return n.join(`
`)}function _f(e,n){const t={},i=e.getProgramParameter(n,e.ACTIVE_ATTRIBUTES);for(let s=0;s<i;s++){const r=e.getActiveAttrib(n,s),h=r.name;let d=1;r.type===e.FLOAT_MAT2&&(d=2),r.type===e.FLOAT_MAT3&&(d=3),r.type===e.FLOAT_MAT4&&(d=4),t[h]={type:r.type,location:e.getAttribLocation(n,h),locationSize:d}}return t}function Qt(e){return e!==""}function aa(e,n){const t=n.numSpotLightShadows+n.numSpotLightMaps-n.numSpotLightShadowsWithMaps;return e.replace(/NUM_DIR_LIGHTS/g,n.numDirLights).replace(/NUM_SPOT_LIGHTS/g,n.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,n.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,t).replace(/NUM_RECT_AREA_LIGHTS/g,n.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,n.numPointLights).replace(/NUM_HEMI_LIGHTS/g,n.numHemiLights).replace(/NUM_DIR_LIGHT_SHADOWS/g,n.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,n.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,n.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,n.numPointLightShadows)}function ra(e,n){return e.replace(/NUM_CLIPPING_PLANES/g,n.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,n.numClippingPlanes-n.numClipIntersection)}const mf=/^[ \t]*#include +<([\w\d./]+)>/gm;function Zn(e){return e.replace(mf,vf)}const gf=new Map;function vf(e,n){let t=De[n];if(t===void 0){const i=gf.get(n);if(i!==void 0)t=De[i],console.warn('THREE.WebGLRenderer: Shader chunk "%s" has been deprecated. Use "%s" instead.',n,i);else throw new Error("Can not resolve #include <"+n+">")}return Zn(t)}const Ef=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function oa(e){return e.replace(Ef,Sf)}function Sf(e,n,t,i){let s="";for(let r=parseInt(n);r<parseInt(t);r++)s+=i.replace(/\[\s*i\s*\]/g,"[ "+r+" ]").replace(/UNROLLED_LOOP_INDEX/g,r);return s}function sa(e){let n=`precision ${e.precision} float;
	precision ${e.precision} int;
	precision ${e.precision} sampler2D;
	precision ${e.precision} samplerCube;
	precision ${e.precision} sampler3D;
	precision ${e.precision} sampler2DArray;
	precision ${e.precision} sampler2DShadow;
	precision ${e.precision} samplerCubeShadow;
	precision ${e.precision} sampler2DArrayShadow;
	precision ${e.precision} isampler2D;
	precision ${e.precision} isampler3D;
	precision ${e.precision} isamplerCube;
	precision ${e.precision} isampler2DArray;
	precision ${e.precision} usampler2D;
	precision ${e.precision} usampler3D;
	precision ${e.precision} usamplerCube;
	precision ${e.precision} usampler2DArray;
	`;return e.precision==="highp"?n+=`
#define HIGH_PRECISION`:e.precision==="mediump"?n+=`
#define MEDIUM_PRECISION`:e.precision==="lowp"&&(n+=`
#define LOW_PRECISION`),n}function Mf(e){let n="SHADOWMAP_TYPE_BASIC";return e.shadowMapType===va?n="SHADOWMAP_TYPE_PCF":e.shadowMapType===Qr?n="SHADOWMAP_TYPE_PCF_SOFT":e.shadowMapType===xt&&(n="SHADOWMAP_TYPE_VSM"),n}function Tf(e){let n="ENVMAP_TYPE_CUBE";if(e.envMap)switch(e.envMapMode){case an:case Kt:n="ENVMAP_TYPE_CUBE";break;case Tn:n="ENVMAP_TYPE_CUBE_UV";break}return n}function xf(e){let n="ENVMAP_MODE_REFLECTION";if(e.envMap)switch(e.envMapMode){case Kt:n="ENVMAP_MODE_REFRACTION";break}return n}function Af(e){let n="ENVMAP_BLENDING_NONE";if(e.envMap)switch(e.combine){case uo:n="ENVMAP_BLENDING_MULTIPLY";break;case fo:n="ENVMAP_BLENDING_MIX";break;case co:n="ENVMAP_BLENDING_ADD";break}return n}function Rf(e){const n=e.envMapCubeUVHeight;if(n===null)return null;const t=Math.log2(n)-2,i=1/n;return{texelWidth:1/(3*Math.max(Math.pow(2,t),112)),texelHeight:i,maxMip:t}}function bf(e,n,t,i){const s=e.getContext(),r=t.defines;let h=t.vertexShader,d=t.fragmentShader;const b=Mf(t),S=Tf(t),U=xf(t),T=Af(t),v=Rf(t),A=pf(t),O=hf(r),D=s.createProgram();let c,a,L=t.glslVersion?"#version "+t.glslVersion+`
`:"";t.isRawShaderMaterial?(c=["#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,O].filter(Qt).join(`
`),c.length>0&&(c+=`
`),a=["#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,O].filter(Qt).join(`
`),a.length>0&&(a+=`
`)):(c=[sa(t),"#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,O,t.extensionClipCullDistance?"#define USE_CLIP_DISTANCE":"",t.batching?"#define USE_BATCHING":"",t.batchingColor?"#define USE_BATCHING_COLOR":"",t.instancing?"#define USE_INSTANCING":"",t.instancingColor?"#define USE_INSTANCING_COLOR":"",t.instancingMorph?"#define USE_INSTANCING_MORPH":"",t.useFog&&t.fog?"#define USE_FOG":"",t.useFog&&t.fogExp2?"#define FOG_EXP2":"",t.map?"#define USE_MAP":"",t.envMap?"#define USE_ENVMAP":"",t.envMap?"#define "+U:"",t.lightMap?"#define USE_LIGHTMAP":"",t.aoMap?"#define USE_AOMAP":"",t.bumpMap?"#define USE_BUMPMAP":"",t.normalMap?"#define USE_NORMALMAP":"",t.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",t.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",t.displacementMap?"#define USE_DISPLACEMENTMAP":"",t.emissiveMap?"#define USE_EMISSIVEMAP":"",t.anisotropy?"#define USE_ANISOTROPY":"",t.anisotropyMap?"#define USE_ANISOTROPYMAP":"",t.clearcoatMap?"#define USE_CLEARCOATMAP":"",t.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",t.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",t.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",t.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",t.specularMap?"#define USE_SPECULARMAP":"",t.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",t.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",t.roughnessMap?"#define USE_ROUGHNESSMAP":"",t.metalnessMap?"#define USE_METALNESSMAP":"",t.alphaMap?"#define USE_ALPHAMAP":"",t.alphaHash?"#define USE_ALPHAHASH":"",t.transmission?"#define USE_TRANSMISSION":"",t.transmissionMap?"#define USE_TRANSMISSIONMAP":"",t.thicknessMap?"#define USE_THICKNESSMAP":"",t.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",t.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",t.mapUv?"#define MAP_UV "+t.mapUv:"",t.alphaMapUv?"#define ALPHAMAP_UV "+t.alphaMapUv:"",t.lightMapUv?"#define LIGHTMAP_UV "+t.lightMapUv:"",t.aoMapUv?"#define AOMAP_UV "+t.aoMapUv:"",t.emissiveMapUv?"#define EMISSIVEMAP_UV "+t.emissiveMapUv:"",t.bumpMapUv?"#define BUMPMAP_UV "+t.bumpMapUv:"",t.normalMapUv?"#define NORMALMAP_UV "+t.normalMapUv:"",t.displacementMapUv?"#define DISPLACEMENTMAP_UV "+t.displacementMapUv:"",t.metalnessMapUv?"#define METALNESSMAP_UV "+t.metalnessMapUv:"",t.roughnessMapUv?"#define ROUGHNESSMAP_UV "+t.roughnessMapUv:"",t.anisotropyMapUv?"#define ANISOTROPYMAP_UV "+t.anisotropyMapUv:"",t.clearcoatMapUv?"#define CLEARCOATMAP_UV "+t.clearcoatMapUv:"",t.clearcoatNormalMapUv?"#define CLEARCOAT_NORMALMAP_UV "+t.clearcoatNormalMapUv:"",t.clearcoatRoughnessMapUv?"#define CLEARCOAT_ROUGHNESSMAP_UV "+t.clearcoatRoughnessMapUv:"",t.iridescenceMapUv?"#define IRIDESCENCEMAP_UV "+t.iridescenceMapUv:"",t.iridescenceThicknessMapUv?"#define IRIDESCENCE_THICKNESSMAP_UV "+t.iridescenceThicknessMapUv:"",t.sheenColorMapUv?"#define SHEEN_COLORMAP_UV "+t.sheenColorMapUv:"",t.sheenRoughnessMapUv?"#define SHEEN_ROUGHNESSMAP_UV "+t.sheenRoughnessMapUv:"",t.specularMapUv?"#define SPECULARMAP_UV "+t.specularMapUv:"",t.specularColorMapUv?"#define SPECULAR_COLORMAP_UV "+t.specularColorMapUv:"",t.specularIntensityMapUv?"#define SPECULAR_INTENSITYMAP_UV "+t.specularIntensityMapUv:"",t.transmissionMapUv?"#define TRANSMISSIONMAP_UV "+t.transmissionMapUv:"",t.thicknessMapUv?"#define THICKNESSMAP_UV "+t.thicknessMapUv:"",t.vertexTangents&&t.flatShading===!1?"#define USE_TANGENT":"",t.vertexColors?"#define USE_COLOR":"",t.vertexAlphas?"#define USE_COLOR_ALPHA":"",t.vertexUv1s?"#define USE_UV1":"",t.vertexUv2s?"#define USE_UV2":"",t.vertexUv3s?"#define USE_UV3":"",t.pointsUvs?"#define USE_POINTS_UV":"",t.flatShading?"#define FLAT_SHADED":"",t.skinning?"#define USE_SKINNING":"",t.morphTargets?"#define USE_MORPHTARGETS":"",t.morphNormals&&t.flatShading===!1?"#define USE_MORPHNORMALS":"",t.morphColors?"#define USE_MORPHCOLORS":"",t.morphTargetsCount>0?"#define MORPHTARGETS_TEXTURE_STRIDE "+t.morphTextureStride:"",t.morphTargetsCount>0?"#define MORPHTARGETS_COUNT "+t.morphTargetsCount:"",t.doubleSided?"#define DOUBLE_SIDED":"",t.flipSided?"#define FLIP_SIDED":"",t.shadowMapEnabled?"#define USE_SHADOWMAP":"",t.shadowMapEnabled?"#define "+b:"",t.sizeAttenuation?"#define USE_SIZEATTENUATION":"",t.numLightProbes>0?"#define USE_LIGHT_PROBES":"",t.logarithmicDepthBuffer?"#define USE_LOGDEPTHBUF":"",t.reverseDepthBuffer?"#define USE_REVERSEDEPTHBUF":"","uniform mat4 modelMatrix;","uniform mat4 modelViewMatrix;","uniform mat4 projectionMatrix;","uniform mat4 viewMatrix;","uniform mat3 normalMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;","#ifdef USE_INSTANCING","	attribute mat4 instanceMatrix;","#endif","#ifdef USE_INSTANCING_COLOR","	attribute vec3 instanceColor;","#endif","#ifdef USE_INSTANCING_MORPH","	uniform sampler2D morphTexture;","#endif","attribute vec3 position;","attribute vec3 normal;","attribute vec2 uv;","#ifdef USE_UV1","	attribute vec2 uv1;","#endif","#ifdef USE_UV2","	attribute vec2 uv2;","#endif","#ifdef USE_UV3","	attribute vec2 uv3;","#endif","#ifdef USE_TANGENT","	attribute vec4 tangent;","#endif","#if defined( USE_COLOR_ALPHA )","	attribute vec4 color;","#elif defined( USE_COLOR )","	attribute vec3 color;","#endif","#ifdef USE_SKINNING","	attribute vec4 skinIndex;","	attribute vec4 skinWeight;","#endif",`
`].filter(Qt).join(`
`),a=[sa(t),"#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,O,t.useFog&&t.fog?"#define USE_FOG":"",t.useFog&&t.fogExp2?"#define FOG_EXP2":"",t.alphaToCoverage?"#define ALPHA_TO_COVERAGE":"",t.map?"#define USE_MAP":"",t.matcap?"#define USE_MATCAP":"",t.envMap?"#define USE_ENVMAP":"",t.envMap?"#define "+S:"",t.envMap?"#define "+U:"",t.envMap?"#define "+T:"",v?"#define CUBEUV_TEXEL_WIDTH "+v.texelWidth:"",v?"#define CUBEUV_TEXEL_HEIGHT "+v.texelHeight:"",v?"#define CUBEUV_MAX_MIP "+v.maxMip+".0":"",t.lightMap?"#define USE_LIGHTMAP":"",t.aoMap?"#define USE_AOMAP":"",t.bumpMap?"#define USE_BUMPMAP":"",t.normalMap?"#define USE_NORMALMAP":"",t.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",t.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",t.emissiveMap?"#define USE_EMISSIVEMAP":"",t.anisotropy?"#define USE_ANISOTROPY":"",t.anisotropyMap?"#define USE_ANISOTROPYMAP":"",t.clearcoat?"#define USE_CLEARCOAT":"",t.clearcoatMap?"#define USE_CLEARCOATMAP":"",t.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",t.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",t.dispersion?"#define USE_DISPERSION":"",t.iridescence?"#define USE_IRIDESCENCE":"",t.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",t.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",t.specularMap?"#define USE_SPECULARMAP":"",t.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",t.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",t.roughnessMap?"#define USE_ROUGHNESSMAP":"",t.metalnessMap?"#define USE_METALNESSMAP":"",t.alphaMap?"#define USE_ALPHAMAP":"",t.alphaTest?"#define USE_ALPHATEST":"",t.alphaHash?"#define USE_ALPHAHASH":"",t.sheen?"#define USE_SHEEN":"",t.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",t.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",t.transmission?"#define USE_TRANSMISSION":"",t.transmissionMap?"#define USE_TRANSMISSIONMAP":"",t.thicknessMap?"#define USE_THICKNESSMAP":"",t.vertexTangents&&t.flatShading===!1?"#define USE_TANGENT":"",t.vertexColors||t.instancingColor||t.batchingColor?"#define USE_COLOR":"",t.vertexAlphas?"#define USE_COLOR_ALPHA":"",t.vertexUv1s?"#define USE_UV1":"",t.vertexUv2s?"#define USE_UV2":"",t.vertexUv3s?"#define USE_UV3":"",t.pointsUvs?"#define USE_POINTS_UV":"",t.gradientMap?"#define USE_GRADIENTMAP":"",t.flatShading?"#define FLAT_SHADED":"",t.doubleSided?"#define DOUBLE_SIDED":"",t.flipSided?"#define FLIP_SIDED":"",t.shadowMapEnabled?"#define USE_SHADOWMAP":"",t.shadowMapEnabled?"#define "+b:"",t.premultipliedAlpha?"#define PREMULTIPLIED_ALPHA":"",t.numLightProbes>0?"#define USE_LIGHT_PROBES":"",t.decodeVideoTexture?"#define DECODE_VIDEO_TEXTURE":"",t.decodeVideoTextureEmissive?"#define DECODE_VIDEO_TEXTURE_EMISSIVE":"",t.logarithmicDepthBuffer?"#define USE_LOGDEPTHBUF":"",t.reverseDepthBuffer?"#define USE_REVERSEDEPTHBUF":"","uniform mat4 viewMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;",t.toneMapping!==Ct?"#define TONE_MAPPING":"",t.toneMapping!==Ct?De.tonemapping_pars_fragment:"",t.toneMapping!==Ct?df("toneMapping",t.toneMapping):"",t.dithering?"#define DITHERING":"",t.opaque?"#define OPAQUE":"",De.colorspace_pars_fragment,ff("linearToOutputTexel",t.outputColorSpace),uf(),t.useDepthPacking?"#define DEPTH_PACKING "+t.depthPacking:"",`
`].filter(Qt).join(`
`)),h=Zn(h),h=aa(h,t),h=ra(h,t),d=Zn(d),d=aa(d,t),d=ra(d,t),h=oa(h),d=oa(d),t.isRawShaderMaterial!==!0&&(L=`#version 300 es
`,c=[A,"#define attribute in","#define varying out","#define texture2D texture"].join(`
`)+`
`+c,a=["#define varying in",t.glslVersion===Bi?"":"layout(location = 0) out highp vec4 pc_fragColor;",t.glslVersion===Bi?"":"#define gl_FragColor pc_fragColor","#define gl_FragDepthEXT gl_FragDepth","#define texture2D texture","#define textureCube texture","#define texture2DProj textureProj","#define texture2DLodEXT textureLod","#define texture2DProjLodEXT textureProjLod","#define textureCubeLodEXT textureLod","#define texture2DGradEXT textureGrad","#define texture2DProjGradEXT textureProjGrad","#define textureCubeGradEXT textureGrad"].join(`
`)+`
`+a);const x=L+c+h,m=L+a+d,G=ta(s,s.VERTEX_SHADER,x),P=ta(s,s.FRAGMENT_SHADER,m);s.attachShader(D,G),s.attachShader(D,P),t.index0AttributeName!==void 0?s.bindAttribLocation(D,0,t.index0AttributeName):t.morphTargets===!0&&s.bindAttribLocation(D,0,"position"),s.linkProgram(D);function I(R){if(e.debug.checkShaderErrors){const K=s.getProgramInfoLog(D).trim(),V=s.getShaderInfoLog(G).trim(),Y=s.getShaderInfoLog(P).trim();let j=!0,W=!0;if(s.getProgramParameter(D,s.LINK_STATUS)===!1)if(j=!1,typeof e.debug.onShaderError=="function")e.debug.onShaderError(s,D,G,P);else{const J=ia(s,G,"vertex"),F=ia(s,P,"fragment");console.error("THREE.WebGLProgram: Shader Error "+s.getError()+" - VALIDATE_STATUS "+s.getProgramParameter(D,s.VALIDATE_STATUS)+`

Material Name: `+R.name+`
Material Type: `+R.type+`

Program Info Log: `+K+`
`+J+`
`+F)}else K!==""?console.warn("THREE.WebGLProgram: Program Info Log:",K):(V===""||Y==="")&&(W=!1);W&&(R.diagnostics={runnable:j,programLog:K,vertexShader:{log:V,prefix:c},fragmentShader:{log:Y,prefix:a}})}s.deleteShader(G),s.deleteShader(P),H=new mn(s,D),p=_f(s,D)}let H;this.getUniforms=function(){return H===void 0&&I(this),H};let p;this.getAttributes=function(){return p===void 0&&I(this),p};let f=t.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return f===!1&&(f=s.getProgramParameter(D,of)),f},this.destroy=function(){i.releaseStatesOfProgram(this),s.deleteProgram(D),this.program=void 0},this.type=t.shaderType,this.name=t.shaderName,this.id=sf++,this.cacheKey=n,this.usedTimes=1,this.program=D,this.vertexShader=G,this.fragmentShader=P,this}let Cf=0;class Pf{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(n){const t=n.vertexShader,i=n.fragmentShader,s=this._getShaderStage(t),r=this._getShaderStage(i),h=this._getShaderCacheForMaterial(n);return h.has(s)===!1&&(h.add(s),s.usedTimes++),h.has(r)===!1&&(h.add(r),r.usedTimes++),this}remove(n){const t=this.materialCache.get(n);for(const i of t)i.usedTimes--,i.usedTimes===0&&this.shaderCache.delete(i.code);return this.materialCache.delete(n),this}getVertexShaderID(n){return this._getShaderStage(n.vertexShader).id}getFragmentShaderID(n){return this._getShaderStage(n.fragmentShader).id}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(n){const t=this.materialCache;let i=t.get(n);return i===void 0&&(i=new Set,t.set(n,i)),i}_getShaderStage(n){const t=this.shaderCache;let i=t.get(n);return i===void 0&&(i=new Df(n),t.set(n,i)),i}}class Df{constructor(n){this.id=Cf++,this.code=n,this.usedTimes=0}}function Lf(e,n,t,i,s,r,h){const d=new jr,b=new Pf,S=new Set,U=[],T=s.logarithmicDepthBuffer,v=s.vertexTextures;let A=s.precision;const O={MeshDepthMaterial:"depth",MeshDistanceMaterial:"distanceRGBA",MeshNormalMaterial:"normal",MeshBasicMaterial:"basic",MeshLambertMaterial:"lambert",MeshPhongMaterial:"phong",MeshToonMaterial:"toon",MeshStandardMaterial:"physical",MeshPhysicalMaterial:"physical",MeshMatcapMaterial:"matcap",LineBasicMaterial:"basic",LineDashedMaterial:"dashed",PointsMaterial:"points",ShadowMaterial:"shadow",SpriteMaterial:"sprite"};function D(p){return S.add(p),p===0?"uv":`uv${p}`}function c(p,f,R,K,V){const Y=K.fog,j=V.geometry,W=p.isMeshStandardMaterial?K.environment:null,J=(p.isMeshStandardMaterial?t:n).get(p.envMap||W),F=J&&J.mapping===Tn?J.image.height:null,he=O[p.type];p.precision!==null&&(A=s.getMaxPrecision(p.precision),A!==p.precision&&console.warn("THREE.WebGLProgram.getParameters:",p.precision,"not supported, using",A,"instead."));const Se=j.morphAttributes.position||j.morphAttributes.normal||j.morphAttributes.color,Le=Se!==void 0?Se.length:0;let Ge=0;j.morphAttributes.position!==void 0&&(Ge=1),j.morphAttributes.normal!==void 0&&(Ge=2),j.morphAttributes.color!==void 0&&(Ge=3);let Qe,z,Q,de;if(he){const ze=Mt[he];Qe=ze.vertexShader,z=ze.fragmentShader}else Qe=p.vertexShader,z=p.fragmentShader,b.update(p),Q=b.getVertexShaderID(p),de=b.getFragmentShaderID(p);const ne=e.getRenderTarget(),ve=e.state.buffers.depth.getReversed(),He=V.isInstancedMesh===!0,xe=V.isBatchedMesh===!0,tt=!!p.map,je=!!p.matcap,we=!!J,_=!!p.aoMap,_t=!!p.lightMap,Ne=!!p.bumpMap,ye=!!p.normalMap,_e=!!p.displacementMap,Ye=!!p.emissiveMap,pe=!!p.metalnessMap,u=!!p.roughnessMap,o=p.anisotropy>0,C=p.clearcoat>0,k=p.dispersion>0,q=p.iridescence>0,B=p.sheen>0,ue=p.transmission>0,ie=o&&!!p.anisotropyMap,Ee=C&&!!p.clearcoatMap,Me=C&&!!p.clearcoatNormalMap,Z=C&&!!p.clearcoatRoughnessMap,le=q&&!!p.iridescenceMap,Te=q&&!!p.iridescenceThicknessMap,Re=B&&!!p.sheenColorMap,ce=B&&!!p.sheenRoughnessMap,Ie=!!p.specularMap,Pe=!!p.specularColorMap,Xe=!!p.specularIntensityMap,g=ue&&!!p.transmissionMap,ae=ue&&!!p.thicknessMap,N=!!p.gradientMap,X=!!p.alphaMap,oe=p.alphaTest>0,re=!!p.alphaHash,Ce=!!p.extensions;let Je=Ct;p.toneMapped&&(ne===null||ne.isXRRenderTarget===!0)&&(Je=e.toneMapping);const lt={shaderID:he,shaderType:p.type,shaderName:p.name,vertexShader:Qe,fragmentShader:z,defines:p.defines,customVertexShaderID:Q,customFragmentShaderID:de,isRawShaderMaterial:p.isRawShaderMaterial===!0,glslVersion:p.glslVersion,precision:A,batching:xe,batchingColor:xe&&V._colorsTexture!==null,instancing:He,instancingColor:He&&V.instanceColor!==null,instancingMorph:He&&V.morphTexture!==null,supportsVertexTextures:v,outputColorSpace:ne===null?e.outputColorSpace:ne.isXRRenderTarget===!0?ne.texture.colorSpace:Mn,alphaToCoverage:!!p.alphaToCoverage,map:tt,matcap:je,envMap:we,envMapMode:we&&J.mapping,envMapCubeUVHeight:F,aoMap:_,lightMap:_t,bumpMap:Ne,normalMap:ye,displacementMap:v&&_e,emissiveMap:Ye,normalMapObjectSpace:ye&&p.normalMapType===Xr,normalMapTangentSpace:ye&&p.normalMapType===Wr,metalnessMap:pe,roughnessMap:u,anisotropy:o,anisotropyMap:ie,clearcoat:C,clearcoatMap:Ee,clearcoatNormalMap:Me,clearcoatRoughnessMap:Z,dispersion:k,iridescence:q,iridescenceMap:le,iridescenceThicknessMap:Te,sheen:B,sheenColorMap:Re,sheenRoughnessMap:ce,specularMap:Ie,specularColorMap:Pe,specularIntensityMap:Xe,transmission:ue,transmissionMap:g,thicknessMap:ae,gradientMap:N,opaque:p.transparent===!1&&p.blending===_n&&p.alphaToCoverage===!1,alphaMap:X,alphaTest:oe,alphaHash:re,combine:p.combine,mapUv:tt&&D(p.map.channel),aoMapUv:_&&D(p.aoMap.channel),lightMapUv:_t&&D(p.lightMap.channel),bumpMapUv:Ne&&D(p.bumpMap.channel),normalMapUv:ye&&D(p.normalMap.channel),displacementMapUv:_e&&D(p.displacementMap.channel),emissiveMapUv:Ye&&D(p.emissiveMap.channel),metalnessMapUv:pe&&D(p.metalnessMap.channel),roughnessMapUv:u&&D(p.roughnessMap.channel),anisotropyMapUv:ie&&D(p.anisotropyMap.channel),clearcoatMapUv:Ee&&D(p.clearcoatMap.channel),clearcoatNormalMapUv:Me&&D(p.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:Z&&D(p.clearcoatRoughnessMap.channel),iridescenceMapUv:le&&D(p.iridescenceMap.channel),iridescenceThicknessMapUv:Te&&D(p.iridescenceThicknessMap.channel),sheenColorMapUv:Re&&D(p.sheenColorMap.channel),sheenRoughnessMapUv:ce&&D(p.sheenRoughnessMap.channel),specularMapUv:Ie&&D(p.specularMap.channel),specularColorMapUv:Pe&&D(p.specularColorMap.channel),specularIntensityMapUv:Xe&&D(p.specularIntensityMap.channel),transmissionMapUv:g&&D(p.transmissionMap.channel),thicknessMapUv:ae&&D(p.thicknessMap.channel),alphaMapUv:X&&D(p.alphaMap.channel),vertexTangents:!!j.attributes.tangent&&(ye||o),vertexColors:p.vertexColors,vertexAlphas:p.vertexColors===!0&&!!j.attributes.color&&j.attributes.color.itemSize===4,pointsUvs:V.isPoints===!0&&!!j.attributes.uv&&(tt||X),fog:!!Y,useFog:p.fog===!0,fogExp2:!!Y&&Y.isFogExp2,flatShading:p.flatShading===!0,sizeAttenuation:p.sizeAttenuation===!0,logarithmicDepthBuffer:T,reverseDepthBuffer:ve,skinning:V.isSkinnedMesh===!0,morphTargets:j.morphAttributes.position!==void 0,morphNormals:j.morphAttributes.normal!==void 0,morphColors:j.morphAttributes.color!==void 0,morphTargetsCount:Le,morphTextureStride:Ge,numDirLights:f.directional.length,numPointLights:f.point.length,numSpotLights:f.spot.length,numSpotLightMaps:f.spotLightMap.length,numRectAreaLights:f.rectArea.length,numHemiLights:f.hemi.length,numDirLightShadows:f.directionalShadowMap.length,numPointLightShadows:f.pointShadowMap.length,numSpotLightShadows:f.spotShadowMap.length,numSpotLightShadowsWithMaps:f.numSpotLightShadowsWithMaps,numLightProbes:f.numLightProbes,numClippingPlanes:h.numPlanes,numClipIntersection:h.numIntersection,dithering:p.dithering,shadowMapEnabled:e.shadowMap.enabled&&R.length>0,shadowMapType:e.shadowMap.type,toneMapping:Je,decodeVideoTexture:tt&&p.map.isVideoTexture===!0&&it.getTransfer(p.map.colorSpace)===Ke,decodeVideoTextureEmissive:Ye&&p.emissiveMap.isVideoTexture===!0&&it.getTransfer(p.emissiveMap.colorSpace)===Ke,premultipliedAlpha:p.premultipliedAlpha,doubleSided:p.side===At,flipSided:p.side===vt,useDepthPacking:p.depthPacking>=0,depthPacking:p.depthPacking||0,index0AttributeName:p.index0AttributeName,extensionClipCullDistance:Ce&&p.extensions.clipCullDistance===!0&&i.has("WEBGL_clip_cull_distance"),extensionMultiDraw:(Ce&&p.extensions.multiDraw===!0||xe)&&i.has("WEBGL_multi_draw"),rendererExtensionParallelShaderCompile:i.has("KHR_parallel_shader_compile"),customProgramCacheKey:p.customProgramCacheKey()};return lt.vertexUv1s=S.has(1),lt.vertexUv2s=S.has(2),lt.vertexUv3s=S.has(3),S.clear(),lt}function a(p){const f=[];if(p.shaderID?f.push(p.shaderID):(f.push(p.customVertexShaderID),f.push(p.customFragmentShaderID)),p.defines!==void 0)for(const R in p.defines)f.push(R),f.push(p.defines[R]);return p.isRawShaderMaterial===!1&&(L(f,p),x(f,p),f.push(e.outputColorSpace)),f.push(p.customProgramCacheKey),f.join()}function L(p,f){p.push(f.precision),p.push(f.outputColorSpace),p.push(f.envMapMode),p.push(f.envMapCubeUVHeight),p.push(f.mapUv),p.push(f.alphaMapUv),p.push(f.lightMapUv),p.push(f.aoMapUv),p.push(f.bumpMapUv),p.push(f.normalMapUv),p.push(f.displacementMapUv),p.push(f.emissiveMapUv),p.push(f.metalnessMapUv),p.push(f.roughnessMapUv),p.push(f.anisotropyMapUv),p.push(f.clearcoatMapUv),p.push(f.clearcoatNormalMapUv),p.push(f.clearcoatRoughnessMapUv),p.push(f.iridescenceMapUv),p.push(f.iridescenceThicknessMapUv),p.push(f.sheenColorMapUv),p.push(f.sheenRoughnessMapUv),p.push(f.specularMapUv),p.push(f.specularColorMapUv),p.push(f.specularIntensityMapUv),p.push(f.transmissionMapUv),p.push(f.thicknessMapUv),p.push(f.combine),p.push(f.fogExp2),p.push(f.sizeAttenuation),p.push(f.morphTargetsCount),p.push(f.morphAttributeCount),p.push(f.numDirLights),p.push(f.numPointLights),p.push(f.numSpotLights),p.push(f.numSpotLightMaps),p.push(f.numHemiLights),p.push(f.numRectAreaLights),p.push(f.numDirLightShadows),p.push(f.numPointLightShadows),p.push(f.numSpotLightShadows),p.push(f.numSpotLightShadowsWithMaps),p.push(f.numLightProbes),p.push(f.shadowMapType),p.push(f.toneMapping),p.push(f.numClippingPlanes),p.push(f.numClipIntersection),p.push(f.depthPacking)}function x(p,f){d.disableAll(),f.supportsVertexTextures&&d.enable(0),f.instancing&&d.enable(1),f.instancingColor&&d.enable(2),f.instancingMorph&&d.enable(3),f.matcap&&d.enable(4),f.envMap&&d.enable(5),f.normalMapObjectSpace&&d.enable(6),f.normalMapTangentSpace&&d.enable(7),f.clearcoat&&d.enable(8),f.iridescence&&d.enable(9),f.alphaTest&&d.enable(10),f.vertexColors&&d.enable(11),f.vertexAlphas&&d.enable(12),f.vertexUv1s&&d.enable(13),f.vertexUv2s&&d.enable(14),f.vertexUv3s&&d.enable(15),f.vertexTangents&&d.enable(16),f.anisotropy&&d.enable(17),f.alphaHash&&d.enable(18),f.batching&&d.enable(19),f.dispersion&&d.enable(20),f.batchingColor&&d.enable(21),p.push(d.mask),d.disableAll(),f.fog&&d.enable(0),f.useFog&&d.enable(1),f.flatShading&&d.enable(2),f.logarithmicDepthBuffer&&d.enable(3),f.reverseDepthBuffer&&d.enable(4),f.skinning&&d.enable(5),f.morphTargets&&d.enable(6),f.morphNormals&&d.enable(7),f.morphColors&&d.enable(8),f.premultipliedAlpha&&d.enable(9),f.shadowMapEnabled&&d.enable(10),f.doubleSided&&d.enable(11),f.flipSided&&d.enable(12),f.useDepthPacking&&d.enable(13),f.dithering&&d.enable(14),f.transmission&&d.enable(15),f.sheen&&d.enable(16),f.opaque&&d.enable(17),f.pointsUvs&&d.enable(18),f.decodeVideoTexture&&d.enable(19),f.decodeVideoTextureEmissive&&d.enable(20),f.alphaToCoverage&&d.enable(21),p.push(d.mask)}function m(p){const f=O[p.type];let R;if(f){const K=Mt[f];R=zr.clone(K.uniforms)}else R=p.uniforms;return R}function G(p,f){let R;for(let K=0,V=U.length;K<V;K++){const Y=U[K];if(Y.cacheKey===f){R=Y,++R.usedTimes;break}}return R===void 0&&(R=new bf(e,f,p,r),U.push(R)),R}function P(p){if(--p.usedTimes===0){const f=U.indexOf(p);U[f]=U[U.length-1],U.pop(),p.destroy()}}function I(p){b.remove(p)}function H(){b.dispose()}return{getParameters:c,getProgramCacheKey:a,getUniforms:m,acquireProgram:G,releaseProgram:P,releaseShaderCache:I,programs:U,dispose:H}}function Uf(){let e=new WeakMap;function n(h){return e.has(h)}function t(h){let d=e.get(h);return d===void 0&&(d={},e.set(h,d)),d}function i(h){e.delete(h)}function s(h,d,b){e.get(h)[d]=b}function r(){e=new WeakMap}return{has:n,get:t,remove:i,update:s,dispose:r}}function wf(e,n){return e.groupOrder!==n.groupOrder?e.groupOrder-n.groupOrder:e.renderOrder!==n.renderOrder?e.renderOrder-n.renderOrder:e.material.id!==n.material.id?e.material.id-n.material.id:e.z!==n.z?e.z-n.z:e.id-n.id}function la(e,n){return e.groupOrder!==n.groupOrder?e.groupOrder-n.groupOrder:e.renderOrder!==n.renderOrder?e.renderOrder-n.renderOrder:e.z!==n.z?n.z-e.z:e.id-n.id}function ca(){const e=[];let n=0;const t=[],i=[],s=[];function r(){n=0,t.length=0,i.length=0,s.length=0}function h(T,v,A,O,D,c){let a=e[n];return a===void 0?(a={id:T.id,object:T,geometry:v,material:A,groupOrder:O,renderOrder:T.renderOrder,z:D,group:c},e[n]=a):(a.id=T.id,a.object=T,a.geometry=v,a.material=A,a.groupOrder=O,a.renderOrder=T.renderOrder,a.z=D,a.group=c),n++,a}function d(T,v,A,O,D,c){const a=h(T,v,A,O,D,c);A.transmission>0?i.push(a):A.transparent===!0?s.push(a):t.push(a)}function b(T,v,A,O,D,c){const a=h(T,v,A,O,D,c);A.transmission>0?i.unshift(a):A.transparent===!0?s.unshift(a):t.unshift(a)}function S(T,v){t.length>1&&t.sort(T||wf),i.length>1&&i.sort(v||la),s.length>1&&s.sort(v||la)}function U(){for(let T=n,v=e.length;T<v;T++){const A=e[T];if(A.id===null)break;A.id=null,A.object=null,A.geometry=null,A.material=null,A.group=null}}return{opaque:t,transmissive:i,transparent:s,init:r,push:d,unshift:b,finish:U,sort:S}}function yf(){let e=new WeakMap;function n(i,s){const r=e.get(i);let h;return r===void 0?(h=new ca,e.set(i,[h])):s>=r.length?(h=new ca,r.push(h)):h=r[s],h}function t(){e=new WeakMap}return{get:n,dispose:t}}function If(){const e={};return{get:function(n){if(e[n.id]!==void 0)return e[n.id];let t;switch(n.type){case"DirectionalLight":t={direction:new Ue,color:new $e};break;case"SpotLight":t={position:new Ue,direction:new Ue,color:new $e,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case"PointLight":t={position:new Ue,color:new $e,distance:0,decay:0};break;case"HemisphereLight":t={direction:new Ue,skyColor:new $e,groundColor:new $e};break;case"RectAreaLight":t={color:new $e,position:new Ue,halfWidth:new Ue,halfHeight:new Ue};break}return e[n.id]=t,t}}}function Nf(){const e={};return{get:function(n){if(e[n.id]!==void 0)return e[n.id];let t;switch(n.type){case"DirectionalLight":t={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new qe};break;case"SpotLight":t={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new qe};break;case"PointLight":t={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new qe,shadowCameraNear:1,shadowCameraFar:1e3};break}return e[n.id]=t,t}}}let Of=0;function Ff(e,n){return(n.castShadow?2:0)-(e.castShadow?2:0)+(n.map?1:0)-(e.map?1:0)}function Bf(e){const n=new If,t=Nf(),i={version:0,hash:{directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1,numLightProbes:-1},ambient:[0,0,0],probe:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0,numLightProbes:0};for(let S=0;S<9;S++)i.probe.push(new Ue);const s=new Ue,r=new Xt,h=new Xt;function d(S){let U=0,T=0,v=0;for(let p=0;p<9;p++)i.probe[p].set(0,0,0);let A=0,O=0,D=0,c=0,a=0,L=0,x=0,m=0,G=0,P=0,I=0;S.sort(Ff);for(let p=0,f=S.length;p<f;p++){const R=S[p],K=R.color,V=R.intensity,Y=R.distance,j=R.shadow&&R.shadow.map?R.shadow.map.texture:null;if(R.isAmbientLight)U+=K.r*V,T+=K.g*V,v+=K.b*V;else if(R.isLightProbe){for(let W=0;W<9;W++)i.probe[W].addScaledVector(R.sh.coefficients[W],V);I++}else if(R.isDirectionalLight){const W=n.get(R);if(W.color.copy(R.color).multiplyScalar(R.intensity),R.castShadow){const J=R.shadow,F=t.get(R);F.shadowIntensity=J.intensity,F.shadowBias=J.bias,F.shadowNormalBias=J.normalBias,F.shadowRadius=J.radius,F.shadowMapSize=J.mapSize,i.directionalShadow[A]=F,i.directionalShadowMap[A]=j,i.directionalShadowMatrix[A]=R.shadow.matrix,L++}i.directional[A]=W,A++}else if(R.isSpotLight){const W=n.get(R);W.position.setFromMatrixPosition(R.matrixWorld),W.color.copy(K).multiplyScalar(V),W.distance=Y,W.coneCos=Math.cos(R.angle),W.penumbraCos=Math.cos(R.angle*(1-R.penumbra)),W.decay=R.decay,i.spot[D]=W;const J=R.shadow;if(R.map&&(i.spotLightMap[G]=R.map,G++,J.updateMatrices(R),R.castShadow&&P++),i.spotLightMatrix[D]=J.matrix,R.castShadow){const F=t.get(R);F.shadowIntensity=J.intensity,F.shadowBias=J.bias,F.shadowNormalBias=J.normalBias,F.shadowRadius=J.radius,F.shadowMapSize=J.mapSize,i.spotShadow[D]=F,i.spotShadowMap[D]=j,m++}D++}else if(R.isRectAreaLight){const W=n.get(R);W.color.copy(K).multiplyScalar(V),W.halfWidth.set(R.width*.5,0,0),W.halfHeight.set(0,R.height*.5,0),i.rectArea[c]=W,c++}else if(R.isPointLight){const W=n.get(R);if(W.color.copy(R.color).multiplyScalar(R.intensity),W.distance=R.distance,W.decay=R.decay,R.castShadow){const J=R.shadow,F=t.get(R);F.shadowIntensity=J.intensity,F.shadowBias=J.bias,F.shadowNormalBias=J.normalBias,F.shadowRadius=J.radius,F.shadowMapSize=J.mapSize,F.shadowCameraNear=J.camera.near,F.shadowCameraFar=J.camera.far,i.pointShadow[O]=F,i.pointShadowMap[O]=j,i.pointShadowMatrix[O]=R.shadow.matrix,x++}i.point[O]=W,O++}else if(R.isHemisphereLight){const W=n.get(R);W.skyColor.copy(R.color).multiplyScalar(V),W.groundColor.copy(R.groundColor).multiplyScalar(V),i.hemi[a]=W,a++}}c>0&&(e.has("OES_texture_float_linear")===!0?(i.rectAreaLTC1=ee.LTC_FLOAT_1,i.rectAreaLTC2=ee.LTC_FLOAT_2):(i.rectAreaLTC1=ee.LTC_HALF_1,i.rectAreaLTC2=ee.LTC_HALF_2)),i.ambient[0]=U,i.ambient[1]=T,i.ambient[2]=v;const H=i.hash;(H.directionalLength!==A||H.pointLength!==O||H.spotLength!==D||H.rectAreaLength!==c||H.hemiLength!==a||H.numDirectionalShadows!==L||H.numPointShadows!==x||H.numSpotShadows!==m||H.numSpotMaps!==G||H.numLightProbes!==I)&&(i.directional.length=A,i.spot.length=D,i.rectArea.length=c,i.point.length=O,i.hemi.length=a,i.directionalShadow.length=L,i.directionalShadowMap.length=L,i.pointShadow.length=x,i.pointShadowMap.length=x,i.spotShadow.length=m,i.spotShadowMap.length=m,i.directionalShadowMatrix.length=L,i.pointShadowMatrix.length=x,i.spotLightMatrix.length=m+G-P,i.spotLightMap.length=G,i.numSpotLightShadowsWithMaps=P,i.numLightProbes=I,H.directionalLength=A,H.pointLength=O,H.spotLength=D,H.rectAreaLength=c,H.hemiLength=a,H.numDirectionalShadows=L,H.numPointShadows=x,H.numSpotShadows=m,H.numSpotMaps=G,H.numLightProbes=I,i.version=Of++)}function b(S,U){let T=0,v=0,A=0,O=0,D=0;const c=U.matrixWorldInverse;for(let a=0,L=S.length;a<L;a++){const x=S[a];if(x.isDirectionalLight){const m=i.directional[T];m.direction.setFromMatrixPosition(x.matrixWorld),s.setFromMatrixPosition(x.target.matrixWorld),m.direction.sub(s),m.direction.transformDirection(c),T++}else if(x.isSpotLight){const m=i.spot[A];m.position.setFromMatrixPosition(x.matrixWorld),m.position.applyMatrix4(c),m.direction.setFromMatrixPosition(x.matrixWorld),s.setFromMatrixPosition(x.target.matrixWorld),m.direction.sub(s),m.direction.transformDirection(c),A++}else if(x.isRectAreaLight){const m=i.rectArea[O];m.position.setFromMatrixPosition(x.matrixWorld),m.position.applyMatrix4(c),h.identity(),r.copy(x.matrixWorld),r.premultiply(c),h.extractRotation(r),m.halfWidth.set(x.width*.5,0,0),m.halfHeight.set(0,x.height*.5,0),m.halfWidth.applyMatrix4(h),m.halfHeight.applyMatrix4(h),O++}else if(x.isPointLight){const m=i.point[v];m.position.setFromMatrixPosition(x.matrixWorld),m.position.applyMatrix4(c),v++}else if(x.isHemisphereLight){const m=i.hemi[D];m.direction.setFromMatrixPosition(x.matrixWorld),m.direction.transformDirection(c),D++}}}return{setup:d,setupView:b,state:i}}function fa(e){const n=new Bf(e),t=[],i=[];function s(U){S.camera=U,t.length=0,i.length=0}function r(U){t.push(U)}function h(U){i.push(U)}function d(){n.setup(t)}function b(U){n.setupView(t,U)}const S={lightsArray:t,shadowsArray:i,camera:null,lights:n,transmissionRenderTarget:{}};return{init:s,state:S,setupLights:d,setupLightsView:b,pushLight:r,pushShadow:h}}function Hf(e){let n=new WeakMap;function t(s,r=0){const h=n.get(s);let d;return h===void 0?(d=new fa(e),n.set(s,[d])):r>=h.length?(d=new fa(e),h.push(d)):d=h[r],d}function i(){n=new WeakMap}return{get:t,dispose:i}}const Gf=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,Vf=`uniform sampler2D shadow_pass;
uniform vec2 resolution;
uniform float radius;
#include <packing>
void main() {
	const float samples = float( VSM_SAMPLES );
	float mean = 0.0;
	float squared_mean = 0.0;
	float uvStride = samples <= 1.0 ? 0.0 : 2.0 / ( samples - 1.0 );
	float uvStart = samples <= 1.0 ? 0.0 : - 1.0;
	for ( float i = 0.0; i < samples; i ++ ) {
		float uvOffset = uvStart + i * uvStride;
		#ifdef HORIZONTAL_PASS
			vec2 distribution = unpackRGBATo2Half( texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( uvOffset, 0.0 ) * radius ) / resolution ) );
			mean += distribution.x;
			squared_mean += distribution.y * distribution.y + distribution.x * distribution.x;
		#else
			float depth = unpackRGBAToDepth( texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( 0.0, uvOffset ) * radius ) / resolution ) );
			mean += depth;
			squared_mean += depth * depth;
		#endif
	}
	mean = mean / samples;
	squared_mean = squared_mean / samples;
	float std_dev = sqrt( squared_mean - mean * mean );
	gl_FragColor = pack2HalfToRGBA( vec2( mean, std_dev ) );
}`;function kf(e,n,t){let i=new pa;const s=new qe,r=new qe,h=new pt,d=new Pr({depthPacking:Dr}),b=new Lr,S={},U=t.maxTextureSize,T={[en]:vt,[vt]:en,[At]:At},v=new Ft({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new qe},radius:{value:4}},vertexShader:Gf,fragmentShader:Vf}),A=v.clone();A.defines.HORIZONTAL_PASS=1;const O=new ga;O.setAttribute("position",new hn(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));const D=new bt(O,v),c=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=va;let a=this.type;this.render=function(P,I,H){if(c.enabled===!1||c.autoUpdate===!1&&c.needsUpdate===!1||P.length===0)return;const p=e.getRenderTarget(),f=e.getActiveCubeFace(),R=e.getActiveMipmapLevel(),K=e.state;K.setBlending(Nt),K.buffers.color.setClear(1,1,1,1),K.buffers.depth.setTest(!0),K.setScissorTest(!1);const V=a!==xt&&this.type===xt,Y=a===xt&&this.type!==xt;for(let j=0,W=P.length;j<W;j++){const J=P[j],F=J.shadow;if(F===void 0){console.warn("THREE.WebGLShadowMap:",J,"has no shadow.");continue}if(F.autoUpdate===!1&&F.needsUpdate===!1)continue;s.copy(F.mapSize);const he=F.getFrameExtents();if(s.multiply(he),r.copy(F.mapSize),(s.x>U||s.y>U)&&(s.x>U&&(r.x=Math.floor(U/he.x),s.x=r.x*he.x,F.mapSize.x=r.x),s.y>U&&(r.y=Math.floor(U/he.y),s.y=r.y*he.y,F.mapSize.y=r.y)),F.map===null||V===!0||Y===!0){const Le=this.type!==xt?{minFilter:Jt,magFilter:Jt}:{};F.map!==null&&F.map.dispose(),F.map=new Yt(s.x,s.y,Le),F.map.texture.name=J.name+".shadowMap",F.camera.updateProjectionMatrix()}e.setRenderTarget(F.map),e.clear();const Se=F.getViewportCount();for(let Le=0;Le<Se;Le++){const Ge=F.getViewport(Le);h.set(r.x*Ge.x,r.y*Ge.y,r.x*Ge.z,r.y*Ge.w),K.viewport(h),F.updateMatrices(J,Le),i=F.getFrustum(),m(I,H,F.camera,J,this.type)}F.isPointLightShadow!==!0&&this.type===xt&&L(F,H),F.needsUpdate=!1}a=this.type,c.needsUpdate=!1,e.setRenderTarget(p,f,R)};function L(P,I){const H=n.update(D);v.defines.VSM_SAMPLES!==P.blurSamples&&(v.defines.VSM_SAMPLES=P.blurSamples,A.defines.VSM_SAMPLES=P.blurSamples,v.needsUpdate=!0,A.needsUpdate=!0),P.mapPass===null&&(P.mapPass=new Yt(s.x,s.y)),v.uniforms.shadow_pass.value=P.map.texture,v.uniforms.resolution.value=P.mapSize,v.uniforms.radius.value=P.radius,e.setRenderTarget(P.mapPass),e.clear(),e.renderBufferDirect(I,null,H,v,D,null),A.uniforms.shadow_pass.value=P.mapPass.texture,A.uniforms.resolution.value=P.mapSize,A.uniforms.radius.value=P.radius,e.setRenderTarget(P.map),e.clear(),e.renderBufferDirect(I,null,H,A,D,null)}function x(P,I,H,p){let f=null;const R=H.isPointLight===!0?P.customDistanceMaterial:P.customDepthMaterial;if(R!==void 0)f=R;else if(f=H.isPointLight===!0?b:d,e.localClippingEnabled&&I.clipShadows===!0&&Array.isArray(I.clippingPlanes)&&I.clippingPlanes.length!==0||I.displacementMap&&I.displacementScale!==0||I.alphaMap&&I.alphaTest>0||I.map&&I.alphaTest>0||I.alphaToCoverage===!0){const K=f.uuid,V=I.uuid;let Y=S[K];Y===void 0&&(Y={},S[K]=Y);let j=Y[V];j===void 0&&(j=f.clone(),Y[V]=j,I.addEventListener("dispose",G)),f=j}if(f.visible=I.visible,f.wireframe=I.wireframe,p===xt?f.side=I.shadowSide!==null?I.shadowSide:I.side:f.side=I.shadowSide!==null?I.shadowSide:T[I.side],f.alphaMap=I.alphaMap,f.alphaTest=I.alphaToCoverage===!0?.5:I.alphaTest,f.map=I.map,f.clipShadows=I.clipShadows,f.clippingPlanes=I.clippingPlanes,f.clipIntersection=I.clipIntersection,f.displacementMap=I.displacementMap,f.displacementScale=I.displacementScale,f.displacementBias=I.displacementBias,f.wireframeLinewidth=I.wireframeLinewidth,f.linewidth=I.linewidth,H.isPointLight===!0&&f.isMeshDistanceMaterial===!0){const K=e.properties.get(f);K.light=H}return f}function m(P,I,H,p,f){if(P.visible===!1)return;if(P.layers.test(I.layers)&&(P.isMesh||P.isLine||P.isPoints)&&(P.castShadow||P.receiveShadow&&f===xt)&&(!P.frustumCulled||i.intersectsObject(P))){P.modelViewMatrix.multiplyMatrices(H.matrixWorldInverse,P.matrixWorld);const V=n.update(P),Y=P.material;if(Array.isArray(Y)){const j=V.groups;for(let W=0,J=j.length;W<J;W++){const F=j[W],he=Y[F.materialIndex];if(he&&he.visible){const Se=x(P,he,p,f);P.onBeforeShadow(e,P,I,H,V,Se,F),e.renderBufferDirect(H,null,V,Se,P,F),P.onAfterShadow(e,P,I,H,V,Se,F)}}}else if(Y.visible){const j=x(P,Y,p,f);P.onBeforeShadow(e,P,I,H,V,j,null),e.renderBufferDirect(H,null,V,j,P,null),P.onAfterShadow(e,P,I,H,V,j,null)}}const K=P.children;for(let V=0,Y=K.length;V<Y;V++)m(K[V],I,H,p,f)}function G(P){P.target.removeEventListener("dispose",G);for(const H in S){const p=S[H],f=P.target.uuid;f in p&&(p[f].dispose(),delete p[f])}}}const zf={[Yn]:Xn,[Wn]:Vn,[zn]:Gn,[vn]:kn,[Xn]:Yn,[Vn]:Wn,[Gn]:zn,[kn]:vn};function Wf(e,n){function t(){let g=!1;const ae=new pt;let N=null;const X=new pt(0,0,0,0);return{setMask:function(oe){N!==oe&&!g&&(e.colorMask(oe,oe,oe,oe),N=oe)},setLocked:function(oe){g=oe},setClear:function(oe,re,Ce,Je,lt){lt===!0&&(oe*=Je,re*=Je,Ce*=Je),ae.set(oe,re,Ce,Je),X.equals(ae)===!1&&(e.clearColor(oe,re,Ce,Je),X.copy(ae))},reset:function(){g=!1,N=null,X.set(-1,0,0,0)}}}function i(){let g=!1,ae=!1,N=null,X=null,oe=null;return{setReversed:function(re){if(ae!==re){const Ce=n.get("EXT_clip_control");re?Ce.clipControlEXT(Ce.LOWER_LEFT_EXT,Ce.ZERO_TO_ONE_EXT):Ce.clipControlEXT(Ce.LOWER_LEFT_EXT,Ce.NEGATIVE_ONE_TO_ONE_EXT),ae=re;const Je=oe;oe=null,this.setClear(Je)}},getReversed:function(){return ae},setTest:function(re){re?ne(e.DEPTH_TEST):ve(e.DEPTH_TEST)},setMask:function(re){N!==re&&!g&&(e.depthMask(re),N=re)},setFunc:function(re){if(ae&&(re=zf[re]),X!==re){switch(re){case Yn:e.depthFunc(e.NEVER);break;case Xn:e.depthFunc(e.ALWAYS);break;case Wn:e.depthFunc(e.LESS);break;case vn:e.depthFunc(e.LEQUAL);break;case zn:e.depthFunc(e.EQUAL);break;case kn:e.depthFunc(e.GEQUAL);break;case Vn:e.depthFunc(e.GREATER);break;case Gn:e.depthFunc(e.NOTEQUAL);break;default:e.depthFunc(e.LEQUAL)}X=re}},setLocked:function(re){g=re},setClear:function(re){oe!==re&&(ae&&(re=1-re),e.clearDepth(re),oe=re)},reset:function(){g=!1,N=null,X=null,oe=null,ae=!1}}}function s(){let g=!1,ae=null,N=null,X=null,oe=null,re=null,Ce=null,Je=null,lt=null;return{setTest:function(ze){g||(ze?ne(e.STENCIL_TEST):ve(e.STENCIL_TEST))},setMask:function(ze){ae!==ze&&!g&&(e.stencilMask(ze),ae=ze)},setFunc:function(ze,Et,Tt){(N!==ze||X!==Et||oe!==Tt)&&(e.stencilFunc(ze,Et,Tt),N=ze,X=Et,oe=Tt)},setOp:function(ze,Et,Tt){(re!==ze||Ce!==Et||Je!==Tt)&&(e.stencilOp(ze,Et,Tt),re=ze,Ce=Et,Je=Tt)},setLocked:function(ze){g=ze},setClear:function(ze){lt!==ze&&(e.clearStencil(ze),lt=ze)},reset:function(){g=!1,ae=null,N=null,X=null,oe=null,re=null,Ce=null,Je=null,lt=null}}}const r=new t,h=new i,d=new s,b=new WeakMap,S=new WeakMap;let U={},T={},v=new WeakMap,A=[],O=null,D=!1,c=null,a=null,L=null,x=null,m=null,G=null,P=null,I=new $e(0,0,0),H=0,p=!1,f=null,R=null,K=null,V=null,Y=null;const j=e.getParameter(e.MAX_COMBINED_TEXTURE_IMAGE_UNITS);let W=!1,J=0;const F=e.getParameter(e.VERSION);F.indexOf("WebGL")!==-1?(J=parseFloat(/^WebGL (\d)/.exec(F)[1]),W=J>=1):F.indexOf("OpenGL ES")!==-1&&(J=parseFloat(/^OpenGL ES (\d)/.exec(F)[1]),W=J>=2);let he=null,Se={};const Le=e.getParameter(e.SCISSOR_BOX),Ge=e.getParameter(e.VIEWPORT),Qe=new pt().fromArray(Le),z=new pt().fromArray(Ge);function Q(g,ae,N,X){const oe=new Uint8Array(4),re=e.createTexture();e.bindTexture(g,re),e.texParameteri(g,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(g,e.TEXTURE_MAG_FILTER,e.NEAREST);for(let Ce=0;Ce<N;Ce++)g===e.TEXTURE_3D||g===e.TEXTURE_2D_ARRAY?e.texImage3D(ae,0,e.RGBA,1,1,X,0,e.RGBA,e.UNSIGNED_BYTE,oe):e.texImage2D(ae+Ce,0,e.RGBA,1,1,0,e.RGBA,e.UNSIGNED_BYTE,oe);return re}const de={};de[e.TEXTURE_2D]=Q(e.TEXTURE_2D,e.TEXTURE_2D,1),de[e.TEXTURE_CUBE_MAP]=Q(e.TEXTURE_CUBE_MAP,e.TEXTURE_CUBE_MAP_POSITIVE_X,6),de[e.TEXTURE_2D_ARRAY]=Q(e.TEXTURE_2D_ARRAY,e.TEXTURE_2D_ARRAY,1,1),de[e.TEXTURE_3D]=Q(e.TEXTURE_3D,e.TEXTURE_3D,1,1),r.setClear(0,0,0,1),h.setClear(1),d.setClear(0),ne(e.DEPTH_TEST),h.setFunc(vn),Ne(!1),ye(wi),ne(e.CULL_FACE),_(Nt);function ne(g){U[g]!==!0&&(e.enable(g),U[g]=!0)}function ve(g){U[g]!==!1&&(e.disable(g),U[g]=!1)}function He(g,ae){return T[g]!==ae?(e.bindFramebuffer(g,ae),T[g]=ae,g===e.DRAW_FRAMEBUFFER&&(T[e.FRAMEBUFFER]=ae),g===e.FRAMEBUFFER&&(T[e.DRAW_FRAMEBUFFER]=ae),!0):!1}function xe(g,ae){let N=A,X=!1;if(g){N=v.get(ae),N===void 0&&(N=[],v.set(ae,N));const oe=g.textures;if(N.length!==oe.length||N[0]!==e.COLOR_ATTACHMENT0){for(let re=0,Ce=oe.length;re<Ce;re++)N[re]=e.COLOR_ATTACHMENT0+re;N.length=oe.length,X=!0}}else N[0]!==e.BACK&&(N[0]=e.BACK,X=!0);X&&e.drawBuffers(N)}function tt(g){return O!==g?(e.useProgram(g),O=g,!0):!1}const je={[$t]:e.FUNC_ADD,[tr]:e.FUNC_SUBTRACT,[er]:e.FUNC_REVERSE_SUBTRACT};je[po]=e.MIN,je[ho]=e.MAX;const we={[mr]:e.ZERO,[_r]:e.ONE,[hr]:e.SRC_COLOR,[pr]:e.SRC_ALPHA,[ur]:e.SRC_ALPHA_SATURATE,[dr]:e.DST_COLOR,[fr]:e.DST_ALPHA,[cr]:e.ONE_MINUS_SRC_COLOR,[lr]:e.ONE_MINUS_SRC_ALPHA,[sr]:e.ONE_MINUS_DST_COLOR,[or]:e.ONE_MINUS_DST_ALPHA,[rr]:e.CONSTANT_COLOR,[ar]:e.ONE_MINUS_CONSTANT_COLOR,[ir]:e.CONSTANT_ALPHA,[nr]:e.ONE_MINUS_CONSTANT_ALPHA};function _(g,ae,N,X,oe,re,Ce,Je,lt,ze){if(g===Nt){D===!0&&(ve(e.BLEND),D=!1);return}if(D===!1&&(ne(e.BLEND),D=!0),g!==Vr){if(g!==c||ze!==p){if((a!==$t||m!==$t)&&(e.blendEquation(e.FUNC_ADD),a=$t,m=$t),ze)switch(g){case _n:e.blendFuncSeparate(e.ONE,e.ONE_MINUS_SRC_ALPHA,e.ONE,e.ONE_MINUS_SRC_ALPHA);break;case Ni:e.blendFunc(e.ONE,e.ONE);break;case Ii:e.blendFuncSeparate(e.ZERO,e.ONE_MINUS_SRC_COLOR,e.ZERO,e.ONE);break;case yi:e.blendFuncSeparate(e.ZERO,e.SRC_COLOR,e.ZERO,e.SRC_ALPHA);break;default:console.error("THREE.WebGLState: Invalid blending: ",g);break}else switch(g){case _n:e.blendFuncSeparate(e.SRC_ALPHA,e.ONE_MINUS_SRC_ALPHA,e.ONE,e.ONE_MINUS_SRC_ALPHA);break;case Ni:e.blendFunc(e.SRC_ALPHA,e.ONE);break;case Ii:e.blendFuncSeparate(e.ZERO,e.ONE_MINUS_SRC_COLOR,e.ZERO,e.ONE);break;case yi:e.blendFunc(e.ZERO,e.SRC_COLOR);break;default:console.error("THREE.WebGLState: Invalid blending: ",g);break}L=null,x=null,G=null,P=null,I.set(0,0,0),H=0,c=g,p=ze}return}oe=oe||ae,re=re||N,Ce=Ce||X,(ae!==a||oe!==m)&&(e.blendEquationSeparate(je[ae],je[oe]),a=ae,m=oe),(N!==L||X!==x||re!==G||Ce!==P)&&(e.blendFuncSeparate(we[N],we[X],we[re],we[Ce]),L=N,x=X,G=re,P=Ce),(Je.equals(I)===!1||lt!==H)&&(e.blendColor(Je.r,Je.g,Je.b,lt),I.copy(Je),H=lt),c=g,p=!1}function _t(g,ae){g.side===At?ve(e.CULL_FACE):ne(e.CULL_FACE);let N=g.side===vt;ae&&(N=!N),Ne(N),g.blending===_n&&g.transparent===!1?_(Nt):_(g.blending,g.blendEquation,g.blendSrc,g.blendDst,g.blendEquationAlpha,g.blendSrcAlpha,g.blendDstAlpha,g.blendColor,g.blendAlpha,g.premultipliedAlpha),h.setFunc(g.depthFunc),h.setTest(g.depthTest),h.setMask(g.depthWrite),r.setMask(g.colorWrite);const X=g.stencilWrite;d.setTest(X),X&&(d.setMask(g.stencilWriteMask),d.setFunc(g.stencilFunc,g.stencilRef,g.stencilFuncMask),d.setOp(g.stencilFail,g.stencilZFail,g.stencilZPass)),Ye(g.polygonOffset,g.polygonOffsetFactor,g.polygonOffsetUnits),g.alphaToCoverage===!0?ne(e.SAMPLE_ALPHA_TO_COVERAGE):ve(e.SAMPLE_ALPHA_TO_COVERAGE)}function Ne(g){f!==g&&(g?e.frontFace(e.CW):e.frontFace(e.CCW),f=g)}function ye(g){g!==Hr?(ne(e.CULL_FACE),g!==R&&(g===wi?e.cullFace(e.BACK):g===Gr?e.cullFace(e.FRONT):e.cullFace(e.FRONT_AND_BACK))):ve(e.CULL_FACE),R=g}function _e(g){g!==K&&(W&&e.lineWidth(g),K=g)}function Ye(g,ae,N){g?(ne(e.POLYGON_OFFSET_FILL),(V!==ae||Y!==N)&&(e.polygonOffset(ae,N),V=ae,Y=N)):ve(e.POLYGON_OFFSET_FILL)}function pe(g){g?ne(e.SCISSOR_TEST):ve(e.SCISSOR_TEST)}function u(g){g===void 0&&(g=e.TEXTURE0+j-1),he!==g&&(e.activeTexture(g),he=g)}function o(g,ae,N){N===void 0&&(he===null?N=e.TEXTURE0+j-1:N=he);let X=Se[N];X===void 0&&(X={type:void 0,texture:void 0},Se[N]=X),(X.type!==g||X.texture!==ae)&&(he!==N&&(e.activeTexture(N),he=N),e.bindTexture(g,ae||de[g]),X.type=g,X.texture=ae)}function C(){const g=Se[he];g!==void 0&&g.type!==void 0&&(e.bindTexture(g.type,null),g.type=void 0,g.texture=void 0)}function k(){try{e.compressedTexImage2D(...arguments)}catch(g){console.error("THREE.WebGLState:",g)}}function q(){try{e.compressedTexImage3D(...arguments)}catch(g){console.error("THREE.WebGLState:",g)}}function B(){try{e.texSubImage2D(...arguments)}catch(g){console.error("THREE.WebGLState:",g)}}function ue(){try{e.texSubImage3D(...arguments)}catch(g){console.error("THREE.WebGLState:",g)}}function ie(){try{e.compressedTexSubImage2D(...arguments)}catch(g){console.error("THREE.WebGLState:",g)}}function Ee(){try{e.compressedTexSubImage3D(...arguments)}catch(g){console.error("THREE.WebGLState:",g)}}function Me(){try{e.texStorage2D(...arguments)}catch(g){console.error("THREE.WebGLState:",g)}}function Z(){try{e.texStorage3D(...arguments)}catch(g){console.error("THREE.WebGLState:",g)}}function le(){try{e.texImage2D(...arguments)}catch(g){console.error("THREE.WebGLState:",g)}}function Te(){try{e.texImage3D(...arguments)}catch(g){console.error("THREE.WebGLState:",g)}}function Re(g){Qe.equals(g)===!1&&(e.scissor(g.x,g.y,g.z,g.w),Qe.copy(g))}function ce(g){z.equals(g)===!1&&(e.viewport(g.x,g.y,g.z,g.w),z.copy(g))}function Ie(g,ae){let N=S.get(ae);N===void 0&&(N=new WeakMap,S.set(ae,N));let X=N.get(g);X===void 0&&(X=e.getUniformBlockIndex(ae,g.name),N.set(g,X))}function Pe(g,ae){const X=S.get(ae).get(g);b.get(ae)!==X&&(e.uniformBlockBinding(ae,X,g.__bindingPointIndex),b.set(ae,X))}function Xe(){e.disable(e.BLEND),e.disable(e.CULL_FACE),e.disable(e.DEPTH_TEST),e.disable(e.POLYGON_OFFSET_FILL),e.disable(e.SCISSOR_TEST),e.disable(e.STENCIL_TEST),e.disable(e.SAMPLE_ALPHA_TO_COVERAGE),e.blendEquation(e.FUNC_ADD),e.blendFunc(e.ONE,e.ZERO),e.blendFuncSeparate(e.ONE,e.ZERO,e.ONE,e.ZERO),e.blendColor(0,0,0,0),e.colorMask(!0,!0,!0,!0),e.clearColor(0,0,0,0),e.depthMask(!0),e.depthFunc(e.LESS),h.setReversed(!1),e.clearDepth(1),e.stencilMask(4294967295),e.stencilFunc(e.ALWAYS,0,4294967295),e.stencilOp(e.KEEP,e.KEEP,e.KEEP),e.clearStencil(0),e.cullFace(e.BACK),e.frontFace(e.CCW),e.polygonOffset(0,0),e.activeTexture(e.TEXTURE0),e.bindFramebuffer(e.FRAMEBUFFER,null),e.bindFramebuffer(e.DRAW_FRAMEBUFFER,null),e.bindFramebuffer(e.READ_FRAMEBUFFER,null),e.useProgram(null),e.lineWidth(1),e.scissor(0,0,e.canvas.width,e.canvas.height),e.viewport(0,0,e.canvas.width,e.canvas.height),U={},he=null,Se={},T={},v=new WeakMap,A=[],O=null,D=!1,c=null,a=null,L=null,x=null,m=null,G=null,P=null,I=new $e(0,0,0),H=0,p=!1,f=null,R=null,K=null,V=null,Y=null,Qe.set(0,0,e.canvas.width,e.canvas.height),z.set(0,0,e.canvas.width,e.canvas.height),r.reset(),h.reset(),d.reset()}return{buffers:{color:r,depth:h,stencil:d},enable:ne,disable:ve,bindFramebuffer:He,drawBuffers:xe,useProgram:tt,setBlending:_,setMaterial:_t,setFlipSided:Ne,setCullFace:ye,setLineWidth:_e,setPolygonOffset:Ye,setScissorTest:pe,activeTexture:u,bindTexture:o,unbindTexture:C,compressedTexImage2D:k,compressedTexImage3D:q,texImage2D:le,texImage3D:Te,updateUBOMapping:Ie,uniformBlockBinding:Pe,texStorage2D:Me,texStorage3D:Z,texSubImage2D:B,texSubImage3D:ue,compressedTexSubImage2D:ie,compressedTexSubImage3D:Ee,scissor:Re,viewport:ce,reset:Xe}}function Xf(e,n,t,i,s,r,h){const d=n.has("WEBGL_multisampled_render_to_texture")?n.get("WEBGL_multisampled_render_to_texture"):null,b=typeof navigator>"u"?!1:/OculusBrowser/g.test(navigator.userAgent),S=new qe,U=new WeakMap;let T;const v=new WeakMap;let A=!1;try{A=typeof OffscreenCanvas<"u"&&new OffscreenCanvas(1,1).getContext("2d")!==null}catch{}function O(u,o){return A?new OffscreenCanvas(u,o):lo("canvas")}function D(u,o,C){let k=1;const q=pe(u);if((q.width>C||q.height>C)&&(k=C/Math.max(q.width,q.height)),k<1)if(typeof HTMLImageElement<"u"&&u instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&u instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&u instanceof ImageBitmap||typeof VideoFrame<"u"&&u instanceof VideoFrame){const B=Math.floor(k*q.width),ue=Math.floor(k*q.height);T===void 0&&(T=O(B,ue));const ie=o?O(B,ue):T;return ie.width=B,ie.height=ue,ie.getContext("2d").drawImage(u,0,0,B,ue),console.warn("THREE.WebGLRenderer: Texture has been resized from ("+q.width+"x"+q.height+") to ("+B+"x"+ue+")."),ie}else return"data"in u&&console.warn("THREE.WebGLRenderer: Image in DataTexture is too big ("+q.width+"x"+q.height+")."),u;return u}function c(u){return u.generateMipmaps}function a(u){e.generateMipmap(u)}function L(u){return u.isWebGLCubeRenderTarget?e.TEXTURE_CUBE_MAP:u.isWebGL3DRenderTarget?e.TEXTURE_3D:u.isWebGLArrayRenderTarget||u.isCompressedArrayTexture?e.TEXTURE_2D_ARRAY:e.TEXTURE_2D}function x(u,o,C,k,q=!1){if(u!==null){if(e[u]!==void 0)return e[u];console.warn("THREE.WebGLRenderer: Attempt to use non-existing WebGL internal format '"+u+"'")}let B=o;if(o===e.RED&&(C===e.FLOAT&&(B=e.R32F),C===e.HALF_FLOAT&&(B=e.R16F),C===e.UNSIGNED_BYTE&&(B=e.R8)),o===e.RED_INTEGER&&(C===e.UNSIGNED_BYTE&&(B=e.R8UI),C===e.UNSIGNED_SHORT&&(B=e.R16UI),C===e.UNSIGNED_INT&&(B=e.R32UI),C===e.BYTE&&(B=e.R8I),C===e.SHORT&&(B=e.R16I),C===e.INT&&(B=e.R32I)),o===e.RG&&(C===e.FLOAT&&(B=e.RG32F),C===e.HALF_FLOAT&&(B=e.RG16F),C===e.UNSIGNED_BYTE&&(B=e.RG8)),o===e.RG_INTEGER&&(C===e.UNSIGNED_BYTE&&(B=e.RG8UI),C===e.UNSIGNED_SHORT&&(B=e.RG16UI),C===e.UNSIGNED_INT&&(B=e.RG32UI),C===e.BYTE&&(B=e.RG8I),C===e.SHORT&&(B=e.RG16I),C===e.INT&&(B=e.RG32I)),o===e.RGB_INTEGER&&(C===e.UNSIGNED_BYTE&&(B=e.RGB8UI),C===e.UNSIGNED_SHORT&&(B=e.RGB16UI),C===e.UNSIGNED_INT&&(B=e.RGB32UI),C===e.BYTE&&(B=e.RGB8I),C===e.SHORT&&(B=e.RGB16I),C===e.INT&&(B=e.RGB32I)),o===e.RGBA_INTEGER&&(C===e.UNSIGNED_BYTE&&(B=e.RGBA8UI),C===e.UNSIGNED_SHORT&&(B=e.RGBA16UI),C===e.UNSIGNED_INT&&(B=e.RGBA32UI),C===e.BYTE&&(B=e.RGBA8I),C===e.SHORT&&(B=e.RGBA16I),C===e.INT&&(B=e.RGBA32I)),o===e.RGB&&C===e.UNSIGNED_INT_5_9_9_9_REV&&(B=e.RGB9_E5),o===e.RGBA){const ue=q?Ua:it.getTransfer(k);C===e.FLOAT&&(B=e.RGBA32F),C===e.HALF_FLOAT&&(B=e.RGBA16F),C===e.UNSIGNED_BYTE&&(B=ue===Ke?e.SRGB8_ALPHA8:e.RGBA8),C===e.UNSIGNED_SHORT_4_4_4_4&&(B=e.RGBA4),C===e.UNSIGNED_SHORT_5_5_5_1&&(B=e.RGB5_A1)}return(B===e.R16F||B===e.R32F||B===e.RG16F||B===e.RG32F||B===e.RGBA16F||B===e.RGBA32F)&&n.get("EXT_color_buffer_float"),B}function m(u,o){let C;return u?o===null||o===nn||o===tn?C=e.DEPTH24_STENCIL8:o===It?C=e.DEPTH32F_STENCIL8:o===En&&(C=e.DEPTH24_STENCIL8,console.warn("DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.")):o===null||o===nn||o===tn?C=e.DEPTH_COMPONENT24:o===It?C=e.DEPTH_COMPONENT32F:o===En&&(C=e.DEPTH_COMPONENT16),C}function G(u,o){return c(u)===!0||u.isFramebufferTexture&&u.minFilter!==Jt&&u.minFilter!==Vt?Math.log2(Math.max(o.width,o.height))+1:u.mipmaps!==void 0&&u.mipmaps.length>0?u.mipmaps.length:u.isCompressedTexture&&Array.isArray(u.image)?o.mipmaps.length:1}function P(u){const o=u.target;o.removeEventListener("dispose",P),H(o),o.isVideoTexture&&U.delete(o)}function I(u){const o=u.target;o.removeEventListener("dispose",I),f(o)}function H(u){const o=i.get(u);if(o.__webglInit===void 0)return;const C=u.source,k=v.get(C);if(k){const q=k[o.__cacheKey];q.usedTimes--,q.usedTimes===0&&p(u),Object.keys(k).length===0&&v.delete(C)}i.remove(u)}function p(u){const o=i.get(u);e.deleteTexture(o.__webglTexture);const C=u.source,k=v.get(C);delete k[o.__cacheKey],h.memory.textures--}function f(u){const o=i.get(u);if(u.depthTexture&&(u.depthTexture.dispose(),i.remove(u.depthTexture)),u.isWebGLCubeRenderTarget)for(let k=0;k<6;k++){if(Array.isArray(o.__webglFramebuffer[k]))for(let q=0;q<o.__webglFramebuffer[k].length;q++)e.deleteFramebuffer(o.__webglFramebuffer[k][q]);else e.deleteFramebuffer(o.__webglFramebuffer[k]);o.__webglDepthbuffer&&e.deleteRenderbuffer(o.__webglDepthbuffer[k])}else{if(Array.isArray(o.__webglFramebuffer))for(let k=0;k<o.__webglFramebuffer.length;k++)e.deleteFramebuffer(o.__webglFramebuffer[k]);else e.deleteFramebuffer(o.__webglFramebuffer);if(o.__webglDepthbuffer&&e.deleteRenderbuffer(o.__webglDepthbuffer),o.__webglMultisampledFramebuffer&&e.deleteFramebuffer(o.__webglMultisampledFramebuffer),o.__webglColorRenderbuffer)for(let k=0;k<o.__webglColorRenderbuffer.length;k++)o.__webglColorRenderbuffer[k]&&e.deleteRenderbuffer(o.__webglColorRenderbuffer[k]);o.__webglDepthRenderbuffer&&e.deleteRenderbuffer(o.__webglDepthRenderbuffer)}const C=u.textures;for(let k=0,q=C.length;k<q;k++){const B=i.get(C[k]);B.__webglTexture&&(e.deleteTexture(B.__webglTexture),h.memory.textures--),i.remove(C[k])}i.remove(u)}let R=0;function K(){R=0}function V(){const u=R;return u>=s.maxTextures&&console.warn("THREE.WebGLTextures: Trying to use "+u+" texture units while this GPU supports only "+s.maxTextures),R+=1,u}function Y(u){const o=[];return o.push(u.wrapS),o.push(u.wrapT),o.push(u.wrapR||0),o.push(u.magFilter),o.push(u.minFilter),o.push(u.anisotropy),o.push(u.internalFormat),o.push(u.format),o.push(u.type),o.push(u.generateMipmaps),o.push(u.premultiplyAlpha),o.push(u.flipY),o.push(u.unpackAlignment),o.push(u.colorSpace),o.join()}function j(u,o){const C=i.get(u);if(u.isVideoTexture&&_e(u),u.isRenderTargetTexture===!1&&u.version>0&&C.__version!==u.version){const k=u.image;if(k===null)console.warn("THREE.WebGLRenderer: Texture marked for update but no image data found.");else if(k.complete===!1)console.warn("THREE.WebGLRenderer: Texture marked for update but image is incomplete");else{z(C,u,o);return}}t.bindTexture(e.TEXTURE_2D,C.__webglTexture,e.TEXTURE0+o)}function W(u,o){const C=i.get(u);if(u.version>0&&C.__version!==u.version){z(C,u,o);return}t.bindTexture(e.TEXTURE_2D_ARRAY,C.__webglTexture,e.TEXTURE0+o)}function J(u,o){const C=i.get(u);if(u.version>0&&C.__version!==u.version){z(C,u,o);return}t.bindTexture(e.TEXTURE_3D,C.__webglTexture,e.TEXTURE0+o)}function F(u,o){const C=i.get(u);if(u.version>0&&C.__version!==u.version){Q(C,u,o);return}t.bindTexture(e.TEXTURE_CUBE_MAP,C.__webglTexture,e.TEXTURE0+o)}const he={[Er]:e.REPEAT,[vr]:e.CLAMP_TO_EDGE,[gr]:e.MIRRORED_REPEAT},Se={[Jt]:e.NEAREST,[Sr]:e.NEAREST_MIPMAP_NEAREST,[sn]:e.NEAREST_MIPMAP_LINEAR,[Vt]:e.LINEAR,[Cn]:e.LINEAR_MIPMAP_NEAREST,[jt]:e.LINEAR_MIPMAP_LINEAR},Le={[Cr]:e.NEVER,[br]:e.ALWAYS,[Rr]:e.LESS,[_a]:e.LEQUAL,[Ar]:e.EQUAL,[xr]:e.GEQUAL,[Tr]:e.GREATER,[Mr]:e.NOTEQUAL};function Ge(u,o){if(o.type===It&&n.has("OES_texture_float_linear")===!1&&(o.magFilter===Vt||o.magFilter===Cn||o.magFilter===sn||o.magFilter===jt||o.minFilter===Vt||o.minFilter===Cn||o.minFilter===sn||o.minFilter===jt)&&console.warn("THREE.WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device."),e.texParameteri(u,e.TEXTURE_WRAP_S,he[o.wrapS]),e.texParameteri(u,e.TEXTURE_WRAP_T,he[o.wrapT]),(u===e.TEXTURE_3D||u===e.TEXTURE_2D_ARRAY)&&e.texParameteri(u,e.TEXTURE_WRAP_R,he[o.wrapR]),e.texParameteri(u,e.TEXTURE_MAG_FILTER,Se[o.magFilter]),e.texParameteri(u,e.TEXTURE_MIN_FILTER,Se[o.minFilter]),o.compareFunction&&(e.texParameteri(u,e.TEXTURE_COMPARE_MODE,e.COMPARE_REF_TO_TEXTURE),e.texParameteri(u,e.TEXTURE_COMPARE_FUNC,Le[o.compareFunction])),n.has("EXT_texture_filter_anisotropic")===!0){if(o.magFilter===Jt||o.minFilter!==sn&&o.minFilter!==jt||o.type===It&&n.has("OES_texture_float_linear")===!1)return;if(o.anisotropy>1||i.get(o).__currentAnisotropy){const C=n.get("EXT_texture_filter_anisotropic");e.texParameterf(u,C.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(o.anisotropy,s.getMaxAnisotropy())),i.get(o).__currentAnisotropy=o.anisotropy}}}function Qe(u,o){let C=!1;u.__webglInit===void 0&&(u.__webglInit=!0,o.addEventListener("dispose",P));const k=o.source;let q=v.get(k);q===void 0&&(q={},v.set(k,q));const B=Y(o);if(B!==u.__cacheKey){q[B]===void 0&&(q[B]={texture:e.createTexture(),usedTimes:0},h.memory.textures++,C=!0),q[B].usedTimes++;const ue=q[u.__cacheKey];ue!==void 0&&(q[u.__cacheKey].usedTimes--,ue.usedTimes===0&&p(o)),u.__cacheKey=B,u.__webglTexture=q[B].texture}return C}function z(u,o,C){let k=e.TEXTURE_2D;(o.isDataArrayTexture||o.isCompressedArrayTexture)&&(k=e.TEXTURE_2D_ARRAY),o.isData3DTexture&&(k=e.TEXTURE_3D);const q=Qe(u,o),B=o.source;t.bindTexture(k,u.__webglTexture,e.TEXTURE0+C);const ue=i.get(B);if(B.version!==ue.__version||q===!0){t.activeTexture(e.TEXTURE0+C);const ie=it.getPrimaries(it.workingColorSpace),Ee=o.colorSpace===Gt?null:it.getPrimaries(o.colorSpace),Me=o.colorSpace===Gt||ie===Ee?e.NONE:e.BROWSER_DEFAULT_WEBGL;e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,o.flipY),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,o.premultiplyAlpha),e.pixelStorei(e.UNPACK_ALIGNMENT,o.unpackAlignment),e.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,Me);let Z=D(o.image,!1,s.maxTextureSize);Z=Ye(o,Z);const le=r.convert(o.format,o.colorSpace),Te=r.convert(o.type);let Re=x(o.internalFormat,le,Te,o.colorSpace,o.isVideoTexture);Ge(k,o);let ce;const Ie=o.mipmaps,Pe=o.isVideoTexture!==!0,Xe=ue.__version===void 0||q===!0,g=B.dataReady,ae=G(o,Z);if(o.isDepthTexture)Re=m(o.format===gn,o.type),Xe&&(Pe?t.texStorage2D(e.TEXTURE_2D,1,Re,Z.width,Z.height):t.texImage2D(e.TEXTURE_2D,0,Re,Z.width,Z.height,0,le,Te,null));else if(o.isDataTexture)if(Ie.length>0){Pe&&Xe&&t.texStorage2D(e.TEXTURE_2D,ae,Re,Ie[0].width,Ie[0].height);for(let N=0,X=Ie.length;N<X;N++)ce=Ie[N],Pe?g&&t.texSubImage2D(e.TEXTURE_2D,N,0,0,ce.width,ce.height,le,Te,ce.data):t.texImage2D(e.TEXTURE_2D,N,Re,ce.width,ce.height,0,le,Te,ce.data);o.generateMipmaps=!1}else Pe?(Xe&&t.texStorage2D(e.TEXTURE_2D,ae,Re,Z.width,Z.height),g&&t.texSubImage2D(e.TEXTURE_2D,0,0,0,Z.width,Z.height,le,Te,Z.data)):t.texImage2D(e.TEXTURE_2D,0,Re,Z.width,Z.height,0,le,Te,Z.data);else if(o.isCompressedTexture)if(o.isCompressedArrayTexture){Pe&&Xe&&t.texStorage3D(e.TEXTURE_2D_ARRAY,ae,Re,Ie[0].width,Ie[0].height,Z.depth);for(let N=0,X=Ie.length;N<X;N++)if(ce=Ie[N],o.format!==Rt)if(le!==null)if(Pe){if(g)if(o.layerUpdates.size>0){const oe=Fi(ce.width,ce.height,o.format,o.type);for(const re of o.layerUpdates){const Ce=ce.data.subarray(re*oe/ce.data.BYTES_PER_ELEMENT,(re+1)*oe/ce.data.BYTES_PER_ELEMENT);t.compressedTexSubImage3D(e.TEXTURE_2D_ARRAY,N,0,0,re,ce.width,ce.height,1,le,Ce)}o.clearLayerUpdates()}else t.compressedTexSubImage3D(e.TEXTURE_2D_ARRAY,N,0,0,0,ce.width,ce.height,Z.depth,le,ce.data)}else t.compressedTexImage3D(e.TEXTURE_2D_ARRAY,N,Re,ce.width,ce.height,Z.depth,0,ce.data,0,0);else console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()");else Pe?g&&t.texSubImage3D(e.TEXTURE_2D_ARRAY,N,0,0,0,ce.width,ce.height,Z.depth,le,Te,ce.data):t.texImage3D(e.TEXTURE_2D_ARRAY,N,Re,ce.width,ce.height,Z.depth,0,le,Te,ce.data)}else{Pe&&Xe&&t.texStorage2D(e.TEXTURE_2D,ae,Re,Ie[0].width,Ie[0].height);for(let N=0,X=Ie.length;N<X;N++)ce=Ie[N],o.format!==Rt?le!==null?Pe?g&&t.compressedTexSubImage2D(e.TEXTURE_2D,N,0,0,ce.width,ce.height,le,ce.data):t.compressedTexImage2D(e.TEXTURE_2D,N,Re,ce.width,ce.height,0,ce.data):console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()"):Pe?g&&t.texSubImage2D(e.TEXTURE_2D,N,0,0,ce.width,ce.height,le,Te,ce.data):t.texImage2D(e.TEXTURE_2D,N,Re,ce.width,ce.height,0,le,Te,ce.data)}else if(o.isDataArrayTexture)if(Pe){if(Xe&&t.texStorage3D(e.TEXTURE_2D_ARRAY,ae,Re,Z.width,Z.height,Z.depth),g)if(o.layerUpdates.size>0){const N=Fi(Z.width,Z.height,o.format,o.type);for(const X of o.layerUpdates){const oe=Z.data.subarray(X*N/Z.data.BYTES_PER_ELEMENT,(X+1)*N/Z.data.BYTES_PER_ELEMENT);t.texSubImage3D(e.TEXTURE_2D_ARRAY,0,0,0,X,Z.width,Z.height,1,le,Te,oe)}o.clearLayerUpdates()}else t.texSubImage3D(e.TEXTURE_2D_ARRAY,0,0,0,0,Z.width,Z.height,Z.depth,le,Te,Z.data)}else t.texImage3D(e.TEXTURE_2D_ARRAY,0,Re,Z.width,Z.height,Z.depth,0,le,Te,Z.data);else if(o.isData3DTexture)Pe?(Xe&&t.texStorage3D(e.TEXTURE_3D,ae,Re,Z.width,Z.height,Z.depth),g&&t.texSubImage3D(e.TEXTURE_3D,0,0,0,0,Z.width,Z.height,Z.depth,le,Te,Z.data)):t.texImage3D(e.TEXTURE_3D,0,Re,Z.width,Z.height,Z.depth,0,le,Te,Z.data);else if(o.isFramebufferTexture){if(Xe)if(Pe)t.texStorage2D(e.TEXTURE_2D,ae,Re,Z.width,Z.height);else{let N=Z.width,X=Z.height;for(let oe=0;oe<ae;oe++)t.texImage2D(e.TEXTURE_2D,oe,Re,N,X,0,le,Te,null),N>>=1,X>>=1}}else if(Ie.length>0){if(Pe&&Xe){const N=pe(Ie[0]);t.texStorage2D(e.TEXTURE_2D,ae,Re,N.width,N.height)}for(let N=0,X=Ie.length;N<X;N++)ce=Ie[N],Pe?g&&t.texSubImage2D(e.TEXTURE_2D,N,0,0,le,Te,ce):t.texImage2D(e.TEXTURE_2D,N,Re,le,Te,ce);o.generateMipmaps=!1}else if(Pe){if(Xe){const N=pe(Z);t.texStorage2D(e.TEXTURE_2D,ae,Re,N.width,N.height)}g&&t.texSubImage2D(e.TEXTURE_2D,0,0,0,le,Te,Z)}else t.texImage2D(e.TEXTURE_2D,0,Re,le,Te,Z);c(o)&&a(k),ue.__version=B.version,o.onUpdate&&o.onUpdate(o)}u.__version=o.version}function Q(u,o,C){if(o.image.length!==6)return;const k=Qe(u,o),q=o.source;t.bindTexture(e.TEXTURE_CUBE_MAP,u.__webglTexture,e.TEXTURE0+C);const B=i.get(q);if(q.version!==B.__version||k===!0){t.activeTexture(e.TEXTURE0+C);const ue=it.getPrimaries(it.workingColorSpace),ie=o.colorSpace===Gt?null:it.getPrimaries(o.colorSpace),Ee=o.colorSpace===Gt||ue===ie?e.NONE:e.BROWSER_DEFAULT_WEBGL;e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,o.flipY),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,o.premultiplyAlpha),e.pixelStorei(e.UNPACK_ALIGNMENT,o.unpackAlignment),e.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,Ee);const Me=o.isCompressedTexture||o.image[0].isCompressedTexture,Z=o.image[0]&&o.image[0].isDataTexture,le=[];for(let X=0;X<6;X++)!Me&&!Z?le[X]=D(o.image[X],!0,s.maxCubemapSize):le[X]=Z?o.image[X].image:o.image[X],le[X]=Ye(o,le[X]);const Te=le[0],Re=r.convert(o.format,o.colorSpace),ce=r.convert(o.type),Ie=x(o.internalFormat,Re,ce,o.colorSpace),Pe=o.isVideoTexture!==!0,Xe=B.__version===void 0||k===!0,g=q.dataReady;let ae=G(o,Te);Ge(e.TEXTURE_CUBE_MAP,o);let N;if(Me){Pe&&Xe&&t.texStorage2D(e.TEXTURE_CUBE_MAP,ae,Ie,Te.width,Te.height);for(let X=0;X<6;X++){N=le[X].mipmaps;for(let oe=0;oe<N.length;oe++){const re=N[oe];o.format!==Rt?Re!==null?Pe?g&&t.compressedTexSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+X,oe,0,0,re.width,re.height,Re,re.data):t.compressedTexImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+X,oe,Ie,re.width,re.height,0,re.data):console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()"):Pe?g&&t.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+X,oe,0,0,re.width,re.height,Re,ce,re.data):t.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+X,oe,Ie,re.width,re.height,0,Re,ce,re.data)}}}else{if(N=o.mipmaps,Pe&&Xe){N.length>0&&ae++;const X=pe(le[0]);t.texStorage2D(e.TEXTURE_CUBE_MAP,ae,Ie,X.width,X.height)}for(let X=0;X<6;X++)if(Z){Pe?g&&t.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+X,0,0,0,le[X].width,le[X].height,Re,ce,le[X].data):t.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+X,0,Ie,le[X].width,le[X].height,0,Re,ce,le[X].data);for(let oe=0;oe<N.length;oe++){const Ce=N[oe].image[X].image;Pe?g&&t.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+X,oe+1,0,0,Ce.width,Ce.height,Re,ce,Ce.data):t.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+X,oe+1,Ie,Ce.width,Ce.height,0,Re,ce,Ce.data)}}else{Pe?g&&t.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+X,0,0,0,Re,ce,le[X]):t.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+X,0,Ie,Re,ce,le[X]);for(let oe=0;oe<N.length;oe++){const re=N[oe];Pe?g&&t.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+X,oe+1,0,0,Re,ce,re.image[X]):t.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+X,oe+1,Ie,Re,ce,re.image[X])}}}c(o)&&a(e.TEXTURE_CUBE_MAP),B.__version=q.version,o.onUpdate&&o.onUpdate(o)}u.__version=o.version}function de(u,o,C,k,q,B){const ue=r.convert(C.format,C.colorSpace),ie=r.convert(C.type),Ee=x(C.internalFormat,ue,ie,C.colorSpace),Me=i.get(o),Z=i.get(C);if(Z.__renderTarget=o,!Me.__hasExternalTextures){const le=Math.max(1,o.width>>B),Te=Math.max(1,o.height>>B);q===e.TEXTURE_3D||q===e.TEXTURE_2D_ARRAY?t.texImage3D(q,B,Ee,le,Te,o.depth,0,ue,ie,null):t.texImage2D(q,B,Ee,le,Te,0,ue,ie,null)}t.bindFramebuffer(e.FRAMEBUFFER,u),ye(o)?d.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,k,q,Z.__webglTexture,0,Ne(o)):(q===e.TEXTURE_2D||q>=e.TEXTURE_CUBE_MAP_POSITIVE_X&&q<=e.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&e.framebufferTexture2D(e.FRAMEBUFFER,k,q,Z.__webglTexture,B),t.bindFramebuffer(e.FRAMEBUFFER,null)}function ne(u,o,C){if(e.bindRenderbuffer(e.RENDERBUFFER,u),o.depthBuffer){const k=o.depthTexture,q=k&&k.isDepthTexture?k.type:null,B=m(o.stencilBuffer,q),ue=o.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,ie=Ne(o);ye(o)?d.renderbufferStorageMultisampleEXT(e.RENDERBUFFER,ie,B,o.width,o.height):C?e.renderbufferStorageMultisample(e.RENDERBUFFER,ie,B,o.width,o.height):e.renderbufferStorage(e.RENDERBUFFER,B,o.width,o.height),e.framebufferRenderbuffer(e.FRAMEBUFFER,ue,e.RENDERBUFFER,u)}else{const k=o.textures;for(let q=0;q<k.length;q++){const B=k[q],ue=r.convert(B.format,B.colorSpace),ie=r.convert(B.type),Ee=x(B.internalFormat,ue,ie,B.colorSpace),Me=Ne(o);C&&ye(o)===!1?e.renderbufferStorageMultisample(e.RENDERBUFFER,Me,Ee,o.width,o.height):ye(o)?d.renderbufferStorageMultisampleEXT(e.RENDERBUFFER,Me,Ee,o.width,o.height):e.renderbufferStorage(e.RENDERBUFFER,Ee,o.width,o.height)}}e.bindRenderbuffer(e.RENDERBUFFER,null)}function ve(u,o){if(o&&o.isWebGLCubeRenderTarget)throw new Error("Depth Texture with cube render targets is not supported");if(t.bindFramebuffer(e.FRAMEBUFFER,u),!(o.depthTexture&&o.depthTexture.isDepthTexture))throw new Error("renderTarget.depthTexture must be an instance of THREE.DepthTexture");const k=i.get(o.depthTexture);k.__renderTarget=o,(!k.__webglTexture||o.depthTexture.image.width!==o.width||o.depthTexture.image.height!==o.height)&&(o.depthTexture.image.width=o.width,o.depthTexture.image.height=o.height,o.depthTexture.needsUpdate=!0),j(o.depthTexture,0);const q=k.__webglTexture,B=Ne(o);if(o.depthTexture.format===$n)ye(o)?d.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,e.DEPTH_ATTACHMENT,e.TEXTURE_2D,q,0,B):e.framebufferTexture2D(e.FRAMEBUFFER,e.DEPTH_ATTACHMENT,e.TEXTURE_2D,q,0);else if(o.depthTexture.format===gn)ye(o)?d.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,e.DEPTH_STENCIL_ATTACHMENT,e.TEXTURE_2D,q,0,B):e.framebufferTexture2D(e.FRAMEBUFFER,e.DEPTH_STENCIL_ATTACHMENT,e.TEXTURE_2D,q,0);else throw new Error("Unknown depthTexture format")}function He(u){const o=i.get(u),C=u.isWebGLCubeRenderTarget===!0;if(o.__boundDepthTexture!==u.depthTexture){const k=u.depthTexture;if(o.__depthDisposeCallback&&o.__depthDisposeCallback(),k){const q=()=>{delete o.__boundDepthTexture,delete o.__depthDisposeCallback,k.removeEventListener("dispose",q)};k.addEventListener("dispose",q),o.__depthDisposeCallback=q}o.__boundDepthTexture=k}if(u.depthTexture&&!o.__autoAllocateDepthBuffer){if(C)throw new Error("target.depthTexture not supported in Cube render targets");const k=u.texture.mipmaps;k&&k.length>0?ve(o.__webglFramebuffer[0],u):ve(o.__webglFramebuffer,u)}else if(C){o.__webglDepthbuffer=[];for(let k=0;k<6;k++)if(t.bindFramebuffer(e.FRAMEBUFFER,o.__webglFramebuffer[k]),o.__webglDepthbuffer[k]===void 0)o.__webglDepthbuffer[k]=e.createRenderbuffer(),ne(o.__webglDepthbuffer[k],u,!1);else{const q=u.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,B=o.__webglDepthbuffer[k];e.bindRenderbuffer(e.RENDERBUFFER,B),e.framebufferRenderbuffer(e.FRAMEBUFFER,q,e.RENDERBUFFER,B)}}else{const k=u.texture.mipmaps;if(k&&k.length>0?t.bindFramebuffer(e.FRAMEBUFFER,o.__webglFramebuffer[0]):t.bindFramebuffer(e.FRAMEBUFFER,o.__webglFramebuffer),o.__webglDepthbuffer===void 0)o.__webglDepthbuffer=e.createRenderbuffer(),ne(o.__webglDepthbuffer,u,!1);else{const q=u.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,B=o.__webglDepthbuffer;e.bindRenderbuffer(e.RENDERBUFFER,B),e.framebufferRenderbuffer(e.FRAMEBUFFER,q,e.RENDERBUFFER,B)}}t.bindFramebuffer(e.FRAMEBUFFER,null)}function xe(u,o,C){const k=i.get(u);o!==void 0&&de(k.__webglFramebuffer,u,u.texture,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,0),C!==void 0&&He(u)}function tt(u){const o=u.texture,C=i.get(u),k=i.get(o);u.addEventListener("dispose",I);const q=u.textures,B=u.isWebGLCubeRenderTarget===!0,ue=q.length>1;if(ue||(k.__webglTexture===void 0&&(k.__webglTexture=e.createTexture()),k.__version=o.version,h.memory.textures++),B){C.__webglFramebuffer=[];for(let ie=0;ie<6;ie++)if(o.mipmaps&&o.mipmaps.length>0){C.__webglFramebuffer[ie]=[];for(let Ee=0;Ee<o.mipmaps.length;Ee++)C.__webglFramebuffer[ie][Ee]=e.createFramebuffer()}else C.__webglFramebuffer[ie]=e.createFramebuffer()}else{if(o.mipmaps&&o.mipmaps.length>0){C.__webglFramebuffer=[];for(let ie=0;ie<o.mipmaps.length;ie++)C.__webglFramebuffer[ie]=e.createFramebuffer()}else C.__webglFramebuffer=e.createFramebuffer();if(ue)for(let ie=0,Ee=q.length;ie<Ee;ie++){const Me=i.get(q[ie]);Me.__webglTexture===void 0&&(Me.__webglTexture=e.createTexture(),h.memory.textures++)}if(u.samples>0&&ye(u)===!1){C.__webglMultisampledFramebuffer=e.createFramebuffer(),C.__webglColorRenderbuffer=[],t.bindFramebuffer(e.FRAMEBUFFER,C.__webglMultisampledFramebuffer);for(let ie=0;ie<q.length;ie++){const Ee=q[ie];C.__webglColorRenderbuffer[ie]=e.createRenderbuffer(),e.bindRenderbuffer(e.RENDERBUFFER,C.__webglColorRenderbuffer[ie]);const Me=r.convert(Ee.format,Ee.colorSpace),Z=r.convert(Ee.type),le=x(Ee.internalFormat,Me,Z,Ee.colorSpace,u.isXRRenderTarget===!0),Te=Ne(u);e.renderbufferStorageMultisample(e.RENDERBUFFER,Te,le,u.width,u.height),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+ie,e.RENDERBUFFER,C.__webglColorRenderbuffer[ie])}e.bindRenderbuffer(e.RENDERBUFFER,null),u.depthBuffer&&(C.__webglDepthRenderbuffer=e.createRenderbuffer(),ne(C.__webglDepthRenderbuffer,u,!0)),t.bindFramebuffer(e.FRAMEBUFFER,null)}}if(B){t.bindTexture(e.TEXTURE_CUBE_MAP,k.__webglTexture),Ge(e.TEXTURE_CUBE_MAP,o);for(let ie=0;ie<6;ie++)if(o.mipmaps&&o.mipmaps.length>0)for(let Ee=0;Ee<o.mipmaps.length;Ee++)de(C.__webglFramebuffer[ie][Ee],u,o,e.COLOR_ATTACHMENT0,e.TEXTURE_CUBE_MAP_POSITIVE_X+ie,Ee);else de(C.__webglFramebuffer[ie],u,o,e.COLOR_ATTACHMENT0,e.TEXTURE_CUBE_MAP_POSITIVE_X+ie,0);c(o)&&a(e.TEXTURE_CUBE_MAP),t.unbindTexture()}else if(ue){for(let ie=0,Ee=q.length;ie<Ee;ie++){const Me=q[ie],Z=i.get(Me);t.bindTexture(e.TEXTURE_2D,Z.__webglTexture),Ge(e.TEXTURE_2D,Me),de(C.__webglFramebuffer,u,Me,e.COLOR_ATTACHMENT0+ie,e.TEXTURE_2D,0),c(Me)&&a(e.TEXTURE_2D)}t.unbindTexture()}else{let ie=e.TEXTURE_2D;if((u.isWebGL3DRenderTarget||u.isWebGLArrayRenderTarget)&&(ie=u.isWebGL3DRenderTarget?e.TEXTURE_3D:e.TEXTURE_2D_ARRAY),t.bindTexture(ie,k.__webglTexture),Ge(ie,o),o.mipmaps&&o.mipmaps.length>0)for(let Ee=0;Ee<o.mipmaps.length;Ee++)de(C.__webglFramebuffer[Ee],u,o,e.COLOR_ATTACHMENT0,ie,Ee);else de(C.__webglFramebuffer,u,o,e.COLOR_ATTACHMENT0,ie,0);c(o)&&a(ie),t.unbindTexture()}u.depthBuffer&&He(u)}function je(u){const o=u.textures;for(let C=0,k=o.length;C<k;C++){const q=o[C];if(c(q)){const B=L(u),ue=i.get(q).__webglTexture;t.bindTexture(B,ue),a(B),t.unbindTexture()}}}const we=[],_=[];function _t(u){if(u.samples>0){if(ye(u)===!1){const o=u.textures,C=u.width,k=u.height;let q=e.COLOR_BUFFER_BIT;const B=u.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,ue=i.get(u),ie=o.length>1;if(ie)for(let Me=0;Me<o.length;Me++)t.bindFramebuffer(e.FRAMEBUFFER,ue.__webglMultisampledFramebuffer),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+Me,e.RENDERBUFFER,null),t.bindFramebuffer(e.FRAMEBUFFER,ue.__webglFramebuffer),e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0+Me,e.TEXTURE_2D,null,0);t.bindFramebuffer(e.READ_FRAMEBUFFER,ue.__webglMultisampledFramebuffer);const Ee=u.texture.mipmaps;Ee&&Ee.length>0?t.bindFramebuffer(e.DRAW_FRAMEBUFFER,ue.__webglFramebuffer[0]):t.bindFramebuffer(e.DRAW_FRAMEBUFFER,ue.__webglFramebuffer);for(let Me=0;Me<o.length;Me++){if(u.resolveDepthBuffer&&(u.depthBuffer&&(q|=e.DEPTH_BUFFER_BIT),u.stencilBuffer&&u.resolveStencilBuffer&&(q|=e.STENCIL_BUFFER_BIT)),ie){e.framebufferRenderbuffer(e.READ_FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.RENDERBUFFER,ue.__webglColorRenderbuffer[Me]);const Z=i.get(o[Me]).__webglTexture;e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,Z,0)}e.blitFramebuffer(0,0,C,k,0,0,C,k,q,e.NEAREST),b===!0&&(we.length=0,_.length=0,we.push(e.COLOR_ATTACHMENT0+Me),u.depthBuffer&&u.resolveDepthBuffer===!1&&(we.push(B),_.push(B),e.invalidateFramebuffer(e.DRAW_FRAMEBUFFER,_)),e.invalidateFramebuffer(e.READ_FRAMEBUFFER,we))}if(t.bindFramebuffer(e.READ_FRAMEBUFFER,null),t.bindFramebuffer(e.DRAW_FRAMEBUFFER,null),ie)for(let Me=0;Me<o.length;Me++){t.bindFramebuffer(e.FRAMEBUFFER,ue.__webglMultisampledFramebuffer),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+Me,e.RENDERBUFFER,ue.__webglColorRenderbuffer[Me]);const Z=i.get(o[Me]).__webglTexture;t.bindFramebuffer(e.FRAMEBUFFER,ue.__webglFramebuffer),e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0+Me,e.TEXTURE_2D,Z,0)}t.bindFramebuffer(e.DRAW_FRAMEBUFFER,ue.__webglMultisampledFramebuffer)}else if(u.depthBuffer&&u.resolveDepthBuffer===!1&&b){const o=u.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT;e.invalidateFramebuffer(e.DRAW_FRAMEBUFFER,[o])}}}function Ne(u){return Math.min(s.maxSamples,u.samples)}function ye(u){const o=i.get(u);return u.samples>0&&n.has("WEBGL_multisampled_render_to_texture")===!0&&o.__useRenderToTexture!==!1}function _e(u){const o=h.render.frame;U.get(u)!==o&&(U.set(u,o),u.update())}function Ye(u,o){const C=u.colorSpace,k=u.format,q=u.type;return u.isCompressedTexture===!0||u.isVideoTexture===!0||C!==Mn&&C!==Gt&&(it.getTransfer(C)===Ke?(k!==Rt||q!==Ot)&&console.warn("THREE.WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType."):console.error("THREE.WebGLTextures: Unsupported texture color space:",C)),o}function pe(u){return typeof HTMLImageElement<"u"&&u instanceof HTMLImageElement?(S.width=u.naturalWidth||u.width,S.height=u.naturalHeight||u.height):typeof VideoFrame<"u"&&u instanceof VideoFrame?(S.width=u.displayWidth,S.height=u.displayHeight):(S.width=u.width,S.height=u.height),S}this.allocateTextureUnit=V,this.resetTextureUnits=K,this.setTexture2D=j,this.setTexture2DArray=W,this.setTexture3D=J,this.setTextureCube=F,this.rebindTextures=xe,this.setupRenderTarget=tt,this.updateRenderTargetMipmap=je,this.updateMultisampleRenderTarget=_t,this.setupDepthRenderbuffer=He,this.setupFrameBufferTexture=de,this.useMultisampledRTT=ye}function Yf(e,n){function t(i,s=Gt){let r;const h=it.getTransfer(s);if(i===Ot)return e.UNSIGNED_BYTE;if(i===Ea)return e.UNSIGNED_SHORT_4_4_4_4;if(i===Sa)return e.UNSIGNED_SHORT_5_5_5_1;if(i===Ur)return e.UNSIGNED_INT_5_9_9_9_REV;if(i===wr)return e.BYTE;if(i===yr)return e.SHORT;if(i===En)return e.UNSIGNED_SHORT;if(i===xa)return e.INT;if(i===nn)return e.UNSIGNED_INT;if(i===It)return e.FLOAT;if(i===Sn)return e.HALF_FLOAT;if(i===Ir)return e.ALPHA;if(i===Nr)return e.RGB;if(i===Rt)return e.RGBA;if(i===$n)return e.DEPTH_COMPONENT;if(i===gn)return e.DEPTH_STENCIL;if(i===Or)return e.RED;if(i===Aa)return e.RED_INTEGER;if(i===Fr)return e.RG;if(i===Ra)return e.RG_INTEGER;if(i===ba)return e.RGBA_INTEGER;if(i===Pn||i===Dn||i===Ln||i===Un)if(h===Ke)if(r=n.get("WEBGL_compressed_texture_s3tc_srgb"),r!==null){if(i===Pn)return r.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(i===Dn)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(i===Ln)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(i===Un)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null;else if(r=n.get("WEBGL_compressed_texture_s3tc"),r!==null){if(i===Pn)return r.COMPRESSED_RGB_S3TC_DXT1_EXT;if(i===Dn)return r.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(i===Ln)return r.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(i===Un)return r.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null;if(i===oi||i===si||i===li||i===ci)if(r=n.get("WEBGL_compressed_texture_pvrtc"),r!==null){if(i===oi)return r.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(i===si)return r.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(i===li)return r.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(i===ci)return r.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null;if(i===fi||i===di||i===ui)if(r=n.get("WEBGL_compressed_texture_etc"),r!==null){if(i===fi||i===di)return h===Ke?r.COMPRESSED_SRGB8_ETC2:r.COMPRESSED_RGB8_ETC2;if(i===ui)return h===Ke?r.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:r.COMPRESSED_RGBA8_ETC2_EAC}else return null;if(i===pi||i===hi||i===_i||i===mi||i===gi||i===vi||i===Ei||i===Si||i===Mi||i===Ti||i===xi||i===Ai||i===Ri||i===bi)if(r=n.get("WEBGL_compressed_texture_astc"),r!==null){if(i===pi)return h===Ke?r.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:r.COMPRESSED_RGBA_ASTC_4x4_KHR;if(i===hi)return h===Ke?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:r.COMPRESSED_RGBA_ASTC_5x4_KHR;if(i===_i)return h===Ke?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:r.COMPRESSED_RGBA_ASTC_5x5_KHR;if(i===mi)return h===Ke?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:r.COMPRESSED_RGBA_ASTC_6x5_KHR;if(i===gi)return h===Ke?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:r.COMPRESSED_RGBA_ASTC_6x6_KHR;if(i===vi)return h===Ke?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:r.COMPRESSED_RGBA_ASTC_8x5_KHR;if(i===Ei)return h===Ke?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:r.COMPRESSED_RGBA_ASTC_8x6_KHR;if(i===Si)return h===Ke?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:r.COMPRESSED_RGBA_ASTC_8x8_KHR;if(i===Mi)return h===Ke?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:r.COMPRESSED_RGBA_ASTC_10x5_KHR;if(i===Ti)return h===Ke?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:r.COMPRESSED_RGBA_ASTC_10x6_KHR;if(i===xi)return h===Ke?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:r.COMPRESSED_RGBA_ASTC_10x8_KHR;if(i===Ai)return h===Ke?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:r.COMPRESSED_RGBA_ASTC_10x10_KHR;if(i===Ri)return h===Ke?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:r.COMPRESSED_RGBA_ASTC_12x10_KHR;if(i===bi)return h===Ke?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:r.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null;if(i===wn||i===Ci||i===Pi)if(r=n.get("EXT_texture_compression_bptc"),r!==null){if(i===wn)return h===Ke?r.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:r.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(i===Ci)return r.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(i===Pi)return r.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null;if(i===Br||i===Di||i===Li||i===Ui)if(r=n.get("EXT_texture_compression_rgtc"),r!==null){if(i===wn)return r.COMPRESSED_RED_RGTC1_EXT;if(i===Di)return r.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(i===Li)return r.COMPRESSED_RED_GREEN_RGTC2_EXT;if(i===Ui)return r.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null;return i===tn?e.UNSIGNED_INT_24_8:e[i]!==void 0?e[i]:null}return{convert:t}}const Kf=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,qf=`
uniform sampler2DArray depthColor;
uniform float depthWidth;
uniform float depthHeight;

void main() {

	vec2 coord = vec2( gl_FragCoord.x / depthWidth, gl_FragCoord.y / depthHeight );

	if ( coord.x >= 1.0 ) {

		gl_FragDepth = texture( depthColor, vec3( coord.x - 1.0, coord.y, 1 ) ).r;

	} else {

		gl_FragDepth = texture( depthColor, vec3( coord.x, coord.y, 0 ) ).r;

	}

}`;class Zf{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(n,t,i){if(this.texture===null){const s=new Ma,r=n.properties.get(s);r.__webglTexture=t.texture,(t.depthNear!==i.depthNear||t.depthFar!==i.depthFar)&&(this.depthNear=t.depthNear,this.depthFar=t.depthFar),this.texture=s}}getMesh(n){if(this.texture!==null&&this.mesh===null){const t=n.cameras[0].viewport,i=new Ft({vertexShader:Kf,fragmentShader:qf,uniforms:{depthColor:{value:this.texture},depthWidth:{value:t.z},depthHeight:{value:t.w}}});this.mesh=new bt(new Ta(20,20),i)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}}class $f extends ja{constructor(n,t){super();const i=this;let s=null,r=1,h=null,d="local-floor",b=1,S=null,U=null,T=null,v=null,A=null,O=null;const D=new Zf,c=t.getContextAttributes();let a=null,L=null;const x=[],m=[],G=new qe;let P=null;const I=new pn;I.viewport=new pt;const H=new pn;H.viewport=new pt;const p=[I,H],f=new Qa;let R=null,K=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function(z){let Q=x[z];return Q===void 0&&(Q=new bn,x[z]=Q),Q.getTargetRaySpace()},this.getControllerGrip=function(z){let Q=x[z];return Q===void 0&&(Q=new bn,x[z]=Q),Q.getGripSpace()},this.getHand=function(z){let Q=x[z];return Q===void 0&&(Q=new bn,x[z]=Q),Q.getHandSpace()};function V(z){const Q=m.indexOf(z.inputSource);if(Q===-1)return;const de=x[Q];de!==void 0&&(de.update(z.inputSource,z.frame,S||h),de.dispatchEvent({type:z.type,data:z.inputSource}))}function Y(){s.removeEventListener("select",V),s.removeEventListener("selectstart",V),s.removeEventListener("selectend",V),s.removeEventListener("squeeze",V),s.removeEventListener("squeezestart",V),s.removeEventListener("squeezeend",V),s.removeEventListener("end",Y),s.removeEventListener("inputsourceschange",j);for(let z=0;z<x.length;z++){const Q=m[z];Q!==null&&(m[z]=null,x[z].disconnect(Q))}R=null,K=null,D.reset(),n.setRenderTarget(a),A=null,v=null,T=null,s=null,L=null,Qe.stop(),i.isPresenting=!1,n.setPixelRatio(P),n.setSize(G.width,G.height,!1),i.dispatchEvent({type:"sessionend"})}this.setFramebufferScaleFactor=function(z){r=z,i.isPresenting===!0&&console.warn("THREE.WebXRManager: Cannot change framebuffer scale while presenting.")},this.setReferenceSpaceType=function(z){d=z,i.isPresenting===!0&&console.warn("THREE.WebXRManager: Cannot change reference space type while presenting.")},this.getReferenceSpace=function(){return S||h},this.setReferenceSpace=function(z){S=z},this.getBaseLayer=function(){return v!==null?v:A},this.getBinding=function(){return T},this.getFrame=function(){return O},this.getSession=function(){return s},this.setSession=async function(z){if(s=z,s!==null){if(a=n.getRenderTarget(),s.addEventListener("select",V),s.addEventListener("selectstart",V),s.addEventListener("selectend",V),s.addEventListener("squeeze",V),s.addEventListener("squeezestart",V),s.addEventListener("squeezeend",V),s.addEventListener("end",Y),s.addEventListener("inputsourceschange",j),c.xrCompatible!==!0&&await t.makeXRCompatible(),P=n.getPixelRatio(),n.getSize(G),typeof XRWebGLBinding<"u"&&"createProjectionLayer"in XRWebGLBinding.prototype){let de=null,ne=null,ve=null;c.depth&&(ve=c.stencil?t.DEPTH24_STENCIL8:t.DEPTH_COMPONENT24,de=c.stencil?gn:$n,ne=c.stencil?tn:nn);const He={colorFormat:t.RGBA8,depthFormat:ve,scaleFactor:r};T=new XRWebGLBinding(s,t),v=T.createProjectionLayer(He),s.updateRenderState({layers:[v]}),n.setPixelRatio(1),n.setSize(v.textureWidth,v.textureHeight,!1),L=new Yt(v.textureWidth,v.textureHeight,{format:Rt,type:Ot,depthTexture:new ha(v.textureWidth,v.textureHeight,ne,void 0,void 0,void 0,void 0,void 0,void 0,de),stencilBuffer:c.stencil,colorSpace:n.outputColorSpace,samples:c.antialias?4:0,resolveDepthBuffer:v.ignoreDepthValues===!1,resolveStencilBuffer:v.ignoreDepthValues===!1})}else{const de={antialias:c.antialias,alpha:!0,depth:c.depth,stencil:c.stencil,framebufferScaleFactor:r};A=new XRWebGLLayer(s,t,de),s.updateRenderState({baseLayer:A}),n.setPixelRatio(1),n.setSize(A.framebufferWidth,A.framebufferHeight,!1),L=new Yt(A.framebufferWidth,A.framebufferHeight,{format:Rt,type:Ot,colorSpace:n.outputColorSpace,stencilBuffer:c.stencil,resolveDepthBuffer:A.ignoreDepthValues===!1,resolveStencilBuffer:A.ignoreDepthValues===!1})}L.isXRRenderTarget=!0,this.setFoveation(b),S=null,h=await s.requestReferenceSpace(d),Qe.setContext(s),Qe.start(),i.isPresenting=!0,i.dispatchEvent({type:"sessionstart"})}},this.getEnvironmentBlendMode=function(){if(s!==null)return s.environmentBlendMode},this.getDepthTexture=function(){return D.getDepthTexture()};function j(z){for(let Q=0;Q<z.removed.length;Q++){const de=z.removed[Q],ne=m.indexOf(de);ne>=0&&(m[ne]=null,x[ne].disconnect(de))}for(let Q=0;Q<z.added.length;Q++){const de=z.added[Q];let ne=m.indexOf(de);if(ne===-1){for(let He=0;He<x.length;He++)if(He>=m.length){m.push(de),ne=He;break}else if(m[He]===null){m[He]=de,ne=He;break}if(ne===-1)break}const ve=x[ne];ve&&ve.connect(de)}}const W=new Ue,J=new Ue;function F(z,Q,de){W.setFromMatrixPosition(Q.matrixWorld),J.setFromMatrixPosition(de.matrixWorld);const ne=W.distanceTo(J),ve=Q.projectionMatrix.elements,He=de.projectionMatrix.elements,xe=ve[14]/(ve[10]-1),tt=ve[14]/(ve[10]+1),je=(ve[9]+1)/ve[5],we=(ve[9]-1)/ve[5],_=(ve[8]-1)/ve[0],_t=(He[8]+1)/He[0],Ne=xe*_,ye=xe*_t,_e=ne/(-_+_t),Ye=_e*-_;if(Q.matrixWorld.decompose(z.position,z.quaternion,z.scale),z.translateX(Ye),z.translateZ(_e),z.matrixWorld.compose(z.position,z.quaternion,z.scale),z.matrixWorldInverse.copy(z.matrixWorld).invert(),ve[10]===-1)z.projectionMatrix.copy(Q.projectionMatrix),z.projectionMatrixInverse.copy(Q.projectionMatrixInverse);else{const pe=xe+_e,u=tt+_e,o=Ne-Ye,C=ye+(ne-Ye),k=je*tt/u*pe,q=we*tt/u*pe;z.projectionMatrix.makePerspective(o,C,k,q,pe,u),z.projectionMatrixInverse.copy(z.projectionMatrix).invert()}}function he(z,Q){Q===null?z.matrixWorld.copy(z.matrix):z.matrixWorld.multiplyMatrices(Q.matrixWorld,z.matrix),z.matrixWorldInverse.copy(z.matrixWorld).invert()}this.updateCamera=function(z){if(s===null)return;let Q=z.near,de=z.far;D.texture!==null&&(D.depthNear>0&&(Q=D.depthNear),D.depthFar>0&&(de=D.depthFar)),f.near=H.near=I.near=Q,f.far=H.far=I.far=de,(R!==f.near||K!==f.far)&&(s.updateRenderState({depthNear:f.near,depthFar:f.far}),R=f.near,K=f.far),I.layers.mask=z.layers.mask|2,H.layers.mask=z.layers.mask|4,f.layers.mask=I.layers.mask|H.layers.mask;const ne=z.parent,ve=f.cameras;he(f,ne);for(let He=0;He<ve.length;He++)he(ve[He],ne);ve.length===2?F(f,I,H):f.projectionMatrix.copy(I.projectionMatrix),Se(z,f,ne)};function Se(z,Q,de){de===null?z.matrix.copy(Q.matrixWorld):(z.matrix.copy(de.matrixWorld),z.matrix.invert(),z.matrix.multiply(Q.matrixWorld)),z.matrix.decompose(z.position,z.quaternion,z.scale),z.updateMatrixWorld(!0),z.projectionMatrix.copy(Q.projectionMatrix),z.projectionMatrixInverse.copy(Q.projectionMatrixInverse),z.isPerspectiveCamera&&(z.fov=Ja*2*Math.atan(1/z.projectionMatrix.elements[5]),z.zoom=1)}this.getCamera=function(){return f},this.getFoveation=function(){if(!(v===null&&A===null))return b},this.setFoveation=function(z){b=z,v!==null&&(v.fixedFoveation=z),A!==null&&A.fixedFoveation!==void 0&&(A.fixedFoveation=z)},this.hasDepthSensing=function(){return D.texture!==null},this.getDepthSensingMesh=function(){return D.getMesh(f)};let Le=null;function Ge(z,Q){if(U=Q.getViewerPose(S||h),O=Q,U!==null){const de=U.views;A!==null&&(n.setRenderTargetFramebuffer(L,A.framebuffer),n.setRenderTarget(L));let ne=!1;de.length!==f.cameras.length&&(f.cameras.length=0,ne=!0);for(let xe=0;xe<de.length;xe++){const tt=de[xe];let je=null;if(A!==null)je=A.getViewport(tt);else{const _=T.getViewSubImage(v,tt);je=_.viewport,xe===0&&(n.setRenderTargetTextures(L,_.colorTexture,_.depthStencilTexture),n.setRenderTarget(L))}let we=p[xe];we===void 0&&(we=new pn,we.layers.enable(xe),we.viewport=new pt,p[xe]=we),we.matrix.fromArray(tt.transform.matrix),we.matrix.decompose(we.position,we.quaternion,we.scale),we.projectionMatrix.fromArray(tt.projectionMatrix),we.projectionMatrixInverse.copy(we.projectionMatrix).invert(),we.viewport.set(je.x,je.y,je.width,je.height),xe===0&&(f.matrix.copy(we.matrix),f.matrix.decompose(f.position,f.quaternion,f.scale)),ne===!0&&f.cameras.push(we)}const ve=s.enabledFeatures;if(ve&&ve.includes("depth-sensing")&&s.depthUsage=="gpu-optimized"&&T){const xe=T.getDepthInformation(de[0]);xe&&xe.isValid&&xe.texture&&D.init(n,xe,s.renderState)}}for(let de=0;de<x.length;de++){const ne=m[de],ve=x[de];ne!==null&&ve!==void 0&&ve.update(ne,Q,S||h)}Le&&Le(z,Q),Q.detectedPlanes&&i.dispatchEvent({type:"planesdetected",data:Q}),O=null}const Qe=new wa;Qe.setAnimationLoop(Ge),this.setAnimationLoop=function(z){Le=z},this.dispose=function(){}}}const Ut=new La,jf=new Xt;function Qf(e,n){function t(c,a){c.matrixAutoUpdate===!0&&c.updateMatrix(),a.value.copy(c.matrix)}function i(c,a){a.color.getRGB(c.fogColor.value,Pa(e)),a.isFog?(c.fogNear.value=a.near,c.fogFar.value=a.far):a.isFogExp2&&(c.fogDensity.value=a.density)}function s(c,a,L,x,m){a.isMeshBasicMaterial||a.isMeshLambertMaterial?r(c,a):a.isMeshToonMaterial?(r(c,a),T(c,a)):a.isMeshPhongMaterial?(r(c,a),U(c,a)):a.isMeshStandardMaterial?(r(c,a),v(c,a),a.isMeshPhysicalMaterial&&A(c,a,m)):a.isMeshMatcapMaterial?(r(c,a),O(c,a)):a.isMeshDepthMaterial?r(c,a):a.isMeshDistanceMaterial?(r(c,a),D(c,a)):a.isMeshNormalMaterial?r(c,a):a.isLineBasicMaterial?(h(c,a),a.isLineDashedMaterial&&d(c,a)):a.isPointsMaterial?b(c,a,L,x):a.isSpriteMaterial?S(c,a):a.isShadowMaterial?(c.color.value.copy(a.color),c.opacity.value=a.opacity):a.isShaderMaterial&&(a.uniformsNeedUpdate=!1)}function r(c,a){c.opacity.value=a.opacity,a.color&&c.diffuse.value.copy(a.color),a.emissive&&c.emissive.value.copy(a.emissive).multiplyScalar(a.emissiveIntensity),a.map&&(c.map.value=a.map,t(a.map,c.mapTransform)),a.alphaMap&&(c.alphaMap.value=a.alphaMap,t(a.alphaMap,c.alphaMapTransform)),a.bumpMap&&(c.bumpMap.value=a.bumpMap,t(a.bumpMap,c.bumpMapTransform),c.bumpScale.value=a.bumpScale,a.side===vt&&(c.bumpScale.value*=-1)),a.normalMap&&(c.normalMap.value=a.normalMap,t(a.normalMap,c.normalMapTransform),c.normalScale.value.copy(a.normalScale),a.side===vt&&c.normalScale.value.negate()),a.displacementMap&&(c.displacementMap.value=a.displacementMap,t(a.displacementMap,c.displacementMapTransform),c.displacementScale.value=a.displacementScale,c.displacementBias.value=a.displacementBias),a.emissiveMap&&(c.emissiveMap.value=a.emissiveMap,t(a.emissiveMap,c.emissiveMapTransform)),a.specularMap&&(c.specularMap.value=a.specularMap,t(a.specularMap,c.specularMapTransform)),a.alphaTest>0&&(c.alphaTest.value=a.alphaTest);const L=n.get(a),x=L.envMap,m=L.envMapRotation;x&&(c.envMap.value=x,Ut.copy(m),Ut.x*=-1,Ut.y*=-1,Ut.z*=-1,x.isCubeTexture&&x.isRenderTargetTexture===!1&&(Ut.y*=-1,Ut.z*=-1),c.envMapRotation.value.setFromMatrix4(jf.makeRotationFromEuler(Ut)),c.flipEnvMap.value=x.isCubeTexture&&x.isRenderTargetTexture===!1?-1:1,c.reflectivity.value=a.reflectivity,c.ior.value=a.ior,c.refractionRatio.value=a.refractionRatio),a.lightMap&&(c.lightMap.value=a.lightMap,c.lightMapIntensity.value=a.lightMapIntensity,t(a.lightMap,c.lightMapTransform)),a.aoMap&&(c.aoMap.value=a.aoMap,c.aoMapIntensity.value=a.aoMapIntensity,t(a.aoMap,c.aoMapTransform))}function h(c,a){c.diffuse.value.copy(a.color),c.opacity.value=a.opacity,a.map&&(c.map.value=a.map,t(a.map,c.mapTransform))}function d(c,a){c.dashSize.value=a.dashSize,c.totalSize.value=a.dashSize+a.gapSize,c.scale.value=a.scale}function b(c,a,L,x){c.diffuse.value.copy(a.color),c.opacity.value=a.opacity,c.size.value=a.size*L,c.scale.value=x*.5,a.map&&(c.map.value=a.map,t(a.map,c.uvTransform)),a.alphaMap&&(c.alphaMap.value=a.alphaMap,t(a.alphaMap,c.alphaMapTransform)),a.alphaTest>0&&(c.alphaTest.value=a.alphaTest)}function S(c,a){c.diffuse.value.copy(a.color),c.opacity.value=a.opacity,c.rotation.value=a.rotation,a.map&&(c.map.value=a.map,t(a.map,c.mapTransform)),a.alphaMap&&(c.alphaMap.value=a.alphaMap,t(a.alphaMap,c.alphaMapTransform)),a.alphaTest>0&&(c.alphaTest.value=a.alphaTest)}function U(c,a){c.specular.value.copy(a.specular),c.shininess.value=Math.max(a.shininess,1e-4)}function T(c,a){a.gradientMap&&(c.gradientMap.value=a.gradientMap)}function v(c,a){c.metalness.value=a.metalness,a.metalnessMap&&(c.metalnessMap.value=a.metalnessMap,t(a.metalnessMap,c.metalnessMapTransform)),c.roughness.value=a.roughness,a.roughnessMap&&(c.roughnessMap.value=a.roughnessMap,t(a.roughnessMap,c.roughnessMapTransform)),a.envMap&&(c.envMapIntensity.value=a.envMapIntensity)}function A(c,a,L){c.ior.value=a.ior,a.sheen>0&&(c.sheenColor.value.copy(a.sheenColor).multiplyScalar(a.sheen),c.sheenRoughness.value=a.sheenRoughness,a.sheenColorMap&&(c.sheenColorMap.value=a.sheenColorMap,t(a.sheenColorMap,c.sheenColorMapTransform)),a.sheenRoughnessMap&&(c.sheenRoughnessMap.value=a.sheenRoughnessMap,t(a.sheenRoughnessMap,c.sheenRoughnessMapTransform))),a.clearcoat>0&&(c.clearcoat.value=a.clearcoat,c.clearcoatRoughness.value=a.clearcoatRoughness,a.clearcoatMap&&(c.clearcoatMap.value=a.clearcoatMap,t(a.clearcoatMap,c.clearcoatMapTransform)),a.clearcoatRoughnessMap&&(c.clearcoatRoughnessMap.value=a.clearcoatRoughnessMap,t(a.clearcoatRoughnessMap,c.clearcoatRoughnessMapTransform)),a.clearcoatNormalMap&&(c.clearcoatNormalMap.value=a.clearcoatNormalMap,t(a.clearcoatNormalMap,c.clearcoatNormalMapTransform),c.clearcoatNormalScale.value.copy(a.clearcoatNormalScale),a.side===vt&&c.clearcoatNormalScale.value.negate())),a.dispersion>0&&(c.dispersion.value=a.dispersion),a.iridescence>0&&(c.iridescence.value=a.iridescence,c.iridescenceIOR.value=a.iridescenceIOR,c.iridescenceThicknessMinimum.value=a.iridescenceThicknessRange[0],c.iridescenceThicknessMaximum.value=a.iridescenceThicknessRange[1],a.iridescenceMap&&(c.iridescenceMap.value=a.iridescenceMap,t(a.iridescenceMap,c.iridescenceMapTransform)),a.iridescenceThicknessMap&&(c.iridescenceThicknessMap.value=a.iridescenceThicknessMap,t(a.iridescenceThicknessMap,c.iridescenceThicknessMapTransform))),a.transmission>0&&(c.transmission.value=a.transmission,c.transmissionSamplerMap.value=L.texture,c.transmissionSamplerSize.value.set(L.width,L.height),a.transmissionMap&&(c.transmissionMap.value=a.transmissionMap,t(a.transmissionMap,c.transmissionMapTransform)),c.thickness.value=a.thickness,a.thicknessMap&&(c.thicknessMap.value=a.thicknessMap,t(a.thicknessMap,c.thicknessMapTransform)),c.attenuationDistance.value=a.attenuationDistance,c.attenuationColor.value.copy(a.attenuationColor)),a.anisotropy>0&&(c.anisotropyVector.value.set(a.anisotropy*Math.cos(a.anisotropyRotation),a.anisotropy*Math.sin(a.anisotropyRotation)),a.anisotropyMap&&(c.anisotropyMap.value=a.anisotropyMap,t(a.anisotropyMap,c.anisotropyMapTransform))),c.specularIntensity.value=a.specularIntensity,c.specularColor.value.copy(a.specularColor),a.specularColorMap&&(c.specularColorMap.value=a.specularColorMap,t(a.specularColorMap,c.specularColorMapTransform)),a.specularIntensityMap&&(c.specularIntensityMap.value=a.specularIntensityMap,t(a.specularIntensityMap,c.specularIntensityMapTransform))}function O(c,a){a.matcap&&(c.matcap.value=a.matcap)}function D(c,a){const L=n.get(a).light;c.referencePosition.value.setFromMatrixPosition(L.matrixWorld),c.nearDistance.value=L.shadow.camera.near,c.farDistance.value=L.shadow.camera.far}return{refreshFogUniforms:i,refreshMaterialUniforms:s}}function Jf(e,n,t,i){let s={},r={},h=[];const d=e.getParameter(e.MAX_UNIFORM_BUFFER_BINDINGS);function b(L,x){const m=x.program;i.uniformBlockBinding(L,m)}function S(L,x){let m=s[L.id];m===void 0&&(O(L),m=U(L),s[L.id]=m,L.addEventListener("dispose",c));const G=x.program;i.updateUBOMapping(L,G);const P=n.render.frame;r[L.id]!==P&&(v(L),r[L.id]=P)}function U(L){const x=T();L.__bindingPointIndex=x;const m=e.createBuffer(),G=L.__size,P=L.usage;return e.bindBuffer(e.UNIFORM_BUFFER,m),e.bufferData(e.UNIFORM_BUFFER,G,P),e.bindBuffer(e.UNIFORM_BUFFER,null),e.bindBufferBase(e.UNIFORM_BUFFER,x,m),m}function T(){for(let L=0;L<d;L++)if(h.indexOf(L)===-1)return h.push(L),L;return console.error("THREE.WebGLRenderer: Maximum number of simultaneously usable uniforms groups reached."),0}function v(L){const x=s[L.id],m=L.uniforms,G=L.__cache;e.bindBuffer(e.UNIFORM_BUFFER,x);for(let P=0,I=m.length;P<I;P++){const H=Array.isArray(m[P])?m[P]:[m[P]];for(let p=0,f=H.length;p<f;p++){const R=H[p];if(A(R,P,p,G)===!0){const K=R.__offset,V=Array.isArray(R.value)?R.value:[R.value];let Y=0;for(let j=0;j<V.length;j++){const W=V[j],J=D(W);typeof W=="number"||typeof W=="boolean"?(R.__data[0]=W,e.bufferSubData(e.UNIFORM_BUFFER,K+Y,R.__data)):W.isMatrix3?(R.__data[0]=W.elements[0],R.__data[1]=W.elements[1],R.__data[2]=W.elements[2],R.__data[3]=0,R.__data[4]=W.elements[3],R.__data[5]=W.elements[4],R.__data[6]=W.elements[5],R.__data[7]=0,R.__data[8]=W.elements[6],R.__data[9]=W.elements[7],R.__data[10]=W.elements[8],R.__data[11]=0):(W.toArray(R.__data,Y),Y+=J.storage/Float32Array.BYTES_PER_ELEMENT)}e.bufferSubData(e.UNIFORM_BUFFER,K,R.__data)}}}e.bindBuffer(e.UNIFORM_BUFFER,null)}function A(L,x,m,G){const P=L.value,I=x+"_"+m;if(G[I]===void 0)return typeof P=="number"||typeof P=="boolean"?G[I]=P:G[I]=P.clone(),!0;{const H=G[I];if(typeof P=="number"||typeof P=="boolean"){if(H!==P)return G[I]=P,!0}else if(H.equals(P)===!1)return H.copy(P),!0}return!1}function O(L){const x=L.uniforms;let m=0;const G=16;for(let I=0,H=x.length;I<H;I++){const p=Array.isArray(x[I])?x[I]:[x[I]];for(let f=0,R=p.length;f<R;f++){const K=p[f],V=Array.isArray(K.value)?K.value:[K.value];for(let Y=0,j=V.length;Y<j;Y++){const W=V[Y],J=D(W),F=m%G,he=F%J.boundary,Se=F+he;m+=he,Se!==0&&G-Se<J.storage&&(m+=G-Se),K.__data=new Float32Array(J.storage/Float32Array.BYTES_PER_ELEMENT),K.__offset=m,m+=J.storage}}}const P=m%G;return P>0&&(m+=G-P),L.__size=m,L.__cache={},this}function D(L){const x={boundary:0,storage:0};return typeof L=="number"||typeof L=="boolean"?(x.boundary=4,x.storage=4):L.isVector2?(x.boundary=8,x.storage=8):L.isVector3||L.isColor?(x.boundary=16,x.storage=12):L.isVector4?(x.boundary=16,x.storage=16):L.isMatrix3?(x.boundary=48,x.storage=48):L.isMatrix4?(x.boundary=64,x.storage=64):L.isTexture?console.warn("THREE.WebGLRenderer: Texture samplers can not be part of an uniforms group."):console.warn("THREE.WebGLRenderer: Unsupported uniform value type.",L),x}function c(L){const x=L.target;x.removeEventListener("dispose",c);const m=h.indexOf(x.__bindingPointIndex);h.splice(m,1),e.deleteBuffer(s[x.id]),delete s[x.id],delete r[x.id]}function a(){for(const L in s)e.deleteBuffer(s[L]);h=[],s={},r={}}return{bind:b,update:S,dispose:a}}class hd{constructor(n={}){const{canvas:t=Wa(),context:i=null,depth:s=!0,stencil:r=!1,alpha:h=!1,antialias:d=!1,premultipliedAlpha:b=!0,preserveDrawingBuffer:S=!1,powerPreference:U="default",failIfMajorPerformanceCaveat:T=!1,reverseDepthBuffer:v=!1}=n;this.isWebGLRenderer=!0;let A;if(i!==null){if(typeof WebGLRenderingContext<"u"&&i instanceof WebGLRenderingContext)throw new Error("THREE.WebGLRenderer: WebGL 1 is not supported since r163.");A=i.getContextAttributes().alpha}else A=h;const O=new Uint32Array(4),D=new Int32Array(4);let c=null,a=null;const L=[],x=[];this.domElement=t,this.debug={checkShaderErrors:!0,onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this.toneMapping=Ct,this.toneMappingExposure=1,this.transmissionResolutionScale=1;const m=this;let G=!1;this._outputColorSpace=Xa;let P=0,I=0,H=null,p=-1,f=null;const R=new pt,K=new pt;let V=null;const Y=new $e(0);let j=0,W=t.width,J=t.height,F=1,he=null,Se=null;const Le=new pt(0,0,W,J),Ge=new pt(0,0,W,J);let Qe=!1;const z=new pa;let Q=!1,de=!1;const ne=new Xt,ve=new Xt,He=new Ue,xe=new pt,tt={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0};let je=!1;function we(){return H===null?F:1}let _=i;function _t(l,E){return t.getContext(l,E)}try{const l={alpha:!0,depth:s,stencil:r,antialias:d,premultipliedAlpha:b,preserveDrawingBuffer:S,powerPreference:U,failIfMajorPerformanceCaveat:T};if("setAttribute"in t&&t.setAttribute("data-engine",`three.js r${Ya}`),t.addEventListener("webglcontextlost",X,!1),t.addEventListener("webglcontextrestored",oe,!1),t.addEventListener("webglcontextcreationerror",re,!1),_===null){const E="webgl2";if(_=_t(E,l),_===null)throw _t(E)?new Error("Error creating WebGL context with your selected attributes."):new Error("Error creating WebGL context.")}}catch(l){throw console.error("THREE.WebGLRenderer: "+l.message),l}let Ne,ye,_e,Ye,pe,u,o,C,k,q,B,ue,ie,Ee,Me,Z,le,Te,Re,ce,Ie,Pe,Xe,g;function ae(){Ne=new cc(_),Ne.init(),Pe=new Yf(_,Ne),ye=new nc(_,Ne,n,Pe),_e=new Wf(_,Ne),ye.reverseDepthBuffer&&v&&_e.buffers.depth.setReversed(!0),Ye=new uc(_),pe=new Uf,u=new Xf(_,Ne,_e,pe,ye,Pe,Ye),o=new ac(m),C=new lc(m),k=new vo(_),Xe=new ec(_,k),q=new fc(_,k,Ye,Xe),B=new hc(_,q,k,Ye),Re=new pc(_,ye,u),Z=new ic(pe),ue=new Lf(m,o,C,Ne,ye,Xe,Z),ie=new Qf(m,pe),Ee=new yf,Me=new Hf(Ne),Te=new Jl(m,o,C,_e,B,A,b),le=new kf(m,B,ye),g=new Jf(_,Ye,ye,_e),ce=new tc(_,Ne,Ye),Ie=new dc(_,Ne,Ye),Ye.programs=ue.programs,m.capabilities=ye,m.extensions=Ne,m.properties=pe,m.renderLists=Ee,m.shadowMap=le,m.state=_e,m.info=Ye}ae();const N=new $f(m,_);this.xr=N,this.getContext=function(){return _},this.getContextAttributes=function(){return _.getContextAttributes()},this.forceContextLoss=function(){const l=Ne.get("WEBGL_lose_context");l&&l.loseContext()},this.forceContextRestore=function(){const l=Ne.get("WEBGL_lose_context");l&&l.restoreContext()},this.getPixelRatio=function(){return F},this.setPixelRatio=function(l){l!==void 0&&(F=l,this.setSize(W,J,!1))},this.getSize=function(l){return l.set(W,J)},this.setSize=function(l,E,w=!0){if(N.isPresenting){console.warn("THREE.WebGLRenderer: Can't change size while VR device is presenting.");return}W=l,J=E,t.width=Math.floor(l*F),t.height=Math.floor(E*F),w===!0&&(t.style.width=l+"px",t.style.height=E+"px"),this.setViewport(0,0,l,E)},this.getDrawingBufferSize=function(l){return l.set(W*F,J*F).floor()},this.setDrawingBufferSize=function(l,E,w){W=l,J=E,F=w,t.width=Math.floor(l*w),t.height=Math.floor(E*w),this.setViewport(0,0,l,E)},this.getCurrentViewport=function(l){return l.copy(R)},this.getViewport=function(l){return l.copy(Le)},this.setViewport=function(l,E,w,y){l.isVector4?Le.set(l.x,l.y,l.z,l.w):Le.set(l,E,w,y),_e.viewport(R.copy(Le).multiplyScalar(F).round())},this.getScissor=function(l){return l.copy(Ge)},this.setScissor=function(l,E,w,y){l.isVector4?Ge.set(l.x,l.y,l.z,l.w):Ge.set(l,E,w,y),_e.scissor(K.copy(Ge).multiplyScalar(F).round())},this.getScissorTest=function(){return Qe},this.setScissorTest=function(l){_e.setScissorTest(Qe=l)},this.setOpaqueSort=function(l){he=l},this.setTransparentSort=function(l){Se=l},this.getClearColor=function(l){return l.copy(Te.getClearColor())},this.setClearColor=function(){Te.setClearColor(...arguments)},this.getClearAlpha=function(){return Te.getClearAlpha()},this.setClearAlpha=function(){Te.setClearAlpha(...arguments)},this.clear=function(l=!0,E=!0,w=!0){let y=0;if(l){let M=!1;if(H!==null){const $=H.texture.format;M=$===ba||$===Ra||$===Aa}if(M){const $=H.texture.type,te=$===Ot||$===nn||$===En||$===tn||$===Ea||$===Sa,se=Te.getClearColor(),fe=Te.getClearAlpha(),be=se.r,Ae=se.g,me=se.b;te?(O[0]=be,O[1]=Ae,O[2]=me,O[3]=fe,_.clearBufferuiv(_.COLOR,0,O)):(D[0]=be,D[1]=Ae,D[2]=me,D[3]=fe,_.clearBufferiv(_.COLOR,0,D))}else y|=_.COLOR_BUFFER_BIT}E&&(y|=_.DEPTH_BUFFER_BIT),w&&(y|=_.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(4294967295)),_.clear(y)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.dispose=function(){t.removeEventListener("webglcontextlost",X,!1),t.removeEventListener("webglcontextrestored",oe,!1),t.removeEventListener("webglcontextcreationerror",re,!1),Te.dispose(),Ee.dispose(),Me.dispose(),pe.dispose(),o.dispose(),C.dispose(),B.dispose(),Xe.dispose(),g.dispose(),ue.dispose(),N.dispose(),N.removeEventListener("sessionstart",Jn),N.removeEventListener("sessionend",ei),Pt.stop()};function X(l){l.preventDefault(),console.log("THREE.WebGLRenderer: Context Lost."),G=!0}function oe(){console.log("THREE.WebGLRenderer: Context Restored."),G=!1;const l=Ye.autoReset,E=le.enabled,w=le.autoUpdate,y=le.needsUpdate,M=le.type;ae(),Ye.autoReset=l,le.enabled=E,le.autoUpdate=w,le.needsUpdate=y,le.type=M}function re(l){console.error("THREE.WebGLRenderer: A WebGL context could not be created. Reason: ",l.statusMessage)}function Ce(l){const E=l.target;E.removeEventListener("dispose",Ce),Je(E)}function Je(l){lt(l),pe.remove(l)}function lt(l){const E=pe.get(l).programs;E!==void 0&&(E.forEach(function(w){ue.releaseProgram(w)}),l.isShaderMaterial&&ue.releaseShaderCache(l))}this.renderBufferDirect=function(l,E,w,y,M,$){E===null&&(E=tt);const te=M.isMesh&&M.matrixWorld.determinant()<0,se=Ba(l,E,w,y,M);_e.setMaterial(y,te);let fe=w.index,be=1;if(y.wireframe===!0){if(fe=q.getWireframeAttribute(w),fe===void 0)return;be=2}const Ae=w.drawRange,me=w.attributes.position;let Oe=Ae.start*be,Ve=(Ae.start+Ae.count)*be;$!==null&&(Oe=Math.max(Oe,$.start*be),Ve=Math.min(Ve,($.start+$.count)*be)),fe!==null?(Oe=Math.max(Oe,0),Ve=Math.min(Ve,fe.count)):me!=null&&(Oe=Math.max(Oe,0),Ve=Math.min(Ve,me.count));const nt=Ve-Oe;if(nt<0||nt===1/0)return;Xe.setup(M,y,se,w,fe);let et,Fe=ce;if(fe!==null&&(et=k.get(fe),Fe=Ie,Fe.setIndex(et)),M.isMesh)y.wireframe===!0?(_e.setLineWidth(y.wireframeLinewidth*we()),Fe.setMode(_.LINES)):Fe.setMode(_.TRIANGLES);else if(M.isLine){let ge=y.linewidth;ge===void 0&&(ge=1),_e.setLineWidth(ge*we()),M.isLineSegments?Fe.setMode(_.LINES):M.isLineLoop?Fe.setMode(_.LINE_LOOP):Fe.setMode(_.LINE_STRIP)}else M.isPoints?Fe.setMode(_.POINTS):M.isSprite&&Fe.setMode(_.TRIANGLES);if(M.isBatchedMesh)if(M._multiDrawInstances!==null)un("THREE.WebGLRenderer: renderMultiDrawInstances has been deprecated and will be removed in r184. Append to renderMultiDraw arguments and use indirection."),Fe.renderMultiDrawInstances(M._multiDrawStarts,M._multiDrawCounts,M._multiDrawCount,M._multiDrawInstances);else if(Ne.get("WEBGL_multi_draw"))Fe.renderMultiDraw(M._multiDrawStarts,M._multiDrawCounts,M._multiDrawCount);else{const ge=M._multiDrawStarts,st=M._multiDrawCounts,ke=M._multiDrawCount,St=fe?k.get(fe).bytesPerElement:1,Bt=pe.get(y).currentProgram.getUniforms();for(let ht=0;ht<ke;ht++)Bt.setValue(_,"_gl_DrawID",ht),Fe.render(ge[ht]/St,st[ht])}else if(M.isInstancedMesh)Fe.renderInstances(Oe,nt,M.count);else if(w.isInstancedBufferGeometry){const ge=w._maxInstanceCount!==void 0?w._maxInstanceCount:1/0,st=Math.min(w.instanceCount,ge);Fe.renderInstances(Oe,nt,st)}else Fe.render(Oe,nt)};function ze(l,E,w){l.transparent===!0&&l.side===At&&l.forceSinglePass===!1?(l.side=vt,l.needsUpdate=!0,on(l,E,w),l.side=en,l.needsUpdate=!0,on(l,E,w),l.side=At):on(l,E,w)}this.compile=function(l,E,w=null){w===null&&(w=l),a=Me.get(w),a.init(E),x.push(a),w.traverseVisible(function(M){M.isLight&&M.layers.test(E.layers)&&(a.pushLight(M),M.castShadow&&a.pushShadow(M))}),l!==w&&l.traverseVisible(function(M){M.isLight&&M.layers.test(E.layers)&&(a.pushLight(M),M.castShadow&&a.pushShadow(M))}),a.setupLights();const y=new Set;return l.traverse(function(M){if(!(M.isMesh||M.isPoints||M.isLine||M.isSprite))return;const $=M.material;if($)if(Array.isArray($))for(let te=0;te<$.length;te++){const se=$[te];ze(se,w,M),y.add(se)}else ze($,w,M),y.add($)}),a=x.pop(),y},this.compileAsync=function(l,E,w=null){const y=this.compile(l,E,w);return new Promise(M=>{function $(){if(y.forEach(function(te){pe.get(te).currentProgram.isReady()&&y.delete(te)}),y.size===0){M(l);return}setTimeout($,10)}Ne.get("KHR_parallel_shader_compile")!==null?$():setTimeout($,10)})};let Et=null;function Tt(l){Et&&Et(l)}function Jn(){Pt.stop()}function ei(){Pt.start()}const Pt=new wa;Pt.setAnimationLoop(Tt),typeof self<"u"&&Pt.setContext(self),this.setAnimationLoop=function(l){Et=l,N.setAnimationLoop(l),l===null?Pt.stop():Pt.start()},N.addEventListener("sessionstart",Jn),N.addEventListener("sessionend",ei),this.render=function(l,E){if(E!==void 0&&E.isCamera!==!0){console.error("THREE.WebGLRenderer.render: camera is not an instance of THREE.Camera.");return}if(G===!0)return;if(l.matrixWorldAutoUpdate===!0&&l.updateMatrixWorld(),E.parent===null&&E.matrixWorldAutoUpdate===!0&&E.updateMatrixWorld(),N.enabled===!0&&N.isPresenting===!0&&(N.cameraAutoUpdate===!0&&N.updateCamera(E),E=N.getCamera()),l.isScene===!0&&l.onBeforeRender(m,l,E,H),a=Me.get(l,x.length),a.init(E),x.push(a),ve.multiplyMatrices(E.projectionMatrix,E.matrixWorldInverse),z.setFromProjectionMatrix(ve),de=this.localClippingEnabled,Q=Z.init(this.clippingPlanes,de),c=Ee.get(l,L.length),c.init(),L.push(c),N.enabled===!0&&N.isPresenting===!0){const $=m.xr.getDepthSensingMesh();$!==null&&An($,E,-1/0,m.sortObjects)}An(l,E,0,m.sortObjects),c.finish(),m.sortObjects===!0&&c.sort(he,Se),je=N.enabled===!1||N.isPresenting===!1||N.hasDepthSensing()===!1,je&&Te.addToRenderList(c,l),this.info.render.frame++,Q===!0&&Z.beginShadows();const w=a.state.shadowsArray;le.render(w,l,E),Q===!0&&Z.endShadows(),this.info.autoReset===!0&&this.info.reset();const y=c.opaque,M=c.transmissive;if(a.setupLights(),E.isArrayCamera){const $=E.cameras;if(M.length>0)for(let te=0,se=$.length;te<se;te++){const fe=$[te];ni(y,M,l,fe)}je&&Te.render(l);for(let te=0,se=$.length;te<se;te++){const fe=$[te];ti(c,l,fe,fe.viewport)}}else M.length>0&&ni(y,M,l,E),je&&Te.render(l),ti(c,l,E);H!==null&&I===0&&(u.updateMultisampleRenderTarget(H),u.updateRenderTargetMipmap(H)),l.isScene===!0&&l.onAfterRender(m,l,E),Xe.resetDefaultState(),p=-1,f=null,x.pop(),x.length>0?(a=x[x.length-1],Q===!0&&Z.setGlobalState(m.clippingPlanes,a.state.camera)):a=null,L.pop(),L.length>0?c=L[L.length-1]:c=null};function An(l,E,w,y){if(l.visible===!1)return;if(l.layers.test(E.layers)){if(l.isGroup)w=l.renderOrder;else if(l.isLOD)l.autoUpdate===!0&&l.update(E);else if(l.isLight)a.pushLight(l),l.castShadow&&a.pushShadow(l);else if(l.isSprite){if(!l.frustumCulled||z.intersectsSprite(l)){y&&xe.setFromMatrixPosition(l.matrixWorld).applyMatrix4(ve);const te=B.update(l),se=l.material;se.visible&&c.push(l,te,se,w,xe.z,null)}}else if((l.isMesh||l.isLine||l.isPoints)&&(!l.frustumCulled||z.intersectsObject(l))){const te=B.update(l),se=l.material;if(y&&(l.boundingSphere!==void 0?(l.boundingSphere===null&&l.computeBoundingSphere(),xe.copy(l.boundingSphere.center)):(te.boundingSphere===null&&te.computeBoundingSphere(),xe.copy(te.boundingSphere.center)),xe.applyMatrix4(l.matrixWorld).applyMatrix4(ve)),Array.isArray(se)){const fe=te.groups;for(let be=0,Ae=fe.length;be<Ae;be++){const me=fe[be],Oe=se[me.materialIndex];Oe&&Oe.visible&&c.push(l,te,Oe,w,xe.z,me)}}else se.visible&&c.push(l,te,se,w,xe.z,null)}}const $=l.children;for(let te=0,se=$.length;te<se;te++)An($[te],E,w,y)}function ti(l,E,w,y){const M=l.opaque,$=l.transmissive,te=l.transparent;a.setupLightsView(w),Q===!0&&Z.setGlobalState(m.clippingPlanes,w),y&&_e.viewport(R.copy(y)),M.length>0&&rn(M,E,w),$.length>0&&rn($,E,w),te.length>0&&rn(te,E,w),_e.buffers.depth.setTest(!0),_e.buffers.depth.setMask(!0),_e.buffers.color.setMask(!0),_e.setPolygonOffset(!1)}function ni(l,E,w,y){if((w.isScene===!0?w.overrideMaterial:null)!==null)return;a.state.transmissionRenderTarget[y.id]===void 0&&(a.state.transmissionRenderTarget[y.id]=new Yt(1,1,{generateMipmaps:!0,type:Ne.has("EXT_color_buffer_half_float")||Ne.has("EXT_color_buffer_float")?Sn:Ot,minFilter:jt,samples:4,stencilBuffer:r,resolveDepthBuffer:!1,resolveStencilBuffer:!1,colorSpace:it.workingColorSpace}));const $=a.state.transmissionRenderTarget[y.id],te=y.viewport||R;$.setSize(te.z*m.transmissionResolutionScale,te.w*m.transmissionResolutionScale);const se=m.getRenderTarget();m.setRenderTarget($),m.getClearColor(Y),j=m.getClearAlpha(),j<1&&m.setClearColor(16777215,.5),m.clear(),je&&Te.render(w);const fe=m.toneMapping;m.toneMapping=Ct;const be=y.viewport;if(y.viewport!==void 0&&(y.viewport=void 0),a.setupLightsView(y),Q===!0&&Z.setGlobalState(m.clippingPlanes,y),rn(l,w,y),u.updateMultisampleRenderTarget($),u.updateRenderTargetMipmap($),Ne.has("WEBGL_multisampled_render_to_texture")===!1){let Ae=!1;for(let me=0,Oe=E.length;me<Oe;me++){const Ve=E[me],nt=Ve.object,et=Ve.geometry,Fe=Ve.material,ge=Ve.group;if(Fe.side===At&&nt.layers.test(y.layers)){const st=Fe.side;Fe.side=vt,Fe.needsUpdate=!0,ii(nt,w,y,et,Fe,ge),Fe.side=st,Fe.needsUpdate=!0,Ae=!0}}Ae===!0&&(u.updateMultisampleRenderTarget($),u.updateRenderTargetMipmap($))}m.setRenderTarget(se),m.setClearColor(Y,j),be!==void 0&&(y.viewport=be),m.toneMapping=fe}function rn(l,E,w){const y=E.isScene===!0?E.overrideMaterial:null;for(let M=0,$=l.length;M<$;M++){const te=l[M],se=te.object,fe=te.geometry,be=te.group;let Ae=te.material;Ae.allowOverride===!0&&y!==null&&(Ae=y),se.layers.test(w.layers)&&ii(se,E,w,fe,Ae,be)}}function ii(l,E,w,y,M,$){l.onBeforeRender(m,E,w,y,M,$),l.modelViewMatrix.multiplyMatrices(w.matrixWorldInverse,l.matrixWorld),l.normalMatrix.getNormalMatrix(l.modelViewMatrix),M.onBeforeRender(m,E,w,y,l,$),M.transparent===!0&&M.side===At&&M.forceSinglePass===!1?(M.side=vt,M.needsUpdate=!0,m.renderBufferDirect(w,E,y,M,l,$),M.side=en,M.needsUpdate=!0,m.renderBufferDirect(w,E,y,M,l,$),M.side=At):m.renderBufferDirect(w,E,y,M,l,$),l.onAfterRender(m,E,w,y,M,$)}function on(l,E,w){E.isScene!==!0&&(E=tt);const y=pe.get(l),M=a.state.lights,$=a.state.shadowsArray,te=M.state.version,se=ue.getParameters(l,M.state,$,E,w),fe=ue.getProgramCacheKey(se);let be=y.programs;y.environment=l.isMeshStandardMaterial?E.environment:null,y.fog=E.fog,y.envMap=(l.isMeshStandardMaterial?C:o).get(l.envMap||y.environment),y.envMapRotation=y.environment!==null&&l.envMap===null?E.environmentRotation:l.envMapRotation,be===void 0&&(l.addEventListener("dispose",Ce),be=new Map,y.programs=be);let Ae=be.get(fe);if(Ae!==void 0){if(y.currentProgram===Ae&&y.lightsStateVersion===te)return ri(l,se),Ae}else se.uniforms=ue.getUniforms(l),l.onBeforeCompile(se,m),Ae=ue.acquireProgram(se,fe),be.set(fe,Ae),y.uniforms=se.uniforms;const me=y.uniforms;return(!l.isShaderMaterial&&!l.isRawShaderMaterial||l.clipping===!0)&&(me.clippingPlanes=Z.uniform),ri(l,se),y.needsLights=Ga(l),y.lightsStateVersion=te,y.needsLights&&(me.ambientLightColor.value=M.state.ambient,me.lightProbe.value=M.state.probe,me.directionalLights.value=M.state.directional,me.directionalLightShadows.value=M.state.directionalShadow,me.spotLights.value=M.state.spot,me.spotLightShadows.value=M.state.spotShadow,me.rectAreaLights.value=M.state.rectArea,me.ltc_1.value=M.state.rectAreaLTC1,me.ltc_2.value=M.state.rectAreaLTC2,me.pointLights.value=M.state.point,me.pointLightShadows.value=M.state.pointShadow,me.hemisphereLights.value=M.state.hemi,me.directionalShadowMap.value=M.state.directionalShadowMap,me.directionalShadowMatrix.value=M.state.directionalShadowMatrix,me.spotShadowMap.value=M.state.spotShadowMap,me.spotLightMatrix.value=M.state.spotLightMatrix,me.spotLightMap.value=M.state.spotLightMap,me.pointShadowMap.value=M.state.pointShadowMap,me.pointShadowMatrix.value=M.state.pointShadowMatrix),y.currentProgram=Ae,y.uniformsList=null,Ae}function ai(l){if(l.uniformsList===null){const E=l.currentProgram.getUniforms();l.uniformsList=mn.seqWithValue(E.seq,l.uniforms)}return l.uniformsList}function ri(l,E){const w=pe.get(l);w.outputColorSpace=E.outputColorSpace,w.batching=E.batching,w.batchingColor=E.batchingColor,w.instancing=E.instancing,w.instancingColor=E.instancingColor,w.instancingMorph=E.instancingMorph,w.skinning=E.skinning,w.morphTargets=E.morphTargets,w.morphNormals=E.morphNormals,w.morphColors=E.morphColors,w.morphTargetsCount=E.morphTargetsCount,w.numClippingPlanes=E.numClippingPlanes,w.numIntersection=E.numClipIntersection,w.vertexAlphas=E.vertexAlphas,w.vertexTangents=E.vertexTangents,w.toneMapping=E.toneMapping}function Ba(l,E,w,y,M){E.isScene!==!0&&(E=tt),u.resetTextureUnits();const $=E.fog,te=y.isMeshStandardMaterial?E.environment:null,se=H===null?m.outputColorSpace:H.isXRRenderTarget===!0?H.texture.colorSpace:Mn,fe=(y.isMeshStandardMaterial?C:o).get(y.envMap||te),be=y.vertexColors===!0&&!!w.attributes.color&&w.attributes.color.itemSize===4,Ae=!!w.attributes.tangent&&(!!y.normalMap||y.anisotropy>0),me=!!w.morphAttributes.position,Oe=!!w.morphAttributes.normal,Ve=!!w.morphAttributes.color;let nt=Ct;y.toneMapped&&(H===null||H.isXRRenderTarget===!0)&&(nt=m.toneMapping);const et=w.morphAttributes.position||w.morphAttributes.normal||w.morphAttributes.color,Fe=et!==void 0?et.length:0,ge=pe.get(y),st=a.state.lights;if(Q===!0&&(de===!0||l!==f)){const ct=l===f&&y.id===p;Z.setState(y,l,ct)}let ke=!1;y.version===ge.__version?(ge.needsLights&&ge.lightsStateVersion!==st.state.version||ge.outputColorSpace!==se||M.isBatchedMesh&&ge.batching===!1||!M.isBatchedMesh&&ge.batching===!0||M.isBatchedMesh&&ge.batchingColor===!0&&M.colorTexture===null||M.isBatchedMesh&&ge.batchingColor===!1&&M.colorTexture!==null||M.isInstancedMesh&&ge.instancing===!1||!M.isInstancedMesh&&ge.instancing===!0||M.isSkinnedMesh&&ge.skinning===!1||!M.isSkinnedMesh&&ge.skinning===!0||M.isInstancedMesh&&ge.instancingColor===!0&&M.instanceColor===null||M.isInstancedMesh&&ge.instancingColor===!1&&M.instanceColor!==null||M.isInstancedMesh&&ge.instancingMorph===!0&&M.morphTexture===null||M.isInstancedMesh&&ge.instancingMorph===!1&&M.morphTexture!==null||ge.envMap!==fe||y.fog===!0&&ge.fog!==$||ge.numClippingPlanes!==void 0&&(ge.numClippingPlanes!==Z.numPlanes||ge.numIntersection!==Z.numIntersection)||ge.vertexAlphas!==be||ge.vertexTangents!==Ae||ge.morphTargets!==me||ge.morphNormals!==Oe||ge.morphColors!==Ve||ge.toneMapping!==nt||ge.morphTargetsCount!==Fe)&&(ke=!0):(ke=!0,ge.__version=y.version);let St=ge.currentProgram;ke===!0&&(St=on(y,E,M));let Bt=!1,ht=!1,Zt=!1;const Ze=St.getUniforms(),mt=ge.uniforms;if(_e.useProgram(St.program)&&(Bt=!0,ht=!0,Zt=!0),y.id!==p&&(p=y.id,ht=!0),Bt||f!==l){_e.buffers.depth.getReversed()?(ne.copy(l.projectionMatrix),Ka(ne),qa(ne),Ze.setValue(_,"projectionMatrix",ne)):Ze.setValue(_,"projectionMatrix",l.projectionMatrix),Ze.setValue(_,"viewMatrix",l.matrixWorldInverse);const ft=Ze.map.cameraPosition;ft!==void 0&&ft.setValue(_,He.setFromMatrixPosition(l.matrixWorld)),ye.logarithmicDepthBuffer&&Ze.setValue(_,"logDepthBufFC",2/(Math.log(l.far+1)/Math.LN2)),(y.isMeshPhongMaterial||y.isMeshToonMaterial||y.isMeshLambertMaterial||y.isMeshBasicMaterial||y.isMeshStandardMaterial||y.isShaderMaterial)&&Ze.setValue(_,"isOrthographic",l.isOrthographicCamera===!0),f!==l&&(f=l,ht=!0,Zt=!0)}if(M.isSkinnedMesh){Ze.setOptional(_,M,"bindMatrix"),Ze.setOptional(_,M,"bindMatrixInverse");const ct=M.skeleton;ct&&(ct.boneTexture===null&&ct.computeBoneTexture(),Ze.setValue(_,"boneTexture",ct.boneTexture,u))}M.isBatchedMesh&&(Ze.setOptional(_,M,"batchingTexture"),Ze.setValue(_,"batchingTexture",M._matricesTexture,u),Ze.setOptional(_,M,"batchingIdTexture"),Ze.setValue(_,"batchingIdTexture",M._indirectTexture,u),Ze.setOptional(_,M,"batchingColorTexture"),M._colorsTexture!==null&&Ze.setValue(_,"batchingColorTexture",M._colorsTexture,u));const gt=w.morphAttributes;if((gt.position!==void 0||gt.normal!==void 0||gt.color!==void 0)&&Re.update(M,w,St),(ht||ge.receiveShadow!==M.receiveShadow)&&(ge.receiveShadow=M.receiveShadow,Ze.setValue(_,"receiveShadow",M.receiveShadow)),y.isMeshGouraudMaterial&&y.envMap!==null&&(mt.envMap.value=fe,mt.flipEnvMap.value=fe.isCubeTexture&&fe.isRenderTargetTexture===!1?-1:1),y.isMeshStandardMaterial&&y.envMap===null&&E.environment!==null&&(mt.envMapIntensity.value=E.environmentIntensity),ht&&(Ze.setValue(_,"toneMappingExposure",m.toneMappingExposure),ge.needsLights&&Ha(mt,Zt),$&&y.fog===!0&&ie.refreshFogUniforms(mt,$),ie.refreshMaterialUniforms(mt,y,F,J,a.state.transmissionRenderTarget[l.id]),mn.upload(_,ai(ge),mt,u)),y.isShaderMaterial&&y.uniformsNeedUpdate===!0&&(mn.upload(_,ai(ge),mt,u),y.uniformsNeedUpdate=!1),y.isSpriteMaterial&&Ze.setValue(_,"center",M.center),Ze.setValue(_,"modelViewMatrix",M.modelViewMatrix),Ze.setValue(_,"normalMatrix",M.normalMatrix),Ze.setValue(_,"modelMatrix",M.matrixWorld),y.isShaderMaterial||y.isRawShaderMaterial){const ct=y.uniformsGroups;for(let ft=0,Rn=ct.length;ft<Rn;ft++){const Dt=ct[ft];g.update(Dt,St),g.bind(Dt,St)}}return St}function Ha(l,E){l.ambientLightColor.needsUpdate=E,l.lightProbe.needsUpdate=E,l.directionalLights.needsUpdate=E,l.directionalLightShadows.needsUpdate=E,l.pointLights.needsUpdate=E,l.pointLightShadows.needsUpdate=E,l.spotLights.needsUpdate=E,l.spotLightShadows.needsUpdate=E,l.rectAreaLights.needsUpdate=E,l.hemisphereLights.needsUpdate=E}function Ga(l){return l.isMeshLambertMaterial||l.isMeshToonMaterial||l.isMeshPhongMaterial||l.isMeshStandardMaterial||l.isShadowMaterial||l.isShaderMaterial&&l.lights===!0}this.getActiveCubeFace=function(){return P},this.getActiveMipmapLevel=function(){return I},this.getRenderTarget=function(){return H},this.setRenderTargetTextures=function(l,E,w){const y=pe.get(l);y.__autoAllocateDepthBuffer=l.resolveDepthBuffer===!1,y.__autoAllocateDepthBuffer===!1&&(y.__useRenderToTexture=!1),pe.get(l.texture).__webglTexture=E,pe.get(l.depthTexture).__webglTexture=y.__autoAllocateDepthBuffer?void 0:w,y.__hasExternalTextures=!0},this.setRenderTargetFramebuffer=function(l,E){const w=pe.get(l);w.__webglFramebuffer=E,w.__useDefaultFramebuffer=E===void 0};const Va=_.createFramebuffer();this.setRenderTarget=function(l,E=0,w=0){H=l,P=E,I=w;let y=!0,M=null,$=!1,te=!1;if(l){const fe=pe.get(l);if(fe.__useDefaultFramebuffer!==void 0)_e.bindFramebuffer(_.FRAMEBUFFER,null),y=!1;else if(fe.__webglFramebuffer===void 0)u.setupRenderTarget(l);else if(fe.__hasExternalTextures)u.rebindTextures(l,pe.get(l.texture).__webglTexture,pe.get(l.depthTexture).__webglTexture);else if(l.depthBuffer){const me=l.depthTexture;if(fe.__boundDepthTexture!==me){if(me!==null&&pe.has(me)&&(l.width!==me.image.width||l.height!==me.image.height))throw new Error("WebGLRenderTarget: Attached DepthTexture is initialized to the incorrect size.");u.setupDepthRenderbuffer(l)}}const be=l.texture;(be.isData3DTexture||be.isDataArrayTexture||be.isCompressedArrayTexture)&&(te=!0);const Ae=pe.get(l).__webglFramebuffer;l.isWebGLCubeRenderTarget?(Array.isArray(Ae[E])?M=Ae[E][w]:M=Ae[E],$=!0):l.samples>0&&u.useMultisampledRTT(l)===!1?M=pe.get(l).__webglMultisampledFramebuffer:Array.isArray(Ae)?M=Ae[w]:M=Ae,R.copy(l.viewport),K.copy(l.scissor),V=l.scissorTest}else R.copy(Le).multiplyScalar(F).floor(),K.copy(Ge).multiplyScalar(F).floor(),V=Qe;if(w!==0&&(M=Va),_e.bindFramebuffer(_.FRAMEBUFFER,M)&&y&&_e.drawBuffers(l,M),_e.viewport(R),_e.scissor(K),_e.setScissorTest(V),$){const fe=pe.get(l.texture);_.framebufferTexture2D(_.FRAMEBUFFER,_.COLOR_ATTACHMENT0,_.TEXTURE_CUBE_MAP_POSITIVE_X+E,fe.__webglTexture,w)}else if(te){const fe=pe.get(l.texture),be=E;_.framebufferTextureLayer(_.FRAMEBUFFER,_.COLOR_ATTACHMENT0,fe.__webglTexture,w,be)}else if(l!==null&&w!==0){const fe=pe.get(l.texture);_.framebufferTexture2D(_.FRAMEBUFFER,_.COLOR_ATTACHMENT0,_.TEXTURE_2D,fe.__webglTexture,w)}p=-1},this.readRenderTargetPixels=function(l,E,w,y,M,$,te){if(!(l&&l.isWebGLRenderTarget)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");return}let se=pe.get(l).__webglFramebuffer;if(l.isWebGLCubeRenderTarget&&te!==void 0&&(se=se[te]),se){_e.bindFramebuffer(_.FRAMEBUFFER,se);try{const fe=l.texture,be=fe.format,Ae=fe.type;if(!ye.textureFormatReadable(be)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.");return}if(!ye.textureTypeReadable(Ae)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.");return}E>=0&&E<=l.width-y&&w>=0&&w<=l.height-M&&_.readPixels(E,w,y,M,Pe.convert(be),Pe.convert(Ae),$)}finally{const fe=H!==null?pe.get(H).__webglFramebuffer:null;_e.bindFramebuffer(_.FRAMEBUFFER,fe)}}},this.readRenderTargetPixelsAsync=async function(l,E,w,y,M,$,te){if(!(l&&l.isWebGLRenderTarget))throw new Error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");let se=pe.get(l).__webglFramebuffer;if(l.isWebGLCubeRenderTarget&&te!==void 0&&(se=se[te]),se)if(E>=0&&E<=l.width-y&&w>=0&&w<=l.height-M){_e.bindFramebuffer(_.FRAMEBUFFER,se);const fe=l.texture,be=fe.format,Ae=fe.type;if(!ye.textureFormatReadable(be))throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.");if(!ye.textureTypeReadable(Ae))throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.");const me=_.createBuffer();_.bindBuffer(_.PIXEL_PACK_BUFFER,me),_.bufferData(_.PIXEL_PACK_BUFFER,$.byteLength,_.STREAM_READ),_.readPixels(E,w,y,M,Pe.convert(be),Pe.convert(Ae),0);const Oe=H!==null?pe.get(H).__webglFramebuffer:null;_e.bindFramebuffer(_.FRAMEBUFFER,Oe);const Ve=_.fenceSync(_.SYNC_GPU_COMMANDS_COMPLETE,0);return _.flush(),await Za(_,Ve,4),_.bindBuffer(_.PIXEL_PACK_BUFFER,me),_.getBufferSubData(_.PIXEL_PACK_BUFFER,0,$),_.deleteBuffer(me),_.deleteSync(Ve),$}else throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.")},this.copyFramebufferToTexture=function(l,E=null,w=0){const y=Math.pow(2,-w),M=Math.floor(l.image.width*y),$=Math.floor(l.image.height*y),te=E!==null?E.x:0,se=E!==null?E.y:0;u.setTexture2D(l,0),_.copyTexSubImage2D(_.TEXTURE_2D,w,0,0,te,se,M,$),_e.unbindTexture()};const ka=_.createFramebuffer(),za=_.createFramebuffer();this.copyTextureToTexture=function(l,E,w=null,y=null,M=0,$=null){$===null&&(M!==0?(un("WebGLRenderer: copyTextureToTexture function signature has changed to support src and dst mipmap levels."),$=M,M=0):$=0);let te,se,fe,be,Ae,me,Oe,Ve,nt;const et=l.isCompressedTexture?l.mipmaps[$]:l.image;if(w!==null)te=w.max.x-w.min.x,se=w.max.y-w.min.y,fe=w.isBox3?w.max.z-w.min.z:1,be=w.min.x,Ae=w.min.y,me=w.isBox3?w.min.z:0;else{const gt=Math.pow(2,-M);te=Math.floor(et.width*gt),se=Math.floor(et.height*gt),l.isDataArrayTexture?fe=et.depth:l.isData3DTexture?fe=Math.floor(et.depth*gt):fe=1,be=0,Ae=0,me=0}y!==null?(Oe=y.x,Ve=y.y,nt=y.z):(Oe=0,Ve=0,nt=0);const Fe=Pe.convert(E.format),ge=Pe.convert(E.type);let st;E.isData3DTexture?(u.setTexture3D(E,0),st=_.TEXTURE_3D):E.isDataArrayTexture||E.isCompressedArrayTexture?(u.setTexture2DArray(E,0),st=_.TEXTURE_2D_ARRAY):(u.setTexture2D(E,0),st=_.TEXTURE_2D),_.pixelStorei(_.UNPACK_FLIP_Y_WEBGL,E.flipY),_.pixelStorei(_.UNPACK_PREMULTIPLY_ALPHA_WEBGL,E.premultiplyAlpha),_.pixelStorei(_.UNPACK_ALIGNMENT,E.unpackAlignment);const ke=_.getParameter(_.UNPACK_ROW_LENGTH),St=_.getParameter(_.UNPACK_IMAGE_HEIGHT),Bt=_.getParameter(_.UNPACK_SKIP_PIXELS),ht=_.getParameter(_.UNPACK_SKIP_ROWS),Zt=_.getParameter(_.UNPACK_SKIP_IMAGES);_.pixelStorei(_.UNPACK_ROW_LENGTH,et.width),_.pixelStorei(_.UNPACK_IMAGE_HEIGHT,et.height),_.pixelStorei(_.UNPACK_SKIP_PIXELS,be),_.pixelStorei(_.UNPACK_SKIP_ROWS,Ae),_.pixelStorei(_.UNPACK_SKIP_IMAGES,me);const Ze=l.isDataArrayTexture||l.isData3DTexture,mt=E.isDataArrayTexture||E.isData3DTexture;if(l.isDepthTexture){const gt=pe.get(l),ct=pe.get(E),ft=pe.get(gt.__renderTarget),Rn=pe.get(ct.__renderTarget);_e.bindFramebuffer(_.READ_FRAMEBUFFER,ft.__webglFramebuffer),_e.bindFramebuffer(_.DRAW_FRAMEBUFFER,Rn.__webglFramebuffer);for(let Dt=0;Dt<fe;Dt++)Ze&&(_.framebufferTextureLayer(_.READ_FRAMEBUFFER,_.COLOR_ATTACHMENT0,pe.get(l).__webglTexture,M,me+Dt),_.framebufferTextureLayer(_.DRAW_FRAMEBUFFER,_.COLOR_ATTACHMENT0,pe.get(E).__webglTexture,$,nt+Dt)),_.blitFramebuffer(be,Ae,te,se,Oe,Ve,te,se,_.DEPTH_BUFFER_BIT,_.NEAREST);_e.bindFramebuffer(_.READ_FRAMEBUFFER,null),_e.bindFramebuffer(_.DRAW_FRAMEBUFFER,null)}else if(M!==0||l.isRenderTargetTexture||pe.has(l)){const gt=pe.get(l),ct=pe.get(E);_e.bindFramebuffer(_.READ_FRAMEBUFFER,ka),_e.bindFramebuffer(_.DRAW_FRAMEBUFFER,za);for(let ft=0;ft<fe;ft++)Ze?_.framebufferTextureLayer(_.READ_FRAMEBUFFER,_.COLOR_ATTACHMENT0,gt.__webglTexture,M,me+ft):_.framebufferTexture2D(_.READ_FRAMEBUFFER,_.COLOR_ATTACHMENT0,_.TEXTURE_2D,gt.__webglTexture,M),mt?_.framebufferTextureLayer(_.DRAW_FRAMEBUFFER,_.COLOR_ATTACHMENT0,ct.__webglTexture,$,nt+ft):_.framebufferTexture2D(_.DRAW_FRAMEBUFFER,_.COLOR_ATTACHMENT0,_.TEXTURE_2D,ct.__webglTexture,$),M!==0?_.blitFramebuffer(be,Ae,te,se,Oe,Ve,te,se,_.COLOR_BUFFER_BIT,_.NEAREST):mt?_.copyTexSubImage3D(st,$,Oe,Ve,nt+ft,be,Ae,te,se):_.copyTexSubImage2D(st,$,Oe,Ve,be,Ae,te,se);_e.bindFramebuffer(_.READ_FRAMEBUFFER,null),_e.bindFramebuffer(_.DRAW_FRAMEBUFFER,null)}else mt?l.isDataTexture||l.isData3DTexture?_.texSubImage3D(st,$,Oe,Ve,nt,te,se,fe,Fe,ge,et.data):E.isCompressedArrayTexture?_.compressedTexSubImage3D(st,$,Oe,Ve,nt,te,se,fe,Fe,et.data):_.texSubImage3D(st,$,Oe,Ve,nt,te,se,fe,Fe,ge,et):l.isDataTexture?_.texSubImage2D(_.TEXTURE_2D,$,Oe,Ve,te,se,Fe,ge,et.data):l.isCompressedTexture?_.compressedTexSubImage2D(_.TEXTURE_2D,$,Oe,Ve,et.width,et.height,Fe,et.data):_.texSubImage2D(_.TEXTURE_2D,$,Oe,Ve,te,se,Fe,ge,et);_.pixelStorei(_.UNPACK_ROW_LENGTH,ke),_.pixelStorei(_.UNPACK_IMAGE_HEIGHT,St),_.pixelStorei(_.UNPACK_SKIP_PIXELS,Bt),_.pixelStorei(_.UNPACK_SKIP_ROWS,ht),_.pixelStorei(_.UNPACK_SKIP_IMAGES,Zt),$===0&&E.generateMipmaps&&_.generateMipmap(st),_e.unbindTexture()},this.copyTextureToTexture3D=function(l,E,w=null,y=null,M=0){return un('WebGLRenderer: copyTextureToTexture3D function has been deprecated. Use "copyTextureToTexture" instead.'),this.copyTextureToTexture(l,E,w,y,M)},this.initRenderTarget=function(l){pe.get(l).__webglFramebuffer===void 0&&u.setupRenderTarget(l)},this.initTexture=function(l){l.isCubeTexture?u.setTextureCube(l,0):l.isData3DTexture?u.setTexture3D(l,0):l.isDataArrayTexture||l.isCompressedArrayTexture?u.setTexture2DArray(l,0):u.setTexture2D(l,0),_e.unbindTexture()},this.resetState=function(){P=0,I=0,H=null,_e.reset(),Xe.reset()},typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}get coordinateSystem(){return $a}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(n){this._outputColorSpace=n;const t=this.getContext();t.drawingBufferColorSpace=it._getDrawingBufferColorSpace(n),t.unpackColorSpace=it._getUnpackColorSpace()}}const da={type:"change"},Qn={type:"start"},Fa={type:"end"},dn=new mo,ua=new ma,ed=Math.cos(70*go.DEG2RAD),at=new Ue,dt=2*Math.PI,We={NONE:-1,ROTATE:0,DOLLY:1,PAN:2,TOUCH_ROTATE:3,TOUCH_PAN:4,TOUCH_DOLLY_PAN:5,TOUCH_DOLLY_ROTATE:6},Hn=1e-6;class _d extends _o{constructor(n,t=null){super(n,t),this.state=We.NONE,this.target=new Ue,this.cursor=new Ue,this.minDistance=0,this.maxDistance=1/0,this.minZoom=0,this.maxZoom=1/0,this.minTargetRadius=0,this.maxTargetRadius=1/0,this.minPolarAngle=0,this.maxPolarAngle=Math.PI,this.minAzimuthAngle=-1/0,this.maxAzimuthAngle=1/0,this.enableDamping=!1,this.dampingFactor=.05,this.enableZoom=!0,this.zoomSpeed=1,this.enableRotate=!0,this.rotateSpeed=1,this.keyRotateSpeed=1,this.enablePan=!0,this.panSpeed=1,this.screenSpacePanning=!0,this.keyPanSpeed=7,this.zoomToCursor=!1,this.autoRotate=!1,this.autoRotateSpeed=2,this.keys={LEFT:"ArrowLeft",UP:"ArrowUp",RIGHT:"ArrowRight",BOTTOM:"ArrowDown"},this.mouseButtons={LEFT:Wt.ROTATE,MIDDLE:Wt.DOLLY,RIGHT:Wt.PAN},this.touches={ONE:kt.ROTATE,TWO:kt.DOLLY_PAN},this.target0=this.target.clone(),this.position0=this.object.position.clone(),this.zoom0=this.object.zoom,this._domElementKeyEvents=null,this._lastPosition=new Ue,this._lastQuaternion=new Hi,this._lastTargetPosition=new Ue,this._quat=new Hi().setFromUnitVectors(n.up,new Ue(0,1,0)),this._quatInverse=this._quat.clone().invert(),this._spherical=new Gi,this._sphericalDelta=new Gi,this._scale=1,this._panOffset=new Ue,this._rotateStart=new qe,this._rotateEnd=new qe,this._rotateDelta=new qe,this._panStart=new qe,this._panEnd=new qe,this._panDelta=new qe,this._dollyStart=new qe,this._dollyEnd=new qe,this._dollyDelta=new qe,this._dollyDirection=new Ue,this._mouse=new qe,this._performCursorZoom=!1,this._pointers=[],this._pointerPositions={},this._controlActive=!1,this._onPointerMove=nd.bind(this),this._onPointerDown=td.bind(this),this._onPointerUp=id.bind(this),this._onContextMenu=fd.bind(this),this._onMouseWheel=od.bind(this),this._onKeyDown=sd.bind(this),this._onTouchStart=ld.bind(this),this._onTouchMove=cd.bind(this),this._onMouseDown=ad.bind(this),this._onMouseMove=rd.bind(this),this._interceptControlDown=dd.bind(this),this._interceptControlUp=ud.bind(this),this.domElement!==null&&this.connect(this.domElement),this.update()}connect(n){super.connect(n),this.domElement.addEventListener("pointerdown",this._onPointerDown),this.domElement.addEventListener("pointercancel",this._onPointerUp),this.domElement.addEventListener("contextmenu",this._onContextMenu),this.domElement.addEventListener("wheel",this._onMouseWheel,{passive:!1}),this.domElement.getRootNode().addEventListener("keydown",this._interceptControlDown,{passive:!0,capture:!0}),this.domElement.style.touchAction="none"}disconnect(){this.domElement.removeEventListener("pointerdown",this._onPointerDown),this.domElement.removeEventListener("pointermove",this._onPointerMove),this.domElement.removeEventListener("pointerup",this._onPointerUp),this.domElement.removeEventListener("pointercancel",this._onPointerUp),this.domElement.removeEventListener("wheel",this._onMouseWheel),this.domElement.removeEventListener("contextmenu",this._onContextMenu),this.stopListenToKeyEvents(),this.domElement.getRootNode().removeEventListener("keydown",this._interceptControlDown,{capture:!0}),this.domElement.style.touchAction="auto"}dispose(){this.disconnect()}getPolarAngle(){return this._spherical.phi}getAzimuthalAngle(){return this._spherical.theta}getDistance(){return this.object.position.distanceTo(this.target)}listenToKeyEvents(n){n.addEventListener("keydown",this._onKeyDown),this._domElementKeyEvents=n}stopListenToKeyEvents(){this._domElementKeyEvents!==null&&(this._domElementKeyEvents.removeEventListener("keydown",this._onKeyDown),this._domElementKeyEvents=null)}saveState(){this.target0.copy(this.target),this.position0.copy(this.object.position),this.zoom0=this.object.zoom}reset(){this.target.copy(this.target0),this.object.position.copy(this.position0),this.object.zoom=this.zoom0,this.object.updateProjectionMatrix(),this.dispatchEvent(da),this.update(),this.state=We.NONE}update(n=null){const t=this.object.position;at.copy(t).sub(this.target),at.applyQuaternion(this._quat),this._spherical.setFromVector3(at),this.autoRotate&&this.state===We.NONE&&this._rotateLeft(this._getAutoRotationAngle(n)),this.enableDamping?(this._spherical.theta+=this._sphericalDelta.theta*this.dampingFactor,this._spherical.phi+=this._sphericalDelta.phi*this.dampingFactor):(this._spherical.theta+=this._sphericalDelta.theta,this._spherical.phi+=this._sphericalDelta.phi);let i=this.minAzimuthAngle,s=this.maxAzimuthAngle;isFinite(i)&&isFinite(s)&&(i<-Math.PI?i+=dt:i>Math.PI&&(i-=dt),s<-Math.PI?s+=dt:s>Math.PI&&(s-=dt),i<=s?this._spherical.theta=Math.max(i,Math.min(s,this._spherical.theta)):this._spherical.theta=this._spherical.theta>(i+s)/2?Math.max(i,this._spherical.theta):Math.min(s,this._spherical.theta)),this._spherical.phi=Math.max(this.minPolarAngle,Math.min(this.maxPolarAngle,this._spherical.phi)),this._spherical.makeSafe(),this.enableDamping===!0?this.target.addScaledVector(this._panOffset,this.dampingFactor):this.target.add(this._panOffset),this.target.sub(this.cursor),this.target.clampLength(this.minTargetRadius,this.maxTargetRadius),this.target.add(this.cursor);let r=!1;if(this.zoomToCursor&&this._performCursorZoom||this.object.isOrthographicCamera)this._spherical.radius=this._clampDistance(this._spherical.radius);else{const h=this._spherical.radius;this._spherical.radius=this._clampDistance(this._spherical.radius*this._scale),r=h!=this._spherical.radius}if(at.setFromSpherical(this._spherical),at.applyQuaternion(this._quatInverse),t.copy(this.target).add(at),this.object.lookAt(this.target),this.enableDamping===!0?(this._sphericalDelta.theta*=1-this.dampingFactor,this._sphericalDelta.phi*=1-this.dampingFactor,this._panOffset.multiplyScalar(1-this.dampingFactor)):(this._sphericalDelta.set(0,0,0),this._panOffset.set(0,0,0)),this.zoomToCursor&&this._performCursorZoom){let h=null;if(this.object.isPerspectiveCamera){const d=at.length();h=this._clampDistance(d*this._scale);const b=d-h;this.object.position.addScaledVector(this._dollyDirection,b),this.object.updateMatrixWorld(),r=!!b}else if(this.object.isOrthographicCamera){const d=new Ue(this._mouse.x,this._mouse.y,0);d.unproject(this.object);const b=this.object.zoom;this.object.zoom=Math.max(this.minZoom,Math.min(this.maxZoom,this.object.zoom/this._scale)),this.object.updateProjectionMatrix(),r=b!==this.object.zoom;const S=new Ue(this._mouse.x,this._mouse.y,0);S.unproject(this.object),this.object.position.sub(S).add(d),this.object.updateMatrixWorld(),h=at.length()}else console.warn("WARNING: OrbitControls.js encountered an unknown camera type - zoom to cursor disabled."),this.zoomToCursor=!1;h!==null&&(this.screenSpacePanning?this.target.set(0,0,-1).transformDirection(this.object.matrix).multiplyScalar(h).add(this.object.position):(dn.origin.copy(this.object.position),dn.direction.set(0,0,-1).transformDirection(this.object.matrix),Math.abs(this.object.up.dot(dn.direction))<ed?this.object.lookAt(this.target):(ua.setFromNormalAndCoplanarPoint(this.object.up,this.target),dn.intersectPlane(ua,this.target))))}else if(this.object.isOrthographicCamera){const h=this.object.zoom;this.object.zoom=Math.max(this.minZoom,Math.min(this.maxZoom,this.object.zoom/this._scale)),h!==this.object.zoom&&(this.object.updateProjectionMatrix(),r=!0)}return this._scale=1,this._performCursorZoom=!1,r||this._lastPosition.distanceToSquared(this.object.position)>Hn||8*(1-this._lastQuaternion.dot(this.object.quaternion))>Hn||this._lastTargetPosition.distanceToSquared(this.target)>Hn?(this.dispatchEvent(da),this._lastPosition.copy(this.object.position),this._lastQuaternion.copy(this.object.quaternion),this._lastTargetPosition.copy(this.target),!0):!1}_getAutoRotationAngle(n){return n!==null?dt/60*this.autoRotateSpeed*n:dt/60/60*this.autoRotateSpeed}_getZoomScale(n){const t=Math.abs(n*.01);return Math.pow(.95,this.zoomSpeed*t)}_rotateLeft(n){this._sphericalDelta.theta-=n}_rotateUp(n){this._sphericalDelta.phi-=n}_panLeft(n,t){at.setFromMatrixColumn(t,0),at.multiplyScalar(-n),this._panOffset.add(at)}_panUp(n,t){this.screenSpacePanning===!0?at.setFromMatrixColumn(t,1):(at.setFromMatrixColumn(t,0),at.crossVectors(this.object.up,at)),at.multiplyScalar(n),this._panOffset.add(at)}_pan(n,t){const i=this.domElement;if(this.object.isPerspectiveCamera){const s=this.object.position;at.copy(s).sub(this.target);let r=at.length();r*=Math.tan(this.object.fov/2*Math.PI/180),this._panLeft(2*n*r/i.clientHeight,this.object.matrix),this._panUp(2*t*r/i.clientHeight,this.object.matrix)}else this.object.isOrthographicCamera?(this._panLeft(n*(this.object.right-this.object.left)/this.object.zoom/i.clientWidth,this.object.matrix),this._panUp(t*(this.object.top-this.object.bottom)/this.object.zoom/i.clientHeight,this.object.matrix)):(console.warn("WARNING: OrbitControls.js encountered an unknown camera type - pan disabled."),this.enablePan=!1)}_dollyOut(n){this.object.isPerspectiveCamera||this.object.isOrthographicCamera?this._scale/=n:(console.warn("WARNING: OrbitControls.js encountered an unknown camera type - dolly/zoom disabled."),this.enableZoom=!1)}_dollyIn(n){this.object.isPerspectiveCamera||this.object.isOrthographicCamera?this._scale*=n:(console.warn("WARNING: OrbitControls.js encountered an unknown camera type - dolly/zoom disabled."),this.enableZoom=!1)}_updateZoomParameters(n,t){if(!this.zoomToCursor)return;this._performCursorZoom=!0;const i=this.domElement.getBoundingClientRect(),s=n-i.left,r=t-i.top,h=i.width,d=i.height;this._mouse.x=s/h*2-1,this._mouse.y=-(r/d)*2+1,this._dollyDirection.set(this._mouse.x,this._mouse.y,1).unproject(this.object).sub(this.object.position).normalize()}_clampDistance(n){return Math.max(this.minDistance,Math.min(this.maxDistance,n))}_handleMouseDownRotate(n){this._rotateStart.set(n.clientX,n.clientY)}_handleMouseDownDolly(n){this._updateZoomParameters(n.clientX,n.clientX),this._dollyStart.set(n.clientX,n.clientY)}_handleMouseDownPan(n){this._panStart.set(n.clientX,n.clientY)}_handleMouseMoveRotate(n){this._rotateEnd.set(n.clientX,n.clientY),this._rotateDelta.subVectors(this._rotateEnd,this._rotateStart).multiplyScalar(this.rotateSpeed);const t=this.domElement;this._rotateLeft(dt*this._rotateDelta.x/t.clientHeight),this._rotateUp(dt*this._rotateDelta.y/t.clientHeight),this._rotateStart.copy(this._rotateEnd),this.update()}_handleMouseMoveDolly(n){this._dollyEnd.set(n.clientX,n.clientY),this._dollyDelta.subVectors(this._dollyEnd,this._dollyStart),this._dollyDelta.y>0?this._dollyOut(this._getZoomScale(this._dollyDelta.y)):this._dollyDelta.y<0&&this._dollyIn(this._getZoomScale(this._dollyDelta.y)),this._dollyStart.copy(this._dollyEnd),this.update()}_handleMouseMovePan(n){this._panEnd.set(n.clientX,n.clientY),this._panDelta.subVectors(this._panEnd,this._panStart).multiplyScalar(this.panSpeed),this._pan(this._panDelta.x,this._panDelta.y),this._panStart.copy(this._panEnd),this.update()}_handleMouseWheel(n){this._updateZoomParameters(n.clientX,n.clientY),n.deltaY<0?this._dollyIn(this._getZoomScale(n.deltaY)):n.deltaY>0&&this._dollyOut(this._getZoomScale(n.deltaY)),this.update()}_handleKeyDown(n){let t=!1;switch(n.code){case this.keys.UP:n.ctrlKey||n.metaKey||n.shiftKey?this.enableRotate&&this._rotateUp(dt*this.keyRotateSpeed/this.domElement.clientHeight):this.enablePan&&this._pan(0,this.keyPanSpeed),t=!0;break;case this.keys.BOTTOM:n.ctrlKey||n.metaKey||n.shiftKey?this.enableRotate&&this._rotateUp(-dt*this.keyRotateSpeed/this.domElement.clientHeight):this.enablePan&&this._pan(0,-this.keyPanSpeed),t=!0;break;case this.keys.LEFT:n.ctrlKey||n.metaKey||n.shiftKey?this.enableRotate&&this._rotateLeft(dt*this.keyRotateSpeed/this.domElement.clientHeight):this.enablePan&&this._pan(this.keyPanSpeed,0),t=!0;break;case this.keys.RIGHT:n.ctrlKey||n.metaKey||n.shiftKey?this.enableRotate&&this._rotateLeft(-dt*this.keyRotateSpeed/this.domElement.clientHeight):this.enablePan&&this._pan(-this.keyPanSpeed,0),t=!0;break}t&&(n.preventDefault(),this.update())}_handleTouchStartRotate(n){if(this._pointers.length===1)this._rotateStart.set(n.pageX,n.pageY);else{const t=this._getSecondPointerPosition(n),i=.5*(n.pageX+t.x),s=.5*(n.pageY+t.y);this._rotateStart.set(i,s)}}_handleTouchStartPan(n){if(this._pointers.length===1)this._panStart.set(n.pageX,n.pageY);else{const t=this._getSecondPointerPosition(n),i=.5*(n.pageX+t.x),s=.5*(n.pageY+t.y);this._panStart.set(i,s)}}_handleTouchStartDolly(n){const t=this._getSecondPointerPosition(n),i=n.pageX-t.x,s=n.pageY-t.y,r=Math.sqrt(i*i+s*s);this._dollyStart.set(0,r)}_handleTouchStartDollyPan(n){this.enableZoom&&this._handleTouchStartDolly(n),this.enablePan&&this._handleTouchStartPan(n)}_handleTouchStartDollyRotate(n){this.enableZoom&&this._handleTouchStartDolly(n),this.enableRotate&&this._handleTouchStartRotate(n)}_handleTouchMoveRotate(n){if(this._pointers.length==1)this._rotateEnd.set(n.pageX,n.pageY);else{const i=this._getSecondPointerPosition(n),s=.5*(n.pageX+i.x),r=.5*(n.pageY+i.y);this._rotateEnd.set(s,r)}this._rotateDelta.subVectors(this._rotateEnd,this._rotateStart).multiplyScalar(this.rotateSpeed);const t=this.domElement;this._rotateLeft(dt*this._rotateDelta.x/t.clientHeight),this._rotateUp(dt*this._rotateDelta.y/t.clientHeight),this._rotateStart.copy(this._rotateEnd)}_handleTouchMovePan(n){if(this._pointers.length===1)this._panEnd.set(n.pageX,n.pageY);else{const t=this._getSecondPointerPosition(n),i=.5*(n.pageX+t.x),s=.5*(n.pageY+t.y);this._panEnd.set(i,s)}this._panDelta.subVectors(this._panEnd,this._panStart).multiplyScalar(this.panSpeed),this._pan(this._panDelta.x,this._panDelta.y),this._panStart.copy(this._panEnd)}_handleTouchMoveDolly(n){const t=this._getSecondPointerPosition(n),i=n.pageX-t.x,s=n.pageY-t.y,r=Math.sqrt(i*i+s*s);this._dollyEnd.set(0,r),this._dollyDelta.set(0,Math.pow(this._dollyEnd.y/this._dollyStart.y,this.zoomSpeed)),this._dollyOut(this._dollyDelta.y),this._dollyStart.copy(this._dollyEnd);const h=(n.pageX+t.x)*.5,d=(n.pageY+t.y)*.5;this._updateZoomParameters(h,d)}_handleTouchMoveDollyPan(n){this.enableZoom&&this._handleTouchMoveDolly(n),this.enablePan&&this._handleTouchMovePan(n)}_handleTouchMoveDollyRotate(n){this.enableZoom&&this._handleTouchMoveDolly(n),this.enableRotate&&this._handleTouchMoveRotate(n)}_addPointer(n){this._pointers.push(n.pointerId)}_removePointer(n){delete this._pointerPositions[n.pointerId];for(let t=0;t<this._pointers.length;t++)if(this._pointers[t]==n.pointerId){this._pointers.splice(t,1);return}}_isTrackingPointer(n){for(let t=0;t<this._pointers.length;t++)if(this._pointers[t]==n.pointerId)return!0;return!1}_trackPointer(n){let t=this._pointerPositions[n.pointerId];t===void 0&&(t=new qe,this._pointerPositions[n.pointerId]=t),t.set(n.pageX,n.pageY)}_getSecondPointerPosition(n){const t=n.pointerId===this._pointers[0]?this._pointers[1]:this._pointers[0];return this._pointerPositions[t]}_customWheelEvent(n){const t=n.deltaMode,i={clientX:n.clientX,clientY:n.clientY,deltaY:n.deltaY};switch(t){case 1:i.deltaY*=16;break;case 2:i.deltaY*=100;break}return n.ctrlKey&&!this._controlActive&&(i.deltaY*=10),i}}function td(e){this.enabled!==!1&&(this._pointers.length===0&&(this.domElement.setPointerCapture(e.pointerId),this.domElement.addEventListener("pointermove",this._onPointerMove),this.domElement.addEventListener("pointerup",this._onPointerUp)),!this._isTrackingPointer(e)&&(this._addPointer(e),e.pointerType==="touch"?this._onTouchStart(e):this._onMouseDown(e)))}function nd(e){this.enabled!==!1&&(e.pointerType==="touch"?this._onTouchMove(e):this._onMouseMove(e))}function id(e){switch(this._removePointer(e),this._pointers.length){case 0:this.domElement.releasePointerCapture(e.pointerId),this.domElement.removeEventListener("pointermove",this._onPointerMove),this.domElement.removeEventListener("pointerup",this._onPointerUp),this.dispatchEvent(Fa),this.state=We.NONE;break;case 1:const n=this._pointers[0],t=this._pointerPositions[n];this._onTouchStart({pointerId:n,pageX:t.x,pageY:t.y});break}}function ad(e){let n;switch(e.button){case 0:n=this.mouseButtons.LEFT;break;case 1:n=this.mouseButtons.MIDDLE;break;case 2:n=this.mouseButtons.RIGHT;break;default:n=-1}switch(n){case Wt.DOLLY:if(this.enableZoom===!1)return;this._handleMouseDownDolly(e),this.state=We.DOLLY;break;case Wt.ROTATE:if(e.ctrlKey||e.metaKey||e.shiftKey){if(this.enablePan===!1)return;this._handleMouseDownPan(e),this.state=We.PAN}else{if(this.enableRotate===!1)return;this._handleMouseDownRotate(e),this.state=We.ROTATE}break;case Wt.PAN:if(e.ctrlKey||e.metaKey||e.shiftKey){if(this.enableRotate===!1)return;this._handleMouseDownRotate(e),this.state=We.ROTATE}else{if(this.enablePan===!1)return;this._handleMouseDownPan(e),this.state=We.PAN}break;default:this.state=We.NONE}this.state!==We.NONE&&this.dispatchEvent(Qn)}function rd(e){switch(this.state){case We.ROTATE:if(this.enableRotate===!1)return;this._handleMouseMoveRotate(e);break;case We.DOLLY:if(this.enableZoom===!1)return;this._handleMouseMoveDolly(e);break;case We.PAN:if(this.enablePan===!1)return;this._handleMouseMovePan(e);break}}function od(e){this.enabled===!1||this.enableZoom===!1||this.state!==We.NONE||(e.preventDefault(),this.dispatchEvent(Qn),this._handleMouseWheel(this._customWheelEvent(e)),this.dispatchEvent(Fa))}function sd(e){this.enabled!==!1&&this._handleKeyDown(e)}function ld(e){switch(this._trackPointer(e),this._pointers.length){case 1:switch(this.touches.ONE){case kt.ROTATE:if(this.enableRotate===!1)return;this._handleTouchStartRotate(e),this.state=We.TOUCH_ROTATE;break;case kt.PAN:if(this.enablePan===!1)return;this._handleTouchStartPan(e),this.state=We.TOUCH_PAN;break;default:this.state=We.NONE}break;case 2:switch(this.touches.TWO){case kt.DOLLY_PAN:if(this.enableZoom===!1&&this.enablePan===!1)return;this._handleTouchStartDollyPan(e),this.state=We.TOUCH_DOLLY_PAN;break;case kt.DOLLY_ROTATE:if(this.enableZoom===!1&&this.enableRotate===!1)return;this._handleTouchStartDollyRotate(e),this.state=We.TOUCH_DOLLY_ROTATE;break;default:this.state=We.NONE}break;default:this.state=We.NONE}this.state!==We.NONE&&this.dispatchEvent(Qn)}function cd(e){switch(this._trackPointer(e),this.state){case We.TOUCH_ROTATE:if(this.enableRotate===!1)return;this._handleTouchMoveRotate(e),this.update();break;case We.TOUCH_PAN:if(this.enablePan===!1)return;this._handleTouchMovePan(e),this.update();break;case We.TOUCH_DOLLY_PAN:if(this.enableZoom===!1&&this.enablePan===!1)return;this._handleTouchMoveDollyPan(e),this.update();break;case We.TOUCH_DOLLY_ROTATE:if(this.enableZoom===!1&&this.enableRotate===!1)return;this._handleTouchMoveDollyRotate(e),this.update();break;default:this.state=We.NONE}}function fd(e){this.enabled!==!1&&e.preventDefault()}function dd(e){e.key==="Control"&&(this._controlActive=!0,this.domElement.getRootNode().addEventListener("keyup",this._interceptControlUp,{passive:!0,capture:!0}))}function ud(e){e.key==="Control"&&(this._controlActive=!1,this.domElement.getRootNode().removeEventListener("keyup",this._interceptControlUp,{passive:!0,capture:!0}))}export{_d as O,hd as W};
