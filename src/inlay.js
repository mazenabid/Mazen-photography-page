// All lengths share the apothem of the central squares as their unit.
// The eightfold star is the union of the squares at 0 and 45 degrees.
const S = Math.SQRT2
const Q = S - 1
const OCTANT = Math.PI / 4
const cos = Math.cos, sin = Math.sin
const clamp = x => Math.max(0, Math.min(1, x))
const mix = (a,b,t) => a + (b-a)*t
const ease = (from,to,x) => {
  const t = clamp((x-from)/(to-from))
  return t*t*(3-2*t)
}
const point = ([x,y]) => (+x.toFixed(5))+' '+(+y.toFixed(5))
function turn([x,y], i) {
  const c=cos(i*OCTANT), s=sin(i*OCTANT)
  return [x*c-y*s,x*s+y*c]
}
const ring = (n,map) => Array.from({length:n},(_,i) => map(i))

// A single control point on either side of each vertex keeps the tangents
// collinear. Aperture, rim and clipping path use the same sixteen vertices.
function outline(radius, angularity, softness, cx, cy) {
  const vertices = ring(16, i => {
    const a=i*OCTANT*.5
    const dist = radius*mix(1/Math.cos(Math.PI/16),1,angularity)*(i%2 ? mix(1,Math.hypot(1,Q)/S,angularity) : 1)
    return [cx+dist*cos(a),cy+dist*sin(a)]
  })
  const corner=(i,side)=>vertices[i].map((x,axis)=>mix(x,vertices[(i+side+16)%16][axis],softness))
  return vertices.map((v,i)=>(i?'L':'M')+point(corner(i,-1))+'Q'+point(v)+' '+point(corner(i,1))).join('')+'Z'
}

function star(x,y,arm) {
  return ring(8,i=>[[S,0],[1,Q]].map(v=>{
    const [dx,dy]=turn(v,i)
    return [x+arm*dx,y+arm*dy]
  })).flat()
}

const path = points => 'M'+points.map(point).join('L')
const polygon = points => path(points)+'Z'
function lattice() {
  const bands=[polygon(star(0,0,1))]
  const detail=[]
  for(let i=0;i<8;i++){
    const orient=pts=>pts.map(p=>turn(p,i))
    for(const [x,y] of [[2,0],[2,2*Q],[2+2*Q,0],[2+2*Q,2*Q]]) {
      bands.push(polygon(orient(star(x,y,Q))))
      detail.push(polygon(orient(star(x,y,Q*Q*.731))))
    }
  }
  return [bands.join(''),detail.join('')]
}

// The mitered intersections are open in the ribbon network. Connect only
// the two opposing edges at each crossing to keep the overpass a hairline.
const weight = .94
function bridges(scale,band) {
  const d=(band+weight)/(S*scale)
  return ring(8,i=>[1,-1].map(sign=>path([
    turn([S+sign*d,0],i), turn([S,-sign*d],i)
  ])).join('')).join('')
}

export function createInlay(container) {
  const [knots,detail]=lattice()
  container.innerHTML=`
  <div class="aura"></div>
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 -4 8 8" aria-hidden="true" class="tracery">
    <g fill="none" stroke="currentColor" stroke-linejoin="miter" stroke-linecap="butt">
      <path d="${knots}" class="edge" />
      <path d="${knots}" class="silk" />
      <path class="bridges" stroke-width="${weight}" />
      <path d="${detail}" class="thread" />
    </g>
  </svg>`
  const svg=container.querySelector('svg')
  const paths=svg.querySelector('g')
  const crossings=svg.querySelector('.bridges')
  const ns=container.style
  const aura=container.querySelector('.aura')
  let lastImage
  return function draw(progress, radius, cy, width, height, photo) {
    const t=ease(.285,.625,progress)
    const out=ease(.76,.917,progress)
    const amount=ease(0,.47,t)*(1-out)
    ns.opacity=amount
    if(!amount) return
    const scale=radius/S
    const view=[-width/(2*scale), -cy/scale, width/scale, height/scale].join(' ')
    if(svg.getAttribute('viewBox')!==view) {
      const band=Math.min(10.5,radius*.038)
      svg.setAttribute('viewBox',view)
      crossings.setAttribute('d',bridges(scale,band))
      ns.setProperty('--band',band+'px')
      ns.setProperty('--outline',(band+2*weight)+'px')
    }
    paths.setAttribute('transform','rotate('+((1-t)*-12)+')')
    ns.setProperty('--cy',cy+'px')
    ns.setProperty('--radius',radius+'px')
    ns.setProperty('--spread', (radius*(.58 + t*1.81))+'px')
    if(photo && photo!==lastImage) {
      aura.style.backgroundImage = 'url("'+photo.src+'")'
      lastImage=photo
    }
  }
}

export function cutout(radius, width, height, progress) {
  const morph=ease(.275,.49,progress)
  return 'path("'+outline(radius,morph,mix(.49,.108,morph),width/2,height/2)+'")'
}
