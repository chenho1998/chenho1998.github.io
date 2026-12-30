// Original vector ingredients at counter and ticket sizes. All colours and paths are local.
const many = (n, draw) => Array.from({length:n}, (_,i) => draw(i)).join('');
const line = (d,c,w=3) => `<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none"/>`;
const dot = (x,y,r,fill) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="none"/>`;
const gold = '#ffbc22', white = '#fffcee', ink = '#301b2a', green = '#16834c';
const plate = `
 <path d="M6 80C8 136 132 136 134 80" fill="#7ebcb8"/>
 <ellipse cx="70" cy="77" rx="64" ry="35" fill="#fffbe0"/>
 <ellipse cx="70" cy="77" rx="55" ry="27" stroke="#13a696" stroke-width="3" fill="#f1e8be"/>`;
const cucumber = `<circle r="11" fill="#62b93a" stroke="#28663e" stroke-width="2"/>${dot(0,0,8,'#e5f6a5')}${many(3,i=>`<path d="M0 1L-2 6H2Z" fill="#83bf51" stroke="none" transform="rotate(${i*120})"/>`)}`;
const dip = `<g transform="translate(99 88)">
  <path d="M-25 0 Q-22 27 0 24 Q22 27 25 0" fill="#adb2c0"/>
  <path d="M-19 5Q-15 20 3 20L-3 4" fill="#fff" stroke="none"/>
  <ellipse rx="25" ry="12" fill="#e6fbfa"/>
  <ellipse cy="1" rx="21" ry="8" fill="#d94716" stroke="none"/>
  <path d="M-13 4Q-14-3-3 1T13 0" stroke="#ffb32c" stroke-width="4" fill="none"/>
  ${dot(-8,-2,3,green)}${dot(8,5,2,'#f7d450')}${dot(9,-3,2,'#9e271c')}
</g>`;
const foods = [
  // Teh tarik, thick foam, glass handle and rising steam.
  `<g class="vapour">${line('M50 26Q41 22 49 15T49 5M72 25Q65 22 70 16T70 7M87 24Q81 20 88 15','#fff8e1',5)}</g>
    <path d="M89 54Q126 35 121 65Q119 91 86 93" stroke-width="17" fill="none"/>
    ${line('M89 54Q126 35 121 65Q119 91 86 93','#bff6ec',10)}
    <path d="M23 34L30 110C32 124 93 124 94 109L101 34Z" fill="url(#tea)"/>
    <path d="M30 91Q58 106 94 91L93 108Q62 124 31 108Z" fill="#a5401a" stroke="none"/>
    <path d="M29 103Q64 114 95 103L94 112Q63 130 30 112Z" fill="#e0faf7"/>
    ${line('M35 55L39 94M47 67L49 89','#fff5c8',5)}
    <path d="M78 47L75 103L90 98L96 44" fill="#922721" opacity=".3" stroke="none"/>
    <path d="M22 33Q19 23 33 24Q36 13 49 20Q61 11 72 22Q86 14 93 25Q108 22 102 38Q100 52 88 50Q81 56 76 50Q67 58 56 51Q47 49 48 62C44 74 35 66 37 56Q36 46 32 46Q18 49 22 33" fill="#fff3cd"/>
    ${line('M31 34Q34 29 41 32M46 26Q54 22 59 27M63 36Q75 28 82 35M84 26Q88 24 91 29','#fff',5)}
    ${dot(54,41,2.7,'#fdb34d')}${dot(66,30,2.5,'#ffcb7d')}${dot(91,39,3,'#dc8b37')}
    <path fill="#ffdf4f" d="M67 62L71 72L82 73L74 81L76 92L66 87L56 92L58 81L50 73L61 72Z" stroke-width="2.6"/>`,
  // Flaky roti canai and dhal.
  `${plate}${many(3,i=>`<g transform="translate(${i%2?5:0} ${-i*13}) rotate(${-i*4} 60 66)">
  <path d="M13 74C6 52 39 44 53 46Q68 39 81 47Q109 41 114 64Q121 75 103 82C85 88 78 96 61 91C34 96 16 90 13 74Z" fill="#d67424"/>
  <path d="M14 67Q10 51 42 47Q52 37 79 44Q114 41 115 61Q116 78 82 80C44 87 11 81 14 67Z" fill="url(#roti)"/>
  ${line('M23 65Q30 52 55 52M41 75Q73 82 100 66','#fff0a5',4)}
  <path d="M37 61Q44 51 57 56T75 53Q85 48 88 56Q80 62 71 60Q50 56 52 65Q47 69 37 61M67 71Q66 64 80 65T97 57Q106 60 88 68Z" stroke="none" fill="#ba521d"/>
  ${dot(29,69,3,'#c4521a')}${dot(98,53,3,'#b75c22')}${dot(57,71,2,'#e86922')}
  </g>`)}${dip}`,
  // Nasi lemak on banana leaf with egg, cucumber, sambal, peanuts and anchovies.
  `${plate}
  <path d="M13 68L94 34L127 86L43 108Z" fill="#139957" stroke="#11563a" stroke-width="2"/>
  ${line('M27 75L113 57M50 91L86 52M72 94L96 62','#62b452',3)}
  <path d="M33 68C33 33 51 21 72 21Q108 21 109 66C104 89 40 93 33 68" fill="#fffbdf"/>
  <path d="M38 70Q82 75 94 37Q107 50 107 68Q75 92 38 70" fill="#f1cd99" stroke="none"/>
  ${many(19,i=>line(`M${46+(i*37)%47} ${34+(i*7)%35}l${i%2?-2:3} 2`,i%2?'#eac486':'#fff',3))}
  ${many(3,i=>`<g transform="translate(${26+i*8} ${62+10*i}) rotate(${30*i})">${cucumber}</g>`)}
  <path d="M56 85C44 76 58 66 67 69C72 61 83 61 88 68Q113 63 113 82Q100 94 85 90Q77 100 67 92Q55 94 56 85" fill="#d12716" stroke="#8b2917" stroke-width="2.5"/>
  ${line('M64 79Q66 74 74 77M80 70Q86 68 89 75M97 73L101 74','#ff7e2b',4)}
  ${many(5,i=>dot(63+(i*17)%40,82+i%3,1.8,'#ffc652'))}
  <g transform="rotate(-21 99 52)"><ellipse cx="100" cy="53" rx="22" ry="19" fill="#fffcee"/>${dot(105,55,12,'#ff9300')}${dot(102,52,9,gold)}${dot(99,49,3,white)}</g>
  ${many(5,i=>`<ellipse cx="${46+i*6}" cy="${94-i%2*5}" rx="4" ry="6" fill="#ca6521" stroke="#6f3224" stroke-width="1.6"/>`)}`,
  // Chicken satay, peanut sauce, cucumber.
  `${plate}<path d="M13 73L85 39L126 81L46 102Z" fill="#2a9840" stroke="#135332" stroke-width="2"/>
  ${many(3,i=>`<g transform="translate(${i*16} ${i*4-9}) rotate(${i*4-2} 63 60)">
   ${line('M11 118L61 18',ink,8)}${line('M11 118L61 18','#ffcf7b',4)}
   ${many(3,j=>`<g transform="translate(${33+j*10} ${72-j*19}) rotate(24)">
    <path d="M-12-11Q0-18 7-14Q16-11 11 1Q16 14 1 13Q-10 18-13 8Z" fill="url(#grill)" stroke-width="2.7"/>
    ${line('M-9-5L1-7M6 6L11 4','#6e2214',4)}${line('M-9 0L-9 5M6-10L8-7','#ffdb54',3)}
   </g>`)}
   </g>`)}
   <g transform="translate(107 68)">${cucumber}</g>${dip}`,
  // Cendol, coconut ice, pandan jelly, kidney beans and palm syrup.
  `<path d="M76 61L110 9Q120 4 122 15L84 66" fill="#cae6f1"/>
   <path d="M48 99L40 114Q72 129 102 114L90 99" fill="#8ccad6"/>
   <path d="M13 56C19 128 121 128 127 56Z" fill="url(#bowl)"/>
   <path d="M23 71Q68 105 117 71L110 85Q68 113 30 84Z" stroke="none" fill="#e2f8fa"/>
   <ellipse cx="70" cy="57" rx="57" ry="25" fill="#ffedc0"/>
   <path d="M20 60Q16 48 29 44Q24 31 42 31Q45 21 54 23Q66 6 83 21Q100 18 100 34Q116 32 115 48Q132 60 106 65Q43 79 20 60" fill="#fffef4"/>
   <path d="M35 45Q49 33 58 43T83 43Q102 35 109 48Q102 41 79 56Q69 62 53 49Q46 42 35 45" fill="#bb5919" stroke="none"/>
   ${many(6,i=>line(`M${28+i*8} ${49+i%2*7}q10 1 3 8t3 5`,i%2?'#1a994a':'#8fc925',5))}
   ${many(6,i=>`<ellipse cx="${80+i*6}" cy="${61-i%2*9}" rx="5" ry="6" fill="#bb3142" stroke="#791b30" stroke-width="2"/>`)}
   ${line('M50 32Q64 30 65 35T80 29Q87 25 94 31','#e6a035',5)}
   ${line('M33 82L43 92','#fff',4)}`,
];

function gradient(id,a,b) {
  return `<linearGradient id="${id}" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
}
export const definitions = `<svg aria-hidden="true" width="0" height="0" style="position:absolute"><defs>
${gradient('tea','#ffbc57','#ec6718')}${gradient('roti','#ffe594','#f99628')}${gradient('grill','#ff9b1b','#d2390b')}${gradient('bowl','#46d5d9','#1779a5')}
${foods.map((art,i)=>`<symbol id="food${i}" viewBox="0 0 140 130"><g stroke="${ink}" stroke-width="3.8" stroke-linejoin="round" stroke-linecap="round">${art}</g></symbol>`).join('')}
</defs></svg>`;
export const food = i => `<svg class="food" viewBox="0 0 140 130" aria-hidden="true"><use href="#food${i}"/></svg>`;

// People at the stall. Every guest shares a pose rig and responds independently.
const cast = [
  ['#a5623b','#85402d','#fa4e39','#ac2639','#281b2b','cap'],
  ['#efaa72','#cf7348','#8f68c0','#57347d','#362330','tudung'],
  ['#d48b50','#ab532b','#2081bc','#0f5181','#493443','grandpa'],
  ['#ffcb8f','#ed956e','#ffa618','#f56422','#70362f','bun'],
  ['#935234','#76342d','#2dbba1','#107e80','#261728','phones'],
  ['#e99553','#ba4d24','#216996','#1b3c74','#20182a','bola'],
  ['#ffd89c','#ea9758','#d23456','#ad214c','#5f3034','bob'],
  ['#bd7444','#93412f','#ffa527','#b54336','#3c1b22','turban']
];
const haircuts = {
  cap:`<path d="M28 57Q24 10 78 8Q126 5 132 56Q90 40 28 57" fill="#e73725"/>
       <path d="M48 47Q55 7 89 10Q118 11 121 44" fill="#fffac2"/>
       <path d="M30 50C65 30 137 32 151 50Q150 62 120 56Q70 49 30 58Z" fill="#ff5e36"/>
       ${line('M39 49Q76 38 105 43','#ff9160',3)}${dot(83,27,10,gold)}${dot(83,27,5,'#ff4b1f')}`,
  tudung:`<path d="M24 76Q5 22 63 10Q105-1 129 32Q143 50 135 83L125 82Q114 43 85 36Q53 37 33 82Z" fill="#aa78cf"/>
       ${line('M29 60Q47 8 91 17','#e6ccf8',5)}
       <path d="M29 77Q34 116 93 118Q126 117 131 72L148 127Q125 140 111 135Q85 166 22 136L10 135Z" fill="#9d6ace"/>
       ${line('M38 105Q70 137 117 121','#5d3689',4)}${dot(112,126,6,gold)}${dot(111,124,2,white)}`,
  grandpa:`<path d="M30 71Q10 43 36 29C21 15 61 0 69 19C83 6 116 13 109 30Q145 29 130 76L119 73Q116 42 105 42Q64 55 45 42Q35 48 37 69Z" fill="#f6e9d7"/>
    ${line('M34 32Q44 43 62 29M51 16Q60 28 79 24','#b5b2c7',4)}
    <path d="M81 87Q69 78 51 96Q67 102 81 96Q91 103 111 94Q97 79 81 87" fill="#faf1de" stroke-width="2"/>`,
  bun:`<circle cx="45" cy="24" r="20" fill="#753a32"/>
    <path d="M27 72C10 29 60 9 87 18C128 14 143 44 129 78Q108 58 87 39Q79 55 57 56L65 46Q46 66 27 72Z" fill="#793d35"/>
    ${line('M33 47Q47 23 70 25M64 37L76 30','#aa5840',5)}
    <path d="M44 28Q16 17 25 38L54 35Q72 38 58 14Z" fill="#fd5736"/>${dot(43,29,5,gold)}`,
  phones:`<path d="M24 71C1 63 11 32 29 32C29 7 48 6 58 15C71-1 94 4 101 13C125 2 135 22 131 37Q155 52 132 75L121 74L111 44Q100 59 85 41Q67 58 56 42L40 56L36 76Z"/>
    ${line('M20 74Q20 7 80 9T140 74',ink,13)}${line('M20 74Q20 7 80 9T140 74','#ffbe1c',6)}
    ${many(2,i=>`<rect x="${i?127:9}" y="55" width="24" height="39" rx="11" fill="#3f82bb"/><rect x="${i?136:12}" y="61" width="12" height="27" rx="7" fill="#ffb927" stroke-width="2"/>`)}`,
  bola:`<path d="M29 73L19 45L29 48L24 25L41 30L40 11L69 19L87 6L95 20Q131 8 126 36L141 27L129 76L120 62L112 47L96 51L100 41L72 53L76 44L43 49L38 66Z"/>
    ${line('M38 36L50 39L57 32L68 34M79 30L99 24','#624538',5)}
    ${many(2,i=>`<rect x="${i?102:38}" y="82" width="19" height="5" rx="2" fill="#fff" stroke="none"/><rect x="${i?102:38}" y="78" width="19" height="5" rx="2" fill="#e93129" stroke="none"/>`)}`,
  bob:`<path d="M27 86C6 26 52 10 80 12Q141 9 131 80L120 76L111 47L100 49L98 33L89 52L62 53L59 41L55 51L43 50L35 79Z"/>
    ${line('M50 27L70 24M83 23L99 29','#a6563e',6)}
    ${line('M119 37L111 48M112 34L104 45','#ffc857',4)}`,
  turban:`<path d="M32 79Q44 111 52 114L48 96Q80 118 111 96L105 113Q117 108 126 79Q129 118 83 127Q44 127 32 79"/>
     <path d="M24 72Q-1 25 46 19Q52-2 89 9Q142 8 133 73Q105 62 78 42Q54 68 24 72Z" fill="#ec7727"/>
     ${line('M32 60Q66 49 92 15M68 18Q107 49 125 54','#ffbd29',6)}
     ${line('M24 45Q43 39 62 20M96 23L125 42','#a83324',4)}
     <path d="M78 89Q71 80 53 92Q67 98 80 94Q96 98 107 92Q88 80 78 89" stroke-width="2"/>`
};
export function customer(id) {
  const [skin,shadow,shirt,fold,hair,style] = cast[id];
  const glasses = [2,3,6].includes(id);
  const round = [2,6].includes(id);
  const eyes = many(2,i=>`<g transform="translate(${i?101:59} 71)">
    <g class="blink"><ellipse rx="5" ry="8" fill="${ink}" stroke="none"/>${dot(-1,-3,1.9,white)}</g>
    ${line('M-7-12Q0-16 7-12',hair,4)}
    ${glasses?`<rect x="-17" y="-13" width="34" height="27" rx="${round?14:7}" fill="#ebfdff22" stroke-width="3"/>${line('M-10-5L-7-8','#fffded',2)}`:''}
  </g>`);
  return `<svg class="guest" aria-hidden="true" viewBox="0 0 160 163" stroke="${ink}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">
    <path d="M17 167C13 116 47 106 80 106Q143 105 143 169" fill="${shirt}"/>
    <path d="M104 119Q127 153 89 166H139Q137 124 104 119" fill="${fold}" stroke="none"/>
    <path d="M47 113Q80 168 112 113L95 108L59 106Z" fill="${white}"/>
    <path d="M59 99L57 115Q78 143 103 115L100 99Z" fill="${shadow}"/>
    ${id===5?line('M26 141L54 157M119 133L137 146','#f7e845',10):''}
    <g class="head">
    ${style==='bob'?`<path d="M26 55Q24 98 14 112Q35 132 80 117Q123 129 147 110Q132 99 133 54" fill="${hair}"/>`:''}
    ${many(2,i=>`<circle cx="${i?131:29}" cy="77" r="12" fill="${skin}"/>${dot(i?132:28,78,5,shadow)}`)}
    <path d="M29 67C28 32 52 15 80 15C117 15 132 38 131 71C131 106 108 120 80 120C49 120 28 103 29 67" fill="${skin}"/>
    <path d="M113 39Q129 113 58 114C104 129 140 91 113 39Z" fill="${shadow}" opacity=".66" stroke="none"/>
    <g stroke="none" fill="#ef6d4a" opacity=".75"><ellipse cx="45" cy="87" rx="9" ry="5"/><ellipse cx="114" cy="87" rx="9" ry="5"/></g>
    ${line('M79 77L76 82L81 83',shadow,3)}
    <g class="smile"><path d="M66 93Q81 112 94 93Q81 97 66 93Z" fill="${white}" stroke-width="3"/></g>
    <g class="grin"><path d="M62 92Q80 126 98 92Z" fill="#fe8877" stroke-width="3"/>${line('M67 95L93 95',white,3)}</g>
    <g class="worry">${line('M69 102Q80 91 91 102',ink,4)}<path d="M120 43Q135 63 121 65Q110 63 120 43Z" fill="#60dcf9" stroke-width="2.4"/></g>
    <g fill="${hair}">${haircuts[style]}</g>
    ${eyes}${glasses?line('M76 70Q80 67 84 70',ink,3):''}
    </g>
    ${many(2,i=>`<g transform="translate(${i?121:39} 155)"><path d="M-16 8Q-23-13-7-12Q-2-18 5-12Q22-10 15 7Z" fill="${skin}"/>${line('M-6-7V1M5-7V1',shadow,2.5)}</g>`)}
  </svg>`;
}
