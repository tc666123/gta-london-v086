// Same metric facade coordinates in all three views (walk, flight, photo).
// vRoomRay is interpolated in metres. Compute it per vertex, before branching
// on individual panes. Derivatives in a divergent branch are not portable.
export const streetGlass = `
vec3 behindGlass(vec2 local,vec2 size,float h,float aa,float shop,float occupied){
  vec2 p=local/size;
  vec3 ray=vRoomRay/max(.01,length(vRoomRay));
  vec2 slope=ray.xy/max(.16,abs(ray.z));
  vec2 side=step(vec2(0.),slope);
  // Continue past the jamb to the actual interior side wall.
  vec2 hit=(abs(side-p)*size+vec2(.40,.26))/max(abs(slope),vec2(.0001));
  float depth=mix(1.7,3.9,h)+shop*.85;
  float travel=min(depth,min(hit.x,hit.y));
  vec2 xy=p+slope*travel/size;
  float back=step(depth-.01,travel);
  float ceiling=step(hit.y,hit.x)*(1.-back)*step(.0,slope.y);
  float floorHit=step(hit.y,hit.x)*(1.-back)*(1.-step(.0,slope.y));
  float u=mix(travel/depth,xy.x,back);
  float v=xy.y;
  float warm=.29+.63*occupied;
  vec3 plaster=mix(vec3(.081,.09,.092),vec3(.22,.168,.114),warm);
  vec3 room=plaster*(.46+.45*back+.19*clamp(v,0.,1.));
  // Doorways, joinery and shelves in the back and return walls.
  float door=box2(u,v,.18,-.2,.56,.72,.015);
  float stack=box2(u,v,.04,-.1,.95,.78,.014);
  float books=.34+.56*fract(floor(u*27.+h*9.)*.382+floor(v*6.)*.691+h);
  float shelf=1.-smoothstep(.04,.09,fract((v+.02)*6.));
  float furnishing=step(.50,h+shop);
  room*=mix(1.-.73*door,1.-stack*(1.-books*(1.-.64*shelf)),furnishing);
  room=mix(room,vec3(.031,.027,.023),floorHit);
  float lamp=ceiling*box2(travel/depth,fract(xy.x),.17,.37,.68,.63,.024);
  room=mix(room,plaster*.83,ceiling)+vec3(.58,.45,.29)*lamp*(.2+occupied);
  // Freestanding display tables and downlights sit in front of the back wall.
  if(shop>.5){
    vec2 nearP=p+slope*.82/size;
    float show=step(.82,travel);
    float table=box2(nearP.x,nearP.y,.05,.07,.95,.29,.01);
    float sampleH=.36+.13*fract(floor(nearP.x*5.)*.61+h);
    float item=box2(fract(nearP.x*5.),nearP.y,.10,.29,.84,sampleH,.025);
    float shade=box2(abs(nearP.x-.5),nearP.y,0.,.79,.094,.87,.013);
    room=mix(room,vec3(.079,.050,.034),table*show);
    room=mix(room,mix(vec3(.17,.091,.058),vec3(.27,.19,.106),h),item*show);
    room+=vec3(.61,.4,.18)*shade*show;
  }
  float blind=(1.-shop)*step(.57,h)*step(1.-(h-.53)*1.4,p.y);
  float louvres=mix(.72,.94,smoothstep(.02,.14,fract(local.y*16.)));
  room=mix(room,vec3(.30,.277,.235)*louvres,blind);
  float occlusion=smoothstep(.0,.09,min(local.x,size.x-local.x))*
                  smoothstep(.0,.19,size.y-local.y);
  vec3 tint=room*mix(.46,1.,occlusion);
  // Broad skyline reflections increase at grazing angles, with a darker
  // pavement lobe. The renderer also supplies the real sky environment.
  float fresnel=1.-min(1.,abs(ray.z));
  float skyline=smoothstep(-.19,.24,ray.y+.055);
  vec3 reflectance=mix(vec3(.068,.077,.080),vec3(.24,.306,.36),skyline);
  return mix(tint,reflectance,.16+.55*fresnel*fresnel);
}
`;

export const contemporaryFront = `
if(st==4||st==5){
  bool hall=v<gH&&gH>1.&&inSpan;
  float fy=mod(v,flH),fx=mod(u,1.5);
  float low=hall?.17:(st==5?.32*flH:.8);
  float high=hall?gH-.41:(st==5?.86*flH:flH);
  float y=hall?v:fy;
  bool usable=hall||(st==4&&!blank)||(inSpan&&v>=gH&&v<topH-para);
  float band=usable?smoothstep(low-aa,low+aa,y)*(1.-smoothstep(high-aa,high+aa,y)):0.;
  if(st==4)col=vec3(.197,.205,.203)*vT;
  if(band>.001){
    vec2 id=vec2(floor(u/1.5),floor(v/flH));
    float h=h21(vec2(floor(id.x*.5),id.y)+seed*13.);
    float lit=step(.60,h);
    float mull=1.-smoothstep(.032,.032+aa,min(fx,1.5-fx));
    float crossRail=1.-smoothstep(.023,.023+aa,abs(y-(hall?min(2.51,high-.39):low+(high-low)*.71)));
    float pane=(1.-mull)*(1.-crossRail);
    vec3 glass=vec3(.069,.089,.107)*(.78+.44*h);
    if(aa<.115&&pane>.01){
      vec3 interior=behindGlass(vec2(fx,y-low),vec2(1.5,high-low),h,aa,hall&&shop?1.:0.,lit);
      glass=mix(interior,glass,smoothstep(.055,.115,aa));
    }
    vec3 frame=mix(vec3(.031,.036,.038),vec3(.15,.142,.125),smoothstep(.015,.041,min(fx,1.5-fx)));
    col=mix(col,mix(frame,glass,pane),band);
    gl=band*pane;
    em=gl*glass*mix(vec3(.82,.96,1.15),vec3(1.74,1.27,.80),step(.27,h))*
       ((hall?.42:.06)+uNight*(hall?1.75:lit*2.15));
  }
  if(st==5)col*=.75+.25*smoothstep(0.,.29,abs(fy-.32*flH));
`;

export const retailFront = `
    if(shop&&inSpan){
      float count=max(1.,floor(span/(bay*3.)+.5)),unit=span/count;
      float section=floor(u/unit),px=mod(u,unit);
      float h=h21(vec2(section,seed*91.));
      vec3 fc=shopPal(h)*.46;
      float fasc=gH-.85;
      float centre=abs(px-unit*.5);
      bool door=centre<.67;
      float bottom=door?.07:.49;
      if(v>fasc||v<bottom)col=fc*.85;
      else{
        float n=max(1.,floor(unit/1.7+.5)),w=unit/n;
        float lx=mod(px,w);
        float rim=door?abs(centre-.67):min(lx,w-lx);
        float mull=1.-smoothstep(.042,.042+aa,rim);
        float rail=1.-smoothstep(.035,.035+aa,abs(v-2.49));
        float pane=(1.-mull)*(1.-rail);
        vec3 glass=vec3(.12,.10,.077);
        if(aa<.115&&pane>.01){
          vec3 interior=behindGlass(vec2(lx,v-bottom),vec2(w,fasc-bottom),h,aa,1.,.92);
          glass=mix(interior,glass,smoothstep(.055,.115,aa));
        }
        if(door)glass*=.6;
        col=mix(fc,glass,pane);
        gl=pane;
        em=glass*vec3(1.17,.89,.61)*pane*(.49+uNight*(1.76+.32*uNeon));
      }
`;
