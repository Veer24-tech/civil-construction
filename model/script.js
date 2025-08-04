const fileInput = document.getElementById('fileInput');
const canvas = document.getElementById('canvas');
const loader = document.getElementById('loader');
const infoDiv = document.getElementById('info');

let scene, camera, renderer, controls;

function initScene() {
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(75, canvas.clientWidth / canvas.clientHeight, 0.1, 1000);
  camera.position.z = 2;

  renderer = new THREE.WebGLRenderer({ canvas, alpha: true });
  renderer.setSize(canvas.clientWidth, canvas.clientHeight);

  controls = new THREE.OrbitControls(camera, renderer.domElement);
  animate();
}

function animate() {
  requestAnimationFrame(animate);
  controls.update();
  renderer.render(scene, camera);
}

function resetScene() {
  while (scene.children.length > 0) {
    scene.remove(scene.children[0]);
  }
  infoDiv.innerHTML = `
    <h2>📊 Estimation Result</h2>
    <p>Upload a model or enter values to see the result here.</p>
  `;
  document.getElementById('length').value = '';
  document.getElementById('width').value = '';
  document.getElementById('height').value = '';
}

function autoCalculateAndFill(l, w, h) {
  document.getElementById('length').value = l.toFixed(2);
  document.getElementById('width').value = w.toFixed(2);
  document.getElementById('height').value = h.toFixed(2);

  const brickPrice = parseFloat(document.getElementById('brickPrice').value) || 0;
  const cementPrice = parseFloat(document.getElementById('cementPrice').value) || 0;
  const sandPrice = parseFloat(document.getElementById('sandPrice').value) || 0;

  const wallVolume = l * w * h;
  const brickVolume = 0.19 * 0.09 * 0.09;
  const numberOfBricks = Math.ceil(wallVolume / (brickVolume + 0.001));
  const cementBags = Math.ceil((wallVolume * 0.2) / 0.035);
  const sandTons = Math.ceil(wallVolume * 0.3);
  const totalCost = (numberOfBricks * brickPrice) + (cementBags * cementPrice) + (sandTons * sandPrice);

  infoDiv.innerHTML = `
    <h2>📊 Estimation Result</h2>
    <ul>
      <li><strong>Wall Volume:</strong> ${wallVolume.toFixed(2)} m³</li>
      <li><strong>Bricks Needed:</strong> ${numberOfBricks}</li>
      <li><strong>Cement Bags:</strong> ${cementBags}</li>
      <li><strong>Sand Tons:</strong> ${sandTons}</li>
      <li><strong>Total Budget:</strong> ₹${totalCost.toLocaleString()}</li>
    </ul>
  `;
}

fileInput.addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (file) {
    loader.style.display = 'flex';

    const reader = new FileReader();
    reader.onload = function (event) {
      const contents = event.target.result;
      const loaderGLTF = new THREE.GLTFLoader();

      loaderGLTF.parse(contents, '', function (gltf) {
        resetScene();

        gltf.scene.traverse((child) => {
          if (child.isMesh) {
            child.material = new THREE.MeshStandardMaterial({
              color: 0x888888,
              transparent: true,
              opacity: 0.7,
              metalness: 0.2,
              roughness: 0.8
            });
          }
        });

        scene.add(gltf.scene);

        // Bounding box & transparent box
        const box = new THREE.Box3().setFromObject(gltf.scene);
        const size = new THREE.Vector3();
        box.getSize(size);

        const geometry = new THREE.BoxGeometry(size.x, size.y, size.z);
        const material = new THREE.MeshBasicMaterial({
          color: 0x888888,
          wireframe: true,
          transparent: true,
          opacity: 0.5,
        });

        const boxMesh = new THREE.Mesh(geometry, material);
        box.getCenter(boxMesh.position);
        scene.add(boxMesh);

        loader.style.display = 'none';

        // Auto-calculate with bounding box size
        autoCalculateAndFill(size.x, size.y, size.z);
      });
    };
    reader.readAsArrayBuffer(file);
  }
});

document.getElementById('resetBtn').addEventListener('click', resetScene);

// Manual Button
document.getElementById('manualCalc').addEventListener('click', () => {
  const l = parseFloat(document.getElementById('length').value);
  const w = parseFloat(document.getElementById('width').value);
  const h = parseFloat(document.getElementById('height').value);
  if (isNaN(l) || isNaN(w) || isNaN(h)) {
    alert("Please enter valid dimensions.");
    return;
  }
  autoCalculateAndFill(l, w, h);
});

initScene();
