// Les modèles GLB du pack, à faire tourner. Matières en pixels nets, rendu seulement quand la scène est visible.
import { Scene, PerspectiveCamera, WebGLRenderer, AnimationMixer, Box3, Vector3, Group, HemisphereLight, DirectionalLight, NearestFilter, Timer, SRGBColorSpace, CircleGeometry, MeshBasicMaterial, Mesh, GLTFLoader } from "../vendor/three/three.min.js";

export function monter(toile, cadre, calme) {
  const rendu = new WebGLRenderer({ canvas: toile, antialias: true, alpha: true });
  rendu.outputColorSpace = SRGBColorSpace;
  const scene = new Scene(), camera = new PerspectiveCamera(26, 1, .1, 50), pivot = new Group(), horloge = new Timer(), lecteur = new GLTFLoader();
  scene.add(new HemisphereLight(0xfff4e0, 0x6a5a9a, 2.1));
  const cle = new DirectionalLight(0xffffff, 2.6); cle.position.set(-2.5, 4, 5); scene.add(cle);
  const contre = new DirectionalLight(0xffd21f, 1.6); contre.position.set(3, 3, -4); scene.add(contre);
  const ombre = new Mesh(new CircleGeometry(1, 10), new MeshBasicMaterial({ color: 0x141a3c, transparent: true, opacity: .55 }));
  ombre.rotation.x = -Math.PI / 2; ombre.position.y = .004; scene.add(ombre, pivot);

  let melangeur, visible = false, image = 0, tour = -.2, age = 0, vitesse = 0, penche = 0, prise = null, touche = false, gros = false, dernier = null;
  const cadrer = () => {
    const l = cadre.clientWidth, h = cadre.clientHeight;
    if (!l || !h) return;
    rendu.setPixelRatio(gros ? Math.min(1, 240 / h) : Math.min(devicePixelRatio, 2));
    rendu.setSize(l, h, false);
    camera.aspect = l / h;
    const recul = Math.max(1, .8 / camera.aspect);
    camera.position.set(0, .62, 4.5 * recul); camera.lookAt(0, .44, 0);
    camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    // l'horizon du damier passe juste derrière les pattes
    const pieds = (.5 - new Vector3(0, 0, 0).project(camera).y / 2) * h, section = cadre.closest("section");
    section.style.setProperty("--horizon", `${Math.round(section.getBoundingClientRect().bottom - cadre.getBoundingClientRect().top - pieds + h * .06)}px`);
    dessiner();
  };
  const dessiner = () => { pivot.rotation.y = tour; pivot.rotation.x = penche; rendu.render(scene, camera); };
  const boucle = (t) => {
    image = 0;
    if (!visible || document.hidden || !dernier) return;
    horloge.update(t);
    const d = Math.min(.05, horloge.getDelta());
    if (melangeur && !calme) melangeur.update(d);
    if (!prise) { tour += vitesse * d; vitesse *= Math.exp(-3 * d); if (!touche && !calme) { age += d; tour = -.2 + Math.sin(age * .8) * .65 - 6.4 * Math.exp(-3.2 * age); } penche += (0 - penche) * Math.min(1, 5 * d); }
    dessiner();
    image = requestAnimationFrame(boucle);
  };
  const relancer = () => { if (!image) image = requestAnimationFrame(boucle); };

  toile.addEventListener("pointerdown", (e) => { prise = { x: e.clientX, y: e.clientY, t: e.timeStamp }; touche = true; vitesse = 0; toile.setPointerCapture(e.pointerId); });
  toile.addEventListener("pointermove", (e) => {
    if (!prise) return;
    const dx = e.clientX - prise.x, dy = e.clientY - prise.y, dt = Math.max(8, e.timeStamp - prise.t) / 1000;
    tour += dx * .011; penche = Math.max(-.35, Math.min(.5, penche + dy * .004));
    vitesse = Math.max(-9, Math.min(9, (dx * .011) / dt));
    prise = { x: e.clientX, y: e.clientY, t: e.timeStamp };
  });
  const lacher = () => { prise = null; };
  toile.addEventListener("pointerup", lacher); toile.addEventListener("pointercancel", lacher);
  toile.addEventListener("keydown", (e) => { const n = { ArrowLeft: -.3, ArrowRight: .3 }[e.key]; if (!n) return; e.preventDefault(); touche = true; tour += n; dessiner(); });
  new ResizeObserver(cadrer).observe(cadre);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) relancer(); }).observe(cadre);
  document.addEventListener("visibilitychange", relancer);

  const connus = new Map();
  return {
    charger(url, avancement) {
      if (!connus.has(url)) connus.set(url, new Promise((ok, non) => {
        let octets = 0;
        lecteur.load(url, (glb) => {
          let triangles = 0; const matieres = new Set();
          glb.scene.traverse((o) => {
            if (!o.isMesh) return;
            o.frustumCulled = false;
            triangles += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3;
            (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => {
              matieres.add(m);
              ["map", "emissiveMap", "normalMap", "roughnessMap", "metalnessMap"].forEach((k) => { if (m[k]) { m[k].magFilter = NearestFilter; m[k].minFilter = NearestFilter; m[k].generateMipmaps = false; m[k].needsUpdate = true; } });
            });
          });
          const b = new Box3().setFromObject(glb.scene), taille = b.getSize(new Vector3()), centre = b.getCenter(new Vector3()), echelle = 1.02 / taille.y;
          glb.scene.scale.multiplyScalar(echelle);
          glb.scene.position.set(-centre.x * echelle, -b.min.y * echelle, -centre.z * echelle);
          ok({ glb, triangles: Math.round(triangles), matieres: matieres.size, octets, rayon: Math.min(.42, taille.x * echelle * .3) });
        }, (p) => { octets = p.loaded; if (p.total) avancement(Math.min(1, p.loaded / p.total)); }, (e) => { connus.delete(url); non(e instanceof Error ? e : new Error("fichier absent")); });
      }));
      return connus.get(url);
    },
    montrer(info) {
      dernier = info;
      pivot.clear(); pivot.add(info.glb.scene); ombre.scale.setScalar(info.rayon);
      melangeur = null;
      if (info.glb.animations.length) { melangeur = new AnimationMixer(info.glb.scene); melangeur.clipAction(info.glb.animations[0]).play(); melangeur.update(0); }
      tour = -.2; age = 0; vitesse = 0; touche = false;
      cadrer(); relancer();
    },
    gros(oui) { gros = oui; cadrer(); }
  };
}
