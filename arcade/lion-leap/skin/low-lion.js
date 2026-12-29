// Normal's folded-paper costume uses the same pivot positions as the fur rig.
// All colours are baked into the meshes. Only the moving joints need separate draws.
export function buildLowLion(T, K) {
  const { P, bake } = K;
  const cream = 0xfff3d8, snow = 0xfffdf1, flax = 0xedc08b;
  const red = 0xe52815, wine = 0x851626, scarlet = 0xff521f, rose = 0xff7068;
  const gold = 0xffb623, yellow = 0xffdf70, jade = 0x079989, mint = 0x5bffcd;
  const ink = 0x231029, chestnut = 0x652815;
  const both = fn => [-1, 1].flatMap(fn);
  const circle = (n, fn) => Array.from({length:n}, (_,i) => fn(2*Math.PI*i/n, i));
  const paper = new T.MeshLambertMaterial({vertexColors:true, flatShading:true});
  const gem = new T.IcosahedronGeometry(1,0), puff = new T.DodecahedronGeometry(1,0);
  const barrel = new T.CylinderGeometry(1,1,1,8), point = new T.ConeGeometry(1,1,5);
  const group = (parent, name, x=0, y=0, z=0) => {
    const o = new T.Group();
    o.name = name;
    o.position.set(x,y,z);
    parent?.add(o);
    return o;
  };
  const sew = (parent, parts, dyed = true) => {
    const m = new T.Mesh(bake(parts), paper);
    m.userData.dyed = dyed;
    parent.add(m);
    return m;
  };
  // A little radial bas-relief. Profiles run from the outer rim to the centre.
  // Layered colours in one surface keep small gems sharp at a distance.
  function rosette(steps, bands) {
    const coords = [], colors = [], tone = new T.Color();
    const put = ([r,z],i) => {
      const a = (i+.5)*Math.PI*2/steps;
      coords.push(r*Math.cos(a),r*Math.sin(a),z);
      colors.push(tone.r,tone.g,tone.b);
    };
    for(let k=1;k<bands.length;k++){
      const outer = bands[k-1], inner = bands[k];
      tone.set(inner[2]);
      for(let j=0;j<steps;j++) {
        put(outer,j); put(outer,j+1); put(inner,j+1);
        if(inner[0]) { put(inner,j+1); put(inner,j); put(outer,j); }
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(coords,3));
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    g.computeVertexNormals();
    return g;
  }

  const lion = group(null,'lion'), body = group(lion,'body');
  const head = group(body,'head',0,1.06,.42), jaw = group(head,'jaw',0,-.27,.12);
  head.scale.set(1.08,.96,1);
  const tail = group(body,'tail',0,.74,-.9), eyes = [], lids = [], ears = [], legs = [];

  // Each brow is a ribbon of overlapping, swept wedges, broad at the temple.
  const seal = rosette(10, [[.143,0],[.116,.025,gold],[.101,.03,wine],[.079,.067,jade],[0,.078,0x28ceaf]]);
  const eyeBack = rosette(14, [[.28,-.085],[.258,-.012,wine],[.235,.008,gold],[.22,.005,red],[.203,0,ink],[0,0,wine]]);
  sew(head,[
    P(puff,red,0,.135,-.02,[.615,.52,.52]),
    P(puff,scarlet,0,.1,.31,[.38,.32,.285]),
    // Folded scallops around the back edge of the head.
    ...circle(12,(a,i)=>P(gem,i%2?cream:snow,.443*Math.cos(a),.105+.402*Math.sin(a),-.294,
      [.214,.19,.23],[0,0,a])),
    ...both(k=>[
      P(puff,flax,.51*k,.058,.13,[.147,.311,.22],[0,0,-.26*k]),
      P(eyeBack,null,.297*k,.14,.393,1,[0,k*.23,0]),
      P(puff,cream,k*.44,.404,.324,[.28,.165,.20],[-.07,k*.52,-k*.4]),
      P(gem,snow,k*.272,.392,.516,[.232,.14,.149],[0,k*.34,k*.55]),
      P(gem,cream,k*.562,.318,.172,[.141,.238,.151],[0,0,k*.28]),
      P(gem,snow,k*.583,.50,.216,[.14,.159,.116],[0,k*.33,-k*.63]),
      P(puff,cream,k*.46,-.028,.34,[.213,.106,.16],[0,k*.52,k*.39]),
      P(puff,snow,k*.199,-.113,.615,[.271,.13,.161],[0,k*.46,-.16*k]),
      P(gem,cream,k*.423,-.176,.45,[.237,.13,.171],[0,k*.69,-.21*k]),
      P(gem,flax,k*.555,-.203,.255,[.19,.098,.11],[0,k*.72,-.35*k]),
      P(puff,cream,k*.55,-.071,-.079,[.125,.171,.176]),
      P(seal,null,k*.64,-.071,-.079,.87,[0,k*1.55,0]),
      P(barrel,gold,k*.597,-.244,-.079,[.032,.079,.032]),
      P(gem,scarlet,k*.597,-.358,-.079,[.059,.138,.063])
    ]),
    P(barrel,cream,0,.552,.036,[.222,.092,.222]),
    P(barrel,red,0,.637,.044,[.146,.114,.146]),
    P(barrel,gold,0,.7,.045,[.154,.047,.154]),
    P(puff,snow,0,.836,.046,[.185,.157,.172]),
    P(seal,null,0,.338,.56,1.06,[-.26,0,0]),
    P(gem,snow,-.025,.371,.639,[.02,.022,.01]),
    // Barrel-shaped nose between a pair of jade scrolls.
    P(barrel,gold,0,.042,.72,[.079,.236,.079],[0,0,Math.PI/2]),
    ...both(k=>[
      P(gem,red,.123*k,.146,.666,.069),
      P(puff,jade,.184*k,.026,.681,[.111,.082,.069]),
      P(barrel,scarlet,.082*k,.042,.719,[.086,.023,.086],[0,0,Math.PI/2]),
      P(gem,yellow,.201*k,.036,.742,[.045,.038,.014]),
      P(gem,mint,.183*k,.045,.748,.018)
    ])
  ]);
  sew(head,[
    P(puff,0x4d101f,0,-.253,.203,[.384,.145,.364]),
    ...both(k=>P(point,snow,.26*k,-.286,.532,[.042,.166,.042],[Math.PI,0,.1*k]))
  ],false);

  const iris = rosette(14, [[.195,-.045],[.193,.033,snow],[.166,.089,cream],[.157,.099,ink],
    [.139,.12,0x0d776e],[.119,.14,yellow],[.109,.148,chestnut],[.081,.157,ink],[0,.165,0x180f28]]);
  const eye = bake([
    P(iris), P(puff,0xffffff,-.042,.052,.16,[.035,.039,.012]),
    P(gem,0xffecb5,.055,-.043,.158,[.014,.014,.009])
  ]);
  const lid = bake([
    P(new T.SphereGeometry(.222,12,4,0,Math.PI*2,0,1.49),red),
    P(barrel,gold,0,.021,0,[.224,.021,.224])
  ]);
  for (const k of [-1,1]) {
    const o = group(head,'eye',k*.297,.14,.393);
    o.rotation.y=k*.23; o.add(new T.Mesh(eye,paper)); eyes.push(o);
    const l = group(head,'lid',k*.297,.14,.393);
    l.rotation.set(-1.3,k*.23,0,'YXZ'); l.add(new T.Mesh(lid,paper)); lids.push(l);
    const ear = group(head,'ear',k*.508,.418,-.042);
    ear.rotation.z = -.83*k;
    sew(ear,[
      P(puff,cream,0,.188,0,[.214,.282,.103]),
      P(gem,snow,0,.345,0,[.143,.166,.081]),
      P(gem,red,0,.19,.069,[.143,.206,.058]),
      P(gem,rose,0,.157,.109,[.097,.12,.035]),
      P(gem,yellow,0,.121,.141,[.043,.057,.017])
    ]);
    ears.push(ear);
  }

  // The front teeth move with the lower jaw. The beard tapers towards the centre.
  sew(jaw,[
    P(barrel,red,0,-.167,.208,[.381,.108,.39]),
    P(barrel,wine,0,-.11,.208,[.335,.021,.343]),
    P(puff,0xef4250,0,-.107,.308,[.18,.049,.203]),
    ...Array.from({length:6},(_,i)=>{
      const x = (i-2.5)*.066;
      return P(new T.BoxGeometry(.06,.073,.043),snow,x,-.077,.536-x*x*1.6,[1,1,1],[0,2*x,0]);
    }),
    ...both(k=>P(point,snow,k*.239,-.039,.454,[.044,.157,.044],[0,0,.16*k]))
  ],false);
  sew(jaw,[
    ...Array.from({length:9},(_,i)=>{
      const a = (i-4)*.357, c = Math.cos(a);
      return P(gem, i%2 ? cream:snow,.353*Math.sin(a),-.25-.103*c,.2+.329*c,
        [.114,.113+.139*c,.115],[.22,a,0]);
    })
  ]);

  // Overlapping pleats and bright piping give the costume a readable side silhouette.
  sew(body,[
    P(puff,wine,0,.59,-.219,[.42,.366,.788]),
    ...[[-.555,.597,.452],[-.21,.681,.462],[.124,.705,.427]].flatMap(([z,y,w],i)=>[
      P(puff,i===1?gold:scarlet,0,y,z,[w,.368,.453]),
      ...both(k=>[
        P(gem,snow,k*w*.84,y-.109,z,[.085,.078,.246],[.18,0,0]),
        P(gem,yellow,k*w*.88,y+.012,z,[.046,.067,.073])
      ]),
      P(gem,cream,0,y-.081,z-.342,[.369,.092,.119])
    ])
  ]);
  sew(tail,[
    P(puff,cream,0,.124,-.129,[.157,.242,.138],[-.67,0,0]),
    P(gem,snow,0,.352,-.162,[.161,.286,.108],[.28,0,.06]),
    P(gem,flax,-.095,.268,-.215,[.081,.201,.078],[-.35,0,.29]),
    P(gem,cream,.1,.302,-.211,[.087,.208,.086],[-.37,0,-.25])
  ]);
  const leg = bake([
    P(barrel,scarlet,0,-.126,0,[.146,.348,.149]),
    P(barrel,yellow,0,-.121,0,[.162,.044,.162]),
    P(puff,cream,0,-.263,0,[.186,.092,.179]),
    P(puff,0xe86a18,0,-.398,.056,[.166,.097,.196]),
    ...[-1,0,1].map(k=>P(gem,0xff8b19,k*.085,-.419,.21-Math.abs(k)*.044,[.056,.066,.066]))
  ]);
  for(const [x,z] of [[-.24,.22],[.24,.22],[-.24,-.52],[.24,-.52]]) {
    const limb = group(body,'leg',x,.475,z), boot = new T.Mesh(leg,paper);
    boot.userData.dyed = true;
    limb.add(boot);
    legs.push(limb);
  }
  // Medal outfits only recolour the costume. The face stays legible and blinkable.
  const medals = {};
  for(const [kind,color] of Object.entries({gold:0xffbe31,silver:0xebf6ff,bronze:0xe38d58})) {
    medals[kind] = new T.MeshPhongMaterial({color, specular:color, shininess:18, flatShading:true});
  }
  const suit = (root,kind) => {
    root.traverse(m=>{ if(m.userData.dyed) m.material = medals[kind] || paper; });
  };
  function twin(kind) {
    const o = lion.clone(true);
    suit(o,kind);
    return { lion:o, head:o.getObjectByName('head'), jaw:o.getObjectByName('jaw'),
      tail:o.getObjectByName('tail'), lids:o.getObjectsByProperty('name','lid') };
  }
  const noop = () => {};
  return {lion,body,head,jaw,tail,eyes,lids,ears,legs,suit,twin,push:new T.Vector3(),
    layers:noop, reflect:noop, setLuxury:noop};
}
