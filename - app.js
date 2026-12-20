// تابع بارگذاری ترتیبی کتابخانه‌ها برای اجرای تضمینی در CodePen
function loadScript(src) {
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src;
    s.onload = resolve;
    s.onerror = () => reject(new Error('خطا در بارگذاری: ' + src));
    document.head.appendChild(s);
  });
}

(async function bootstrap() {
  const statusEl = document.getElementById('search-status');
  try {
    await loadScript('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js');
    await loadScript('https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/controls/OrbitControls.js');
    await loadScript('https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js');
    statusEl.innerText = 'آماده! فایل اکسل را آپلود کنید یا جستجو نمایید.';
    initApp();
  } catch (err) {
    statusEl.style.color = '#d93025';
    statusEl.innerText = err.message;
  }
})();

function initApp() {
  const statusEl = document.getElementById('search-status');

  // ==========================================
  // 1. صحنه، دوربین و نورپردازی طبیعی
  // ==========================================
  const container = document.getElementById('canvas-container');
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xcce2f0);
  scene.fog = new THREE.FogExp2(0xcce2f0, 0.0012);

  const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 1, 2000);
  camera.position.set(0, 145, 230);

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);

  const controls = new THREE.OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.maxPolarAngle = Math.PI / 2 - 0.04;
  controls.target.set(0, 0, 10);

  scene.add(new THREE.HemisphereLight(0xffffff, 0x555555, 0.85));

  const dirLight = new THREE.DirectionalLight(0xfff5e4, 0.95);
  dirLight.position.set(120, 200, 140);
  dirLight.castShadow = true;
  dirLight.shadow.mapSize.width = 2048;
  dirLight.shadow.mapSize.height = 2048;
  dirLight.shadow.camera.near = 10;
  dirLight.shadow.camera.far = 600;
  const d = 220;
  dirLight.shadow.camera.left = -d;
  dirLight.shadow.camera.right = d;
  dirLight.shadow.camera.top = d;
  dirLight.shadow.camera.bottom = -d;
  scene.add(dirLight);

  // ==========================================
  // 2. بافت‌ها (سنگ‌فرش پازلی، خط‌کشی، بدنه کانتینر)
  // ==========================================
  function createPavedTerminalTexture() {
    const c = document.createElement('canvas');
    c.width = 2048;
    c.height = 1500;
    const ctx = c.getContext('2d');

    ctx.fillStyle = '#7e8185';
    ctx.fillRect(0, 0, c.width, c.height);

    // الگوی سنگ‌فرش پازلی بتنی
    const tileW = 16;
    const tileH = 10;
    for (let y = 0; y < c.height; y += tileH) {
      const offsetX = (Math.floor(y / tileH) % 2) * (tileW / 2);
      for (let x = -tileW; x < c.width; x += tileW) {
        const shade = 118 + Math.floor(Math.random() * 18);
        ctx.fillStyle = `rgb(${shade}, ${shade + 1}, ${shade + 3})`;
        ctx.fillRect(x + offsetX, y, tileW - 1, tileH - 1);
      }
    }

    const toX = (wx) => ((wx + 170) / 340) * c.width;
    const toY = (wz) => ((wz + 125) / 250) * c.height;

    // مسیرهای تردد کشنده
    ctx.fillStyle = 'rgba(40, 42, 45, 0.25)';
    ctx.fillRect(toX(-58), toY(-92), toX(-22) - toX(-58), toY(78) - toY(-92));
    ctx.fillRect(toX(72), toY(25), toX(170) - toX(72), toY(45) - toY(25));
    ctx.fillRect(toX(-165), toY(70), toX(155) - toX(-165), toY(82) - toY(70));

    // خط‌کشی سفید و زرد
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 4;
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(toX(-57), toY(-90)); ctx.lineTo(toX(-57), toY(72));
    ctx.moveTo(toX(-23), toY(-90)); ctx.lineTo(toX(-23), toY(72));
    ctx.stroke();

    ctx.strokeStyle = 'rgba(241, 196, 15, 0.9)';
    ctx.lineWidth = 5;
    ctx.setLineDash([22, 18]);
    ctx.beginPath();
    ctx.moveTo(toX(-40), toY(-90)); ctx.lineTo(toX(-40), toY(72));
    ctx.stroke();

    [-66, -36, -8, 20, 48, 74].forEach((rz) => {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
      ctx.lineWidth = 3;
      ctx.setLineDash([14, 14]);
      ctx.beginPath();
      ctx.moveTo(toX(-142), toY(rz));
      ctx.lineTo(toX(75), toY(rz));
      ctx.stroke();
    });

    ctx.strokeStyle = 'rgba(241, 196, 15, 0.9)';
    ctx.lineWidth = 5;
    ctx.setLineDash([20, 16]);
    ctx.beginPath();
    ctx.moveTo(toX(168), toY(35));
    ctx.lineTo(toX(75), toY(35));
    ctx.stroke();

    // فلش‌های جهت حرکت
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    function drawArrow(wx, wz, angle) {
      ctx.save();
      ctx.translate(toX(wx), toY(wz));
      ctx.rotate(angle);
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.lineTo(10, 8);
      ctx.lineTo(3, 8);
      ctx.lineTo(3, 18);
      ctx.lineTo(-3, 18);
      ctx.lineTo(-3, 8);
      ctx.lineTo(-10, 8);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    drawArrow(-31, -55, 0);
    drawArrow(-31, 5, 0);
    drawArrow(-49, -55, Math.PI);
    drawArrow(-49, 5, Math.PI);
    drawArrow(120, 30, -Math.PI / 2);
    drawArrow(120, 40, Math.PI / 2);

    const tex = new THREE.CanvasTexture(c);
    tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    return tex;
  }

  function createCorrugatedBump() {
    const c = document.createElement('canvas');
    c.width = 128; c.height = 64;
    const ctx = c.getContext('2d');
    for (let x = 0; x < 128; x += 4) {
      ctx.fillStyle = '#ddd'; ctx.fillRect(x, 0, 2, 64);
      ctx.fillStyle = '#555'; ctx.fillRect(x + 2, 0, 2, 64);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }
  const containerBump = createCorrugatedBump();

  function createContainerSideTexture(bgColor, code, isHighlighted = false) {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 256;
    const ctx = c.getContext('2d');

    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, c.width, c.height);

    for (let x = 0; x < c.width; x += 12) {
      ctx.fillStyle = 'rgba(0,0,0,0.08)'; ctx.fillRect(x, 0, 5, c.height);
      ctx.fillStyle = 'rgba(255,255,255,0.07)'; ctx.fillRect(x + 5, 0, 3, c.height);
    }

    ctx.strokeStyle = isHighlighted ? '#ff0000' : 'rgba(0,0,0,0.25)';
    ctx.lineWidth = isHighlighted ? 18 : 10;
    ctx.strokeRect(0, 0, c.width, c.height);

    ctx.font = 'bold 46px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (isHighlighted) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(36, 78, 440, 100);
      ctx.strokeStyle = '#ff0000';
      ctx.lineWidth = 6;
      ctx.strokeRect(36, 78, 440, 100);
      ctx.fillStyle = '#ff0000';
    } else {
      ctx.fillStyle = (bgColor === '#ecf0f1' || bgColor === '#f1c40f') ? '#111111' : '#ffffff';
    }
    ctx.fillText(code, c.width / 2, c.height / 2);

    return new THREE.CanvasTexture(c);
  }

  function createSignTexture(text) {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 96;
    const ctx = c.getContext('2d');
    ctx.fillStyle = 'rgba(20, 20, 20, 0.85)';
    ctx.fillRect(0, 0, 256, 96);
    ctx.strokeStyle = '#f1c40f';
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, 250, 90);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 52px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 128, 48);
    return new THREE.CanvasTexture(c);
  }

  // ==========================================
  // 3. زمین، دیوار، ساختمان‌ها، ریل و درختان
  // ==========================================
  const grass = new THREE.Mesh(
    new THREE.PlaneGeometry(1200, 1200),
    new THREE.MeshStandardMaterial({ color: 0x5c7c48, roughness: 1 })
  );
  grass.rotation.x = -Math.PI / 2;
  grass.position.y = -0.3;
  grass.receiveShadow = true;
  scene.add(grass);

  const terminalFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(340, 250),
    new THREE.MeshStandardMaterial({
      map: createPavedTerminalTexture(),
      roughness: 0.92,
      metalness: 0.05
    })
  );
  terminalFloor.rotation.x = -Math.PI / 2;
  terminalFloor.receiveShadow = true;
  scene.add(terminalFloor);

  const wallMat = new THREE.MeshStandardMaterial({ color: 0xbcbab5, roughness: 0.85 });
  function addWall(x, z, w, d) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(w, 6, d), wallMat);
    wall.position.set(x, 3, z);
    wall.castShadow = true;
    wall.receiveShadow = true;
    scene.add(wall);
  }
  addWall(0, -125, 340, 2);
  addWall(0, 125, 340, 2);
  addWall(-170, 0, 2, 250);
  addWall(170, -45, 2, 160);
  addWall(170, 95, 2, 60);

  // درب بسته در دیوار غربی
  const closedGate = new THREE.Mesh(
    new THREE.BoxGeometry(2.5, 6.5, 16),
    new THREE.MeshStandardMaterial({ color: 0x555b61 })
  );
  closedGate.position.set(-170, 3.2, -10);
  scene.add(closedGate);

  // خطوط راه‌آهن پایین
  const railMat = new THREE.MeshStandardMaterial({ color: 0x3b332d, metalness: 0.6, roughness: 0.5 });
  [-114, -110].forEach((offset) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(330, 0.4, 0.5), railMat);
    rail.position.set(0, 0.2, offset);
    scene.add(rail);
  });

  // انبار بزرگ پایین
  const warehouse = new THREE.Mesh(
    new THREE.BoxGeometry(100, 11, 22),
    new THREE.MeshStandardMaterial({ color: 0xd8d5ce, roughness: 0.7 })
  );
  warehouse.position.set(-45, 5.5, 95);
  warehouse.castShadow = true;
  warehouse.receiveShadow = true;
  scene.add(warehouse);

  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(102, 1.5, 24),
    new THREE.MeshStandardMaterial({ color: 0x9aa0a6, roughness: 0.6 })
  );
  roof.position.set(-45, 11.5, 95);
  scene.add(roof);

  function addBuilding(x, z, w, h, d, color) {
    const b = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      new THREE.MeshStandardMaterial({ color, roughness: 0.65 })
    );
    b.position.set(x, h / 2, z);
    b.castShadow = true;
    b.receiveShadow = true;
    scene.add(b);
  }
  addBuilding(135, 35, 18, 12, 26, 0xe2ddd4); // ساختمان اداری
  addBuilding(105, 35, 9, 6, 12, 0xd8d3ca);   // ساختمان حراست روبروی اداری
  addBuilding(148, 85, 26, 14, 18, 0xe6e2da); // ساختمان پایین شرق
  addBuilding(168, 35, 10, 8, 22, 0xf2f0eb);  // گیت دوطرفه ورودی/خروجی

  // باسکول
  const weighbridge = new THREE.Mesh(
    new THREE.BoxGeometry(40, 0.4, 8),
    new THREE.MeshStandardMaterial({ color: 0x8f9499, roughness: 0.8 })
  );
  weighbridge.position.set(70, 0.2, 85);
  scene.add(weighbridge);

  // درختان طبیعی اطراف
  function addTree(x, z) {
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.6, 0.9, 5, 6),
      new THREE.MeshStandardMaterial({ color: 0x5c4033 })
    );
    trunk.position.set(x, 2.5, z);
    scene.add(trunk);

    const foliage = new THREE.Mesh(
      new THREE.DodecahedronGeometry(4.2, 1),
      new THREE.MeshStandardMaterial({ color: 0x3b6e22 + Math.floor(Math.random() * 0x102000), roughness: 0.9 })
    );
    foliage.position.set(x, 7, z);
    foliage.castShadow = true;
    scene.add(foliage);
  }

  for (let i = -180; i <= 180; i += 22) {
    addTree(i, -142);
    addTree(i, 142);
  }
  for (let j = -130; j <= 130; j += 22) {
    addTree(-188, j);
    addTree(192, j);
  }

  // ==========================================
  // 4. چیدمان یاردها (15 یارد اصلی + PTG)
  // ==========================================
  const YARD_LAYOUT = {
    PTI: { x: -105, z: -78, rows: 12 },
    PTJ: { x: -105, z: -50, rows: 12 },
    PTK: { x: -105, z: -22, rows: 12 },
    PTL: { x: -105, z:   6, rows: 12 },
    PTM: { x: -105, z:  34, rows: 12 },
    PTN: { x: -105, z:  60, rows: 12 },

    PTF: { x:   25, z: -78, rows: 12 },
    PTE: { x:   25, z: -50, rows: 12 },
    PTD: { x:   25, z: -22, rows: 12 },
    PTC: { x:   25, z:   6, rows: 12 },
    PTB: { x:   25, z:  34, rows: 12 },
    PTA: { x:   25, z:  60, rows: 12 },

    PTO: { x:  -95, z:  85, rows: 12 },
    PTQ: { x:  -20, z:  85, rows: 12 },
    PTZ: { x: -148, z: -10, rows: 12 },

    // PTG: داخل دیوار پایانه در 6 ردیف روی زمین
    PTG: { x:    0, z: -106, isStuffing: true }
  };

  const SHIPPER_COLORS = {
    'پتروشیمی مهاباد': '#f1c40f',
    'پلیمر کرمانشاه': '#2ecc71',
    'پتروشیمی لرستان': '#2980b9',
    'پتروشیمی کردستان': '#8e44ad',
    'پتروشیمی میاندوآب': '#ecf0f1'
  };

  Object.entries(YARD_LAYOUT).forEach(([name, info]) => {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: createSignTexture(name) }));
    sprite.scale.set(16, 6, 1);
    sprite.position.set(info.x, info.isStuffing ? 10 : 21, info.z);
    scene.add(sprite);
  });

  // ==========================================
  // 5. نشانگر برجسته برای کانتینر سرچ‌شده
  // ==========================================
  const highlightBeacon = new THREE.Group();
  const beaconBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.6, 0.6, 28, 12),
    new THREE.MeshBasicMaterial({ color: 0xff0000, transparent: true, opacity: 0.75 })
  );
  beaconBeam.position.y = 14;
  highlightBeacon.add(beaconBeam);

  const beaconRing = new THREE.Mesh(
    new THREE.RingGeometry(2.8, 3.8, 24),
    new THREE.MeshBasicMaterial({ color: 0xff0000, side: THREE.DoubleSide })
  );
  beaconRing.rotation.x = -Math.PI / 2;
  beaconRing.position.y = 0.2;
  highlightBeacon.add(beaconRing);
  highlightBeacon.visible = false;
  scene.add(highlightBeacon);

  // ==========================================
  // 6. کانتینرها و داده‌های نمونه
  // ==========================================
  const containerMeshes = new Map();
  const containerGroup = new THREE.Group();
  scene.add(containerGroup);

  const sampleData = [
    { ContainerNo: 'APHU624393-5', Position: 'PTG-1-1-1', Shipper: 'پتروشیمی کردستان' },
    { ContainerNo: 'APHU633837-3', Position: 'PTE-2-1-1', Shipper: 'پتروشیمی کردستان' },
    { ContainerNo: 'APHU644005-0', Position: 'PTA-7-1-1', Shipper: 'پلیمر کرمانشاه' },
    { ContainerNo: 'APHU645000-1', Position: 'PTK-2-1-1', Shipper: 'پتروشیمی لرستان' },
    { ContainerNo: 'APHU649669-8', Position: 'PTE-8-1-1', Shipper: 'پتروشیمی میاندوآب' },
    { ContainerNo: 'APHU653970-0', Position: 'PTD-1-1-1', Shipper: 'پتروشیمی کردستان' },
    { ContainerNo: 'APHU655310-2', Position: 'PTN-10-1-1', Shipper: 'پتروشیمی لرستان' },
    { ContainerNo: 'APHU658632-2', Position: 'PTK-9-1-1', Shipper: 'پتروشیمی کردستان' },
    { ContainerNo: 'APHU665738-6', Position: 'PTD-6-1-1', Shipper: 'پتروشیمی کردستان' },
    { ContainerNo: 'APHU665761-6', Position: 'PTN-11-1-1', Shipper: 'پتروشیمی لرستان' },
    { ContainerNo: 'APHU666079-6', Position: 'PTO-3-1-1', Shipper: 'پتروشیمی مهاباد' },
    { ContainerNo: 'APHU669243-2', Position: 'PTE-4-1-1', Shipper: 'پلیمر کرمانشاه' },
    { ContainerNo: 'APHU677603-0', Position: 'PTM-8-1-1', Shipper: 'پلیمر کرمانشاه' },
    { ContainerNo: 'BEAU436837-0', Position: 'PTM-3-1-1', Shipper: 'پلیمر کرمانشاه' },
    { ContainerNo: 'BEAU439143-0', Position: 'PTB-11-1-1', Shipper: 'پلیمر کرمانشاه' }
  ];

  function parsePosition(posStr) {
    if (!posStr) return null;
    const clean = posStr.toString().trim().toUpperCase().replace(/\s+/g, '');
    const match = clean.match(/^(PT[A-Z])[-]?(\d+)/);
    if (!match) return null;
    return { yard: match[1], row: parseInt(match[2], 10) };
  }

  function renderContainers(rows) {
    while (containerGroup.children.length > 0) {
      containerGroup.remove(containerGroup.children[0]);
    }
    containerMeshes.clear();
    highlightBeacon.visible = false;

    const occupancy = {};
    const boxGeo = new THREE.BoxGeometry(5.6, 2.55, 2.35);

    const ptgTotal = rows.filter((item) => {
      const p = parsePosition(item.Position || item.position);
      return p && p.yard === 'PTG';
    }).length;

    const ptgRowsCount = 6;
    const ptgPerRow = Math.max(1, Math.ceil(ptgTotal / ptgRowsCount));
    const ptgGapX = 7.4;
    const ptgGapZ = 3.6;

    rows.forEach((item) => {
      const code = (item.ContainerNo || item.containerno || '').toString().trim();
      const shipper = (item.Shipper || item.SHIPPER || item.shipper || '').toString().trim();
      const parsed = parsePosition(item.Position || item.position);
      if (!code || !parsed || !YARD_LAYOUT[parsed.yard]) return;

      const yardInfo = YARD_LAYOUT[parsed.yard];
      const color = SHIPPER_COLORS[shipper] || '#95a5a6';

      const sideTex = createContainerSideTexture(color, code, false);
      const sideMat = new THREE.MeshStandardMaterial({
        map: sideTex,
        bumpMap: containerBump,
        bumpScale: 0.08,
        roughness: 0.55,
        metalness: 0.25
      });
      const plainMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(color),
        bumpMap: containerBump,
        bumpScale: 0.08,
        roughness: 0.55,
        metalness: 0.25
      });

      const mesh = new THREE.Mesh(boxGeo, [
        plainMat, plainMat, plainMat, plainMat, sideMat, sideMat
      ]);
      mesh.castShadow = true;
      mesh.receiveShadow = true;

      let x, y, z;
      if (yardInfo.isStuffing) {
        const idx = occupancy['PTG'] || 0;
        occupancy['PTG'] = idx + 1;

        const rowIdx = Math.min(ptgRowsCount - 1, Math.floor(idx / ptgPerRow));
        const colIdx = idx % ptgPerRow;

        const maxSpanX = 300;
        const effectiveGapX = ptgPerRow > 1 ? Math.min(ptgGapX, maxSpanX / (ptgPerRow - 1)) : 0;
        const startX = yardInfo.x - ((ptgPerRow - 1) * effectiveGapX) / 2;

        x = startX + colIdx * effectiveGapX;
        z = yardInfo.z - ((ptgRowsCount - 1) * ptgGapZ) / 2 + rowIdx * ptgGapZ;
        y = 1.28;
      } else {
        const key = `${parsed.yard}_${parsed.row}`;
        const slot = occupancy[key] || 0;
        occupancy[key] = slot + 1;

        const tier = Math.floor(slot / 5);
        const stack = slot % 5;
        const rowIndex = Math.max(0, Math.min(11, parsed.row - 1));

        x = yardInfo.x - 42 + rowIndex * 7.6;
        z = yardInfo.z - 8 + stack * 3.7;
        y = 1.28 + tier * 2.85;
      }

      mesh.position.set(x, y, z);
      containerGroup.add(mesh);
      containerMeshes.set(code.toUpperCase(), { mesh, color, code });
    });
  }

  renderContainers(sampleData);

  // ==========================================
  // 7. آپلود فایل اکسل
  // ==========================================
  document.getElementById('excel-upload').addEventListener('change', function (e) {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function (evt) {
      const data = new Uint8Array(evt.target.result);
      const workbook = XLSX.read(data, { type: 'array' });
      const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
      const jsonRows = XLSX.utils.sheet_to_json(firstSheet);
      renderContainers(jsonRows);
      statusEl.style.color = '#1a3c5e';
      statusEl.innerText = `تعداد ${jsonRows.length} کانتینر بارگذاری شد.`;
    };
    reader.readAsArrayBuffer(file);
  });

  // ==========================================
  // 8. جستجو، قرمز کردن عدد و نشانگر برجسته
  // ==========================================
  let lastHighlighted = null;

  function searchContainer() {
    const query = document.getElementById('search-input').value.trim().toUpperCase();

    if (lastHighlighted) {
      const oldTex = createContainerSideTexture(lastHighlighted.color, lastHighlighted.code, false);
      lastHighlighted.mesh.material[4].map = oldTex;
      lastHighlighted.mesh.material[5].map = oldTex;
      lastHighlighted.mesh.material[4].needsUpdate = true;
      lastHighlighted.mesh.material[5].needsUpdate = true;
      lastHighlighted = null;
    }

    highlightBeacon.visible = false;

    if (!query) {
      statusEl.style.color = '#d93025';
      statusEl.innerText = 'لطفاً شماره کانتینر را وارد کنید.';
      return;
    }

    const found = containerMeshes.get(query);
    if (found) {
      const redTex = createContainerSideTexture(found.color, found.code, true);
      found.mesh.material[4].map = redTex;
      found.mesh.material[5].map = redTex;
      found.mesh.material[4].needsUpdate = true;
      found.mesh.material[5].needsUpdate = true;
      lastHighlighted = found;

      const targetPos = found.mesh.position;
      highlightBeacon.position.set(targetPos.x, 0, targetPos.z);
      highlightBeacon.visible = true;

      controls.target.copy(targetPos);
      camera.position.set(targetPos.x + 14, targetPos.y + 18, targetPos.z + 22);
      statusEl.style.color = '#1b8a3a';
      statusEl.innerText = `کانتینر ${found.code} پیدا شد.`;
    } else {
      statusEl.style.color = '#d93025';
      statusEl.innerText = 'کانتینر مورد نظر یافت نشد!';
    }
  }

  document.getElementById('search-btn').addEventListener('click', searchContainer);
  document.getElementById('search-input').addEventListener('keyup', (e) => {
    if (e.key === 'Enter') searchContainer();
  });

  // ==========================================
  // 9. حرکت و زوم با کیبورد
  // ==========================================
  const keys = {};
  window.addEventListener('keydown', (e) => {
    if (document.activeElement.tagName === 'INPUT') return;
    keys[e.key.toLowerCase()] = true;
  });
  window.addEventListener('keyup', (e) => {
    keys[e.key.toLowerCase()] = false;
  });

  function updateKeyboardMovement() {
    const speed = 1.6;
    const forward = new THREE.Vector3();
    camera.getWorldDirection(forward);
    forward.y = 0;
    forward.normalize();

    const right = new THREE.Vector3().crossVectors(forward, camera.up).normalize();

    if (keys['w'] || keys['arrowup']) {
      camera.position.addScaledVector(forward, speed);
      controls.target.addScaledVector(forward, speed);
    }
    if (keys['s'] || keys['arrowdown']) {
      camera.position.addScaledVector(forward, -speed);
      controls.target.addScaledVector(forward, -speed);
    }
    if (keys['a'] || keys['arrowleft']) {
      camera.position.addScaledVector(right, -speed);
      controls.target.addScaledVector(right, -speed);
    }
    if (keys['d'] || keys['arrowright']) {
      camera.position.addScaledVector(right, speed);
      controls.target.addScaledVector(right, speed);
    }
    if (keys['q']) {
      camera.position.y = Math.max(5, camera.position.y - speed);
    }
    if (keys['e']) {
      camera.position.y = Math.min(350, camera.position.y + speed);
    }
  }

  // ==========================================
  // 10. حلقه رندر و تغییر سایز صفحه
  // ==========================================
  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  function animate() {
    requestAnimationFrame(animate);
    updateKeyboardMovement();
    controls.update();
    renderer.render(scene, camera);
  }
  animate();
}
