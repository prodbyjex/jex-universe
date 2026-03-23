// ================= SCENE =================
let scene = new THREE.Scene();

let camera = new THREE.PerspectiveCamera(
  75,
  window.innerWidth / window.innerHeight,
  0.1,
  8000
);
camera.position.set(0, 0, 500);

let renderer = new THREE.WebGLRenderer({
  antialias: true,
  powerPreference: "high-performance"
});
renderer.setPixelRatio(window.devicePixelRatio);
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputEncoding = THREE.sRGBEncoding;
document.body.appendChild(renderer.domElement);

let controls = new THREE.OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;

// ================= VARS =================
let raycaster = new THREE.Raycaster();
let mouse = new THREE.Vector2();

let planets = [];
let labels = [];

let currentAudio = null;
let activePlanet = null;
let isPlaying = false;

let audioContext, analyser, dataArray;

// ================= AUDIO =================
function setupAudio(audio) {
  audioContext = new (window.AudioContext || window.webkitAudioContext)();
  let source = audioContext.createMediaElementSource(audio);

  analyser = audioContext.createAnalyser();
  analyser.fftSize = 256;

  dataArray = new Uint8Array(analyser.frequencyBinCount);

  source.connect(analyser);
  analyser.connect(audioContext.destination);
}

// ================= LIGHT =================
scene.add(new THREE.AmbientLight(0xffffff, 0.7));

let sun = new THREE.DirectionalLight(0xffffff, 1.5);
sun.position.set(300, 200, 100);
scene.add(sun);

let rim = new THREE.DirectionalLight(0xff9966, 0.5);
rim.position.set(-200, -100, -200);
scene.add(rim);

// ================= STARS =================
let starGeo = new THREE.BufferGeometry();
let starVerts = [];

for (let i = 0; i < 20000; i++) {
  starVerts.push(
    (Math.random() - 0.5) * 10000,
    (Math.random() - 0.5) * 10000,
    (Math.random() - 0.5) * 10000
  );
}

starGeo.setAttribute("position", new THREE.Float32BufferAttribute(starVerts, 3));

let stars = new THREE.Points(
  starGeo,
  new THREE.PointsMaterial({ color: 0xffffff, size: 1.2 })
);

scene.add(stars);

// ================= PALETTES =================
const palettes = [
["#8C1F1F","#A62B2B","#B93A3A","#C84A4A","#4A0F0F"],
["#341f07","#9f6001","#391b01","#a68452","#71581f"],
["#9C7A63","#A88B74","#B89B84","#C7AE9A","#3E2E26"],
["#2a1a22","#18110c","#271503","#737e89","#a0a0a1"],
["#5E8FAF","#6FA2C4","#82B3D4","#9CC6E2","#2F4F67"],
["#0c380b","#184705","#183809","#090909","#415a14"],
["#091a5e","#196d7e","#26125a","#1f8272","#110151"],
["#903525","#2e0b0b","#D94D4D","#ce6e6e","#611818"],
["#7E6B6F","#907C80","#A89397","#BCA6A9","#3C2E31"],
["#9d3e12","#401907","#000000","#1f1f1f","#321f00"]
];

// ================= TEXTURE =================
function createPlanetTexture(colors){
  let canvas = document.createElement("canvas");
  canvas.width = canvas.height = 2048;

  let ctx = canvas.getContext("2d");

  let grad = ctx.createRadialGradient(600,600,200,1024,1024,1100);
  grad.addColorStop(0, colors[0]);
  grad.addColorStop(0.4, colors[1]);
  grad.addColorStop(0.7, colors[2]);
  grad.addColorStop(1, colors[4]);

  ctx.fillStyle = grad;
  ctx.fillRect(0,0,2048,2048);

  for(let i=0;i<40;i++){
    ctx.fillStyle = colors[Math.floor(Math.random()*colors.length)];
    ctx.globalAlpha = 0.25;
    ctx.fillRect(0, Math.random()*2048, 2048, Math.random()*60);
  }

  ctx.globalAlpha = 1;
  return new THREE.CanvasTexture(canvas);
}

// ================= PLANETS =================
for (let i = 0; i < 10; i++) {

  let geo = new THREE.SphereGeometry(50, 128, 128);

  let mat = new THREE.MeshStandardMaterial({
    map: createPlanetTexture(palettes[i]),
    roughness: 0.6,
    emissive: new THREE.Color("#111"),
    emissiveIntensity: 0.4
  });

  let planet = new THREE.Mesh(geo, mat);

  planet.position.set(
    (Math.random() - 0.5) * 6000,
    (Math.random() - 0.5) * 3000,
    (Math.random() - 0.5) * 3000
  );

  planet.baseY = planet.position.y;

  planet.userData.name = i === 0 ? "Astrothunder" : `Song ${i+1}`;
  planet.userData.song = i === 0
    ? "songs/Astrothunder.mp3"
    : `songs/song${i+1}.mp3`;

  scene.add(planet);
  planets.push(planet);

  let label = document.createElement("div");
  label.className = "songLabel";
  label.innerText = planet.userData.name;
  document.body.appendChild(label);

  labels.push({ planet, label });
}

// ================= ENTER =================
document.getElementById("enterScreen").addEventListener("click", ()=>{
  let el = document.getElementById("enterScreen");
  el.style.opacity = 0;
  setTimeout(()=>{el.style.display="none";},1000);
});

// ================= CLICK =================
renderer.domElement.addEventListener("click",(e)=>{
  mouse.x=(e.clientX/window.innerWidth)*2-1;
  mouse.y=-(e.clientY/window.innerHeight)*2+1;

  raycaster.setFromCamera(mouse,camera);
  let hits = raycaster.intersectObjects(planets);

  if(hits.length>0){
    let p = hits[0].object;
    activePlanet = p;

    let dir = new THREE.Vector3().subVectors(camera.position,p.position).normalize();
    camera.position.copy(p.position.clone().add(dir.multiplyScalar(200)));
    controls.target.copy(p.position);

    if(currentAudio){
      currentAudio.pause();
      currentAudio.currentTime=0;
    }

    currentAudio = new Audio(p.userData.song);

    currentAudio.onplay = ()=>{isPlaying=true; setupAudio(currentAudio);};
    currentAudio.onpause = ()=>{isPlaying=false;};
    currentAudio.onended = ()=>{isPlaying=false;};

    currentAudio.play();
  }
});

// ================= SEARCH =================
let searchBar = document.getElementById("searchBar");
let searchResults = document.getElementById("searchResults");

searchBar.addEventListener("input", () => {
  let value = searchBar.value.toLowerCase();
  searchResults.innerHTML = "";

  planets.forEach((p) => {
    if (p.userData.name.toLowerCase().includes(value)) {
      let item = document.createElement("div");
      item.className = "searchItem";
      item.innerText = p.userData.name;

      item.addEventListener("click", () => {
        let dir = new THREE.Vector3()
          .subVectors(camera.position, p.position)
          .normalize();

        camera.position.copy(p.position.clone().add(dir.multiplyScalar(200)));
        controls.target.copy(p.position);

        searchResults.innerHTML = "";
        searchBar.value = "";
      });

      searchResults.appendChild(item);
    }
  });
});

// ================= MENU =================
const menuButton = document.getElementById("menuButton");
const menu = document.getElementById("menu");

menuButton.addEventListener("click", (e) => {
  e.stopPropagation();
  menu.classList.toggle("open");
});

document.addEventListener("click", () => {
  menu.classList.remove("open");
});

// ================= ANIMATE =================
function animate(){
  requestAnimationFrame(animate);
  controls.update();

  stars.rotation.y += 0.0002;

  if(analyser && isPlaying && activePlanet){
    analyser.getByteFrequencyData(dataArray);
    let bass = dataArray[2]/255;

    activePlanet.position.y = activePlanet.baseY + bass*30;

    let scale = 1 + bass*0.5;
    activePlanet.scale.set(scale,scale,scale);

    activePlanet.material.emissiveIntensity = 0.4 + bass*2;

    stars.material.color.setHSL(
      (performance.now()*0.0002)%1,
      1,
      0.7
    );
  } else {
    stars.material.color.set(0xffffff);
  }

  labels.forEach(l=>{
    let v = l.planet.position.clone().project(camera);
    l.label.style.left = (v.x*0.5+0.5)*window.innerWidth+"px";
    l.label.style.top = (-v.y*0.5+0.45)*window.innerHeight+"px";
  });

  renderer.render(scene,camera);
}
animate();

// ================= RESIZE =================
window.addEventListener("resize",()=>{
  camera.aspect = window.innerWidth/window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth,window.innerHeight);
});